from datetime import timedelta

from django.db import IntegrityError
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from attempts.models import Attempt
from quizzes.models import Option, Question, Quiz


class QuizFlowTests(APITestCase):
    def setUp(self):
        self.teacher1 = User.objects.create_user(
            email="t1@edu.test",
            password="password123",
            name="Teacher One",
            role="teacher",
        )
        self.teacher2 = User.objects.create_user(
            email="t2@edu.test",
            password="password123",
            name="Teacher Two",
            role="teacher",
        )
        self.student = User.objects.create_user(
            email="s1@edu.test",
            password="password123",
            name="Student One",
            role="student",
        )

        self.quiz = Quiz.objects.create(
            teacher=self.teacher1,
            title="Algorithms Quiz",
            subject="CS",
            duration_minutes=10,
            pass_percentage=50,
            is_published=True,
        )
        self.q1 = Question.objects.create(quiz=self.quiz, text="2+2?", marks=2, order=1)
        self.q1_wrong = Option.objects.create(
            question=self.q1, text="3", is_correct=False
        )
        self.q1_right = Option.objects.create(
            question=self.q1, text="4", is_correct=True
        )

        self.q2 = Question.objects.create(quiz=self.quiz, text="3+3?", marks=3, order=2)
        self.q2_wrong = Option.objects.create(
            question=self.q2, text="5", is_correct=False
        )
        self.q2_right = Option.objects.create(
            question=self.q2, text="6", is_correct=True
        )

    def test_correct_answers_hidden_during_active_attempt(self):
        self.client.force_authenticate(user=self.student)
        res = self.client.post(reverse("attempt-start", args=[self.quiz.id]))
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        for q in res.data["questions"]:
            for opt in q["options"]:
                self.assertNotIn("is_correct", opt)

        attempt_id = res.data["id"]
        res_get = self.client.get(reverse("attempt-detail", args=[attempt_id]))
        self.assertEqual(res_get.status_code, status.HTTP_200_OK)
        for q in res_get.data["questions"]:
            for opt in q["options"]:
                self.assertNotIn("is_correct", opt)

        # Result cannot be viewed before submission
        res_early = self.client.get(reverse("attempt-result", args=[attempt_id]))
        self.assertEqual(res_early.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reattempt_prevention_and_resume(self):
        self.client.force_authenticate(user=self.student)

        # First start creates attempt
        res1 = self.client.post(reverse("attempt-start", args=[self.quiz.id]))
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)
        attempt_id = res1.data["id"]

        # Calling start again while in_progress resumes the exact same attempt
        res_resume = self.client.post(reverse("attempt-start", args=[self.quiz.id]))
        self.assertEqual(res_resume.status_code, status.HTTP_200_OK)
        self.assertEqual(res_resume.data["id"], attempt_id)

        # Submit attempt
        res_submit = self.client.post(reverse("attempt-submit", args=[attempt_id]))
        self.assertEqual(res_submit.status_code, status.HTTP_200_OK)

        # Second start after submission is blocked with 409 Conflict
        res2 = self.client.post(reverse("attempt-start", args=[self.quiz.id]))
        self.assertEqual(res2.status_code, status.HTTP_409_CONFLICT)

        # DB-level unique constraint also blocks duplicate Attempt rows directly
        with self.assertRaises(IntegrityError):
            Attempt.objects.create(
                student=self.student,
                quiz=self.quiz,
                started_at=timezone.now(),
                deadline=timezone.now() + timedelta(minutes=10),
            )

    def test_grading_correctness_and_result_review(self):
        self.client.force_authenticate(user=self.student)
        start_res = self.client.post(reverse("attempt-start", args=[self.quiz.id]))
        attempt_id = start_res.data["id"]

        # Answer Q1 right (2 marks), Q2 wrong (0 marks) -> 2/5 = 40% (fail since pass=50%)
        self.client.put(
            reverse("attempt-save-answer", args=[attempt_id]),
            {"question_id": self.q1.id, "selected_option_id": self.q1_right.id},
            format="json",
        )
        self.client.put(
            reverse("attempt-save-answer", args=[attempt_id]),
            {"question_id": self.q2.id, "selected_option_id": self.q2_wrong.id},
            format="json",
        )

        submit_res = self.client.post(reverse("attempt-submit", args=[attempt_id]))
        self.assertEqual(submit_res.status_code, status.HTTP_200_OK)
        self.assertEqual(submit_res.data["score"], 2)
        self.assertEqual(submit_res.data["total_marks"], 5)
        self.assertEqual(submit_res.data["percentage"], 40)
        self.assertFalse(submit_res.data["passed"])
        self.assertFalse(submit_res.data["submitted_late"])

        # Idempotent second submit returns same summary
        submit_again = self.client.post(reverse("attempt-submit", args=[attempt_id]))
        self.assertEqual(submit_again.status_code, status.HTTP_200_OK)
        self.assertEqual(submit_again.data["score"], 2)

        # Result review exposes correct options now
        review_res = self.client.get(reverse("attempt-result", args=[attempt_id]))
        self.assertEqual(review_res.status_code, status.HTTP_200_OK)
        self.assertTrue(review_res.data["questions"][0]["is_correct"])
        self.assertFalse(review_res.data["questions"][1]["is_correct"])

    def test_late_submission_marks_expired_and_grades_saved_answers(self):
        self.client.force_authenticate(user=self.student)
        start_res = self.client.post(reverse("attempt-start", args=[self.quiz.id]))
        attempt_id = start_res.data["id"]

        # Save Q1 right while within deadline
        save_ok = self.client.put(
            reverse("attempt-save-answer", args=[attempt_id]),
            {"question_id": self.q1.id, "selected_option_id": self.q1_right.id},
            format="json",
        )
        self.assertEqual(save_ok.status_code, status.HTTP_200_OK)

        # Move deadline into the past beyond the 5-second grace window
        Attempt.objects.filter(pk=attempt_id).update(
            deadline=timezone.now() - timedelta(seconds=30)
        )

        # Saving another answer after deadline is rejected
        save_late = self.client.put(
            reverse("attempt-save-answer", args=[attempt_id]),
            {"question_id": self.q2.id, "selected_option_id": self.q2_right.id},
            format="json",
        )
        self.assertEqual(save_late.status_code, status.HTTP_400_BAD_REQUEST)

        # Submitting after deadline returns saved Q1 score (2/5) and expired status
        res_submit = self.client.post(reverse("attempt-submit", args=[attempt_id]))
        self.assertEqual(res_submit.status_code, status.HTTP_200_OK)
        self.assertEqual(res_submit.data["status"], Attempt.STATUS_EXPIRED)
        self.assertTrue(res_submit.data["submitted_late"])
        self.assertEqual(res_submit.data["score"], 2)
