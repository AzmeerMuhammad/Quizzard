from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from attempts.models import Answer, Attempt
from attempts.services import grade_and_close_attempt
from quizzes.models import Option, Question, Quiz


class AnalyticsTests(APITestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            email="analytics_teacher@edu.test",
            password="password123",
            name="Prof. Analytics",
            role="teacher",
        )
        self.s1 = User.objects.create_user(
            email="s_a@edu.test", password="password123", name="Alice", role="student"
        )
        self.s2 = User.objects.create_user(
            email="s_b@edu.test", password="password123", name="Bob", role="student"
        )

        self.quiz = Quiz.objects.create(
            teacher=self.teacher,
            title="Analytics Exam",
            subject="Data",
            duration_minutes=10,
            pass_percentage=60,
            is_published=True,
        )
        self.q1 = Question.objects.create(quiz=self.quiz, text="Q1", marks=1, order=1)
        self.q1_right = Option.objects.create(
            question=self.q1, text="R", is_correct=True
        )
        self.q1_wrong = Option.objects.create(
            question=self.q1, text="W", is_correct=False
        )

        self.q2 = Question.objects.create(quiz=self.quiz, text="Q2", marks=1, order=2)
        self.q2_right = Option.objects.create(
            question=self.q2, text="R", is_correct=True
        )
        self.q2_wrong = Option.objects.create(
            question=self.q2, text="W", is_correct=False
        )

        now = timezone.now()
        # Alice scores 2/2 (100%)
        a1 = Attempt.objects.create(
            student=self.s1,
            quiz=self.quiz,
            started_at=now - timedelta(minutes=8),
            deadline=now + timedelta(minutes=2),
        )
        Answer.objects.create(
            attempt=a1, question=self.q1, selected_option=self.q1_right
        )
        Answer.objects.create(
            attempt=a1, question=self.q2, selected_option=self.q2_right
        )
        grade_and_close_attempt(a1, submitted_at=now - timedelta(minutes=5))

        # Bob scores 1/2 (50%, fail because pass=60%)
        a2 = Attempt.objects.create(
            student=self.s2,
            quiz=self.quiz,
            started_at=now - timedelta(minutes=6),
            deadline=now + timedelta(minutes=4),
        )
        Answer.objects.create(
            attempt=a2, question=self.q1, selected_option=self.q1_right
        )
        Answer.objects.create(
            attempt=a2, question=self.q2, selected_option=self.q2_wrong
        )
        grade_and_close_attempt(a2, submitted_at=now - timedelta(minutes=2))

    def test_analytics_aggregations(self):
        self.client.force_authenticate(user=self.teacher)
        res = self.client.get(reverse("teacher-quiz-analytics", args=[self.quiz.id]))
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        self.assertEqual(res.data["total_attempts"], 2)
        self.assertEqual(res.data["average_percentage"], 75)
        self.assertEqual(res.data["highest"], 100)
        self.assertEqual(res.data["lowest"], 50)
        self.assertEqual(res.data["pass_rate"], 50)

        # Q1 got 2/2 = 100%, Q2 got 1/2 = 50%
        difficulty = {
            item["question_id"]: item["percent_correct"]
            for item in res.data["question_difficulty"]
        }
        self.assertEqual(difficulty[self.q1.id], 100)
        self.assertEqual(difficulty[self.q2.id], 50)

        # Distribution buckets
        buckets = {b["range"]: b["count"] for b in res.data["score_distribution"]}
        self.assertEqual(buckets["41-50"], 1)
        self.assertEqual(buckets["91-100"], 1)
        self.assertEqual(len(res.data["results"]), 2)
