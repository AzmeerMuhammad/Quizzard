from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from quizzes.models import Option, Question, Quiz


class QuizPermissionAndValidationTests(APITestCase):
    def setUp(self):
        self.teacher1 = User.objects.create_user(
            email="teacher1@edu.test",
            password="password123",
            name="Teacher 1",
            role="teacher",
        )
        self.teacher2 = User.objects.create_user(
            email="teacher2@edu.test",
            password="password123",
            name="Teacher 2",
            role="teacher",
        )
        self.student = User.objects.create_user(
            email="student@edu.test",
            password="password123",
            name="Student",
            role="student",
        )

        self.quiz = Quiz.objects.create(
            teacher=self.teacher1,
            title="Owner Quiz",
            subject="Math",
            duration_minutes=15,
            pass_percentage=60,
            is_published=False,
        )
        q = Question.objects.create(quiz=self.quiz, text="1+1?", marks=1, order=1)
        Option.objects.create(question=q, text="2", is_correct=True)
        Option.objects.create(question=q, text="3", is_correct=False)

    def test_teacher_cannot_access_another_teachers_quiz(self):
        self.client.force_authenticate(user=self.teacher2)
        res = self.client.get(reverse("teacher-quiz-detail", args=[self.quiz.id]))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

        del_res = self.client.delete(
            reverse("teacher-quiz-detail", args=[self.quiz.id])
        )
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)

        analytics_res = self.client.get(
            reverse("teacher-quiz-analytics", args=[self.quiz.id])
        )
        self.assertEqual(analytics_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_role_isolation_between_student_and_teacher(self):
        self.client.force_authenticate(user=self.student)
        res = self.client.get(reverse("teacher-quiz-list"))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.teacher1)
        res2 = self.client.get(reverse("student-quiz-list"))
        self.assertEqual(res2.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_quiz_validates_one_correct_option(self):
        self.client.force_authenticate(user=self.teacher1)
        bad_payload = {
            "title": "Broken Quiz",
            "subject": "Science",
            "duration_minutes": 10,
            "pass_percentage": 50,
            "is_published": True,
            "questions": [
                {
                    "text": "No correct answer here",
                    "marks": 1,
                    "options": [
                        {"text": "A", "is_correct": False},
                        {"text": "B", "is_correct": False},
                    ],
                }
            ],
        }
        res = self.client.post(reverse("teacher-quiz-list"), bad_payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
