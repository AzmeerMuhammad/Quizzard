from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from django.db import connections
from django.test import TransactionTestCase
from rest_framework.test import APIClient
from accounts.models import User
from quizzes.models import Quiz, Question, Option
from .models import Attempt, Answer
from notifications.models import Notification


class SQLiteConcurrencyTests(TransactionTestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            email="teacher@race.test",
            name="Teacher",
            role="teacher",
            email_verified=True,
        )
        self.student = User.objects.create_user(
            email="student@race.test", name="Student", email_verified=True
        )
        self.quiz = Quiz.objects.create(
            teacher=self.teacher,
            title="Concurrent quiz",
            subject="Concurrency",
            is_published=True,
        )
        self.question = Question.objects.create(
            quiz=self.quiz, text="Pick correct", marks=2
        )
        self.option = Option.objects.create(
            question=self.question, text="Correct", is_correct=True
        )
        Option.objects.create(question=self.question, text="Wrong")

    def parallel(self, method, path, payload=None):
        barrier = Barrier(2)

        def call(_):
            client = APIClient()
            client.force_authenticate(self.student)
            try:
                barrier.wait(timeout=10)
                response = getattr(client, method)(path, payload or {}, format="json")
                return response.status_code, response.data
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as pool:
            return list(pool.map(call, range(2)))

    def test_simultaneous_start_save_submit_and_single_notification(self):
        if str(connections["default"].settings_dict["NAME"]).startswith("file:memory"):
            self.skipTest("Use --settings=config.test_settings for SQLite concurrency.")
        results = self.parallel("post", f"/api/quizzes/{self.quiz.pk}/start/")
        self.assertEqual(sorted(r[0] for r in results), [200, 201])
        self.assertEqual(Attempt.objects.count(), 1)
        attempt = Attempt.objects.get()
        results = self.parallel(
            "put",
            f"/api/attempts/{attempt.pk}/answers/",
            {"question_id": self.question.pk, "selected_option_id": self.option.pk},
        )
        self.assertEqual([r[0] for r in results], [200, 200])
        self.assertEqual(Answer.objects.count(), 1)
        results = self.parallel("post", f"/api/attempts/{attempt.pk}/submit/")
        self.assertEqual([r[0] for r in results], [200, 200])
        self.assertEqual([r[1]["score"] for r in results], [2, 2])
        self.assertEqual(
            Notification.objects.filter(
                user=self.teacher, type="attempt_submitted"
            ).count(),
            1,
        )
        self.assertEqual(
            [
                r[0]
                for r in self.parallel("post", f"/api/quizzes/{self.quiz.pk}/start/")
            ],
            [409, 409],
        )
