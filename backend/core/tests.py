import io
import json
import tempfile
from datetime import timedelta
from unittest.mock import Mock, patch
from PIL import Image
from django.core import signing, mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase
from accounts.models import User
from accounts.services import send_verification
from attempts.models import Attempt
from quizzes.models import Quiz, Question, Option
from notifications.models import Notification


class FeatureTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.teacher = User.objects.create_user(
            email="teacher@example.com",
            password="password123",
            name="Teacher",
            role="teacher",
            email_verified=True,
        )
        self.student = User.objects.create_user(
            email="student@example.com",
            password="password123",
            name="Student",
            email_verified=True,
        )
        self.other = User.objects.create_user(
            email="other@example.com",
            password="password123",
            name="Other",
            role="teacher",
            email_verified=True,
        )
        self.quiz = Quiz.objects.create(
            teacher=self.teacher, title="Physics", subject="Physics"
        )
        self.question = Question.objects.create(
            quiz=self.quiz, text="Question", marks=2
        )
        self.correct = Option.objects.create(
            question=self.question, text="Right", is_correct=True
        )
        Option.objects.create(question=self.question, text="Wrong")

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_registration_verification_login_and_cooldown(self):
        result = self.client.post(
            "/api/auth/register/",
            {
                "name": "New",
                "email": "New@Example.com",
                "password": "password123",
                "role": "student",
            },
        )
        self.assertEqual(result.status_code, 201)
        self.assertNotIn("token", result.data)
        self.assertEqual(len(mail.outbox), 1)
        user = User.objects.get(email="new@example.com")
        response = self.client.post(
            "/api/auth/login/", {"email": user.email, "password": "password123"}
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["code"], "email_not_verified")
        self.client.post("/api/auth/resend-verification/", {"email": user.email})
        self.assertEqual(len(mail.outbox), 1)
        user.verification_sent_at = timezone.now() - timedelta(seconds=61)
        user.save()
        send_verification(user)
        self.assertEqual(len(mail.outbox), 2)
        token = signing.dumps({"uid": user.pk}, salt="email-verify")
        for _ in range(2):
            self.assertEqual(
                self.client.post(
                    "/api/auth/verify-email/", {"token": token}
                ).status_code,
                200,
            )
        self.assertEqual(
            self.client.post(
                "/api/auth/login/", {"email": user.email, "password": "password123"}
            ).status_code,
            200,
        )
        self.assertEqual(
            self.client.post(
                "/api/auth/verify-email/", {"token": token + "x"}
            ).status_code,
            400,
        )
        with patch("django.core.signing.time.time", return_value=1):
            expired = signing.dumps({"uid": user.pk}, salt="email-verify")
        self.assertEqual(
            self.client.post("/api/auth/verify-email/", {"token": expired}).status_code,
            400,
        )

    def publish(self):
        self.client.force_authenticate(self.teacher)
        return self.client.post(f"/api/teacher/quizzes/{self.quiz.pk}/publish/")

    def test_publish_submit_expiry_notifications_and_ownership(self):
        self.assertEqual(self.publish().status_code, 200)
        self.assertEqual(
            Notification.objects.filter(
                user=self.student, type="quiz_published"
            ).count(),
            1,
        )
        self.client.force_authenticate(self.student)
        start = self.client.post(f"/api/quizzes/{self.quiz.pk}/start/").data
        self.client.put(
            f"/api/attempts/{start['id']}/answers/",
            {"question_id": self.question.pk, "selected_option_id": self.correct.pk},
        )
        Attempt.objects.filter(pk=start["id"]).update(
            deadline=timezone.now() - timedelta(seconds=10)
        )
        result = self.client.get(f"/api/attempts/{start['id']}/result/")
        self.assertEqual(result.data["score"], 2)
        self.assertTrue(result.data["submitted_late"])
        self.client.get(f"/api/attempts/{start['id']}/result/")
        self.client.post(f"/api/attempts/{start['id']}/submit/")
        self.assertEqual(
            Notification.objects.filter(
                user=self.teacher, type="attempt_submitted"
            ).count(),
            1,
        )
        self.assertEqual(
            Notification.objects.filter(
                user=self.student, type="attempt_expired"
            ).count(),
            1,
        )
        other = Notification.objects.get(user=self.teacher, type="attempt_submitted")
        self.assertEqual(
            self.client.post(f"/api/notifications/{other.pk}/read/").status_code, 404
        )
        self.assertEqual(
            self.client.get("/api/notifications/unread-count/").data["count"], 2
        )
        own = Notification.objects.filter(user=self.student).first()
        self.assertEqual(
            self.client.post(f"/api/notifications/{own.pk}/read/").status_code, 200
        )
        self.client.post("/api/notifications/read-all/")
        self.assertEqual(
            self.client.get("/api/notifications/unread-count/").data["count"], 0
        )

    def csv(self, text):
        return self.client.post(
            f"/api/teacher/quizzes/{self.quiz.pk}/import-questions/",
            {
                "file": SimpleUploadedFile(
                    "questions.csv", text.encode("utf-8-sig"), "text/csv"
                )
            },
            format="multipart",
        )

    def test_csv_all_or_nothing_and_ownership(self):
        self.client.force_authenticate(self.teacher)
        header = "question,option_a,option_b,option_c,option_d,correct,marks\r\n"
        valid = "New question,Yes,No,,,A,3\r\n"
        before = self.quiz.questions.count()
        response = self.csv(header + valid + "Bad,Yes,No,,,D,1\r\n")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["errors"][0]["row"], 3)
        self.assertEqual(self.quiz.questions.count(), before)
        self.assertEqual(self.csv(header + valid).status_code, 201)
        self.assertEqual(self.quiz.questions.count(), before + 1)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.csv(header + valid).status_code, 404)

    def image(self):
        stream = io.BytesIO()
        Image.new("RGB", (10, 10), "blue").save(stream, "PNG")
        return SimpleUploadedFile("untrusted.png", stream.getvalue(), "image/png")

    def test_images_validation_permissions_cleanup_and_locked_questions(self):
        with tempfile.TemporaryDirectory() as directory, override_settings(
            MEDIA_ROOT=directory
        ):
            self.client.force_authenticate(self.teacher)
            path = f"/api/teacher/quizzes/{self.quiz.pk}/cover/"
            response = self.client.post(
                path, {"file": self.image()}, format="multipart"
            )
            self.assertEqual(response.status_code, 200)
            self.assertTrue(
                response.data["cover_image"].startswith("http://testserver/media/")
            )
            self.assertNotIn("untrusted", response.data["cover_image"])
            self.quiz.refresh_from_db()
            old = self.quiz.cover_image.path
            with self.captureOnCommitCallbacks(execute=True):
                self.client.post(path, {"file": self.image()}, format="multipart")
            from pathlib import Path

            self.assertFalse(Path(old).exists())
            self.assertEqual(
                self.client.post(
                    path,
                    {"file": SimpleUploadedFile("fake.png", b"fake", "image/png")},
                    format="multipart",
                ).status_code,
                400,
            )
            self.assertEqual(
                self.client.post(
                    path,
                    {
                        "file": SimpleUploadedFile(
                            "big.png", b"x" * 2097153, "image/png"
                        )
                    },
                    format="multipart",
                ).status_code,
                413,
            )
            self.client.force_authenticate(self.other)
            self.assertEqual(
                self.client.post(
                    path, {"file": self.image()}, format="multipart"
                ).status_code,
                404,
            )
            self.client.force_authenticate(self.student)
            self.assertEqual(
                self.client.post(
                    path, {"file": self.image()}, format="multipart"
                ).status_code,
                403,
            )
            self.assertEqual(
                self.client.post(
                    "/api/auth/avatar/", {"file": self.image()}, format="multipart"
                ).status_code,
                200,
            )
            self.assertEqual(self.client.delete("/api/auth/avatar/").status_code, 200)
            self.publish()
            self.client.force_authenticate(self.student)
            self.client.post(f"/api/quizzes/{self.quiz.pk}/start/")
            self.client.force_authenticate(self.teacher)
            self.assertEqual(
                self.client.post(
                    f"/api/teacher/questions/{self.question.pk}/image/",
                    {"file": self.image()},
                    format="multipart",
                ).status_code,
                400,
            )
            self.assertEqual(
                self.client.post(
                    path, {"file": self.image()}, format="multipart"
                ).status_code,
                200,
            )

    @override_settings(GEMINI_API_KEY="test-key", GEMINI_MODEL="test-model")
    @patch("ai_features.views.requests.post")
    def test_ai_validation_roles_failures_and_throttle(self, post):
        payload = {"topic": "Physics", "difficulty": "Easy", "count": 1}
        self.client.force_authenticate(self.student)
        self.assertEqual(
            self.client.post(
                "/api/teacher/ai/generate-questions/", payload
            ).status_code,
            403,
        )
        self.client.force_authenticate(self.teacher)
        response = Mock()
        response.json.return_value = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": json.dumps(
                                    [
                                        {
                                            "question": "Which?",
                                            "options": ["A", "B"],
                                            "correct_index": 0,
                                            "marks": 1,
                                        }
                                    ]
                                )
                            }
                        ]
                    }
                }
            ]
        }
        post.return_value = response
        self.assertEqual(
            self.client.post(
                "/api/teacher/ai/generate-questions/", payload
            ).status_code,
            200,
        )
        self.assertEqual(post.call_args.kwargs["timeout"], 20)
        response.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": "not json"}]}}]
        }
        self.assertEqual(
            self.client.post(
                "/api/teacher/ai/generate-questions/", payload
            ).status_code,
            502,
        )
        for _ in range(8):
            self.client.post("/api/teacher/ai/generate-questions/", payload)
        self.assertEqual(
            self.client.post(
                "/api/teacher/ai/generate-questions/", payload
            ).status_code,
            429,
        )

    @override_settings(GEMINI_API_KEY="")
    def test_ai_unconfigured(self):
        self.client.force_authenticate(self.teacher)
        self.assertFalse(self.client.get("/api/features/").data["ai_generation"])
        self.assertEqual(
            self.client.post(
                "/api/teacher/ai/generate-questions/",
                {"topic": "Physics", "difficulty": "Easy", "count": 1},
            ).status_code,
            503,
        )

    def test_recommendations_difficulty_and_historical_lock(self):
        self.publish()
        self.client.force_authenticate(self.student)
        data = self.client.get("/api/my/recommendations/").data
        self.assertEqual(data["recommended_quizzes"][0]["id"], self.quiz.pk)
        self.assertEqual(data["recommended_quizzes"][0]["difficulty"], "New")
        now = timezone.now()
        Attempt.objects.create(
            student=self.student,
            quiz=self.quiz,
            started_at=now,
            deadline=now,
            submitted_at=now,
            status="submitted",
            score=0,
            total_marks=2,
        )
        weak = Quiz.objects.create(
            teacher=self.teacher,
            title="More physics",
            subject="Physics",
            is_published=True,
        )
        Quiz.objects.create(
            teacher=self.teacher, title="New subject", subject="Math", is_published=True
        )
        data = self.client.get("/api/my/recommendations/").data
        self.assertEqual(data["recommended_quizzes"][0]["id"], weak.pk)
        self.assertNotIn(self.quiz.pk, [q["id"] for q in data["recommended_quizzes"]])
        self.assertEqual(data["focus_areas"][0]["average_percentage"], 0)
        self.client.force_authenticate(self.teacher)
        response = self.client.get(f"/api/teacher/quizzes/{self.quiz.pk}/")
        payload = dict(response.data)
        payload["duration_minutes"] = 20
        self.assertEqual(
            self.client.put(
                f"/api/teacher/quizzes/{self.quiz.pk}/", payload, format="json"
            ).status_code,
            400,
        )
        payload["duration_minutes"] = self.quiz.duration_minutes
        payload["title"] = "Updated"
        self.assertEqual(
            self.client.put(
                f"/api/teacher/quizzes/{self.quiz.pk}/", payload, format="json"
            ).status_code,
            200,
        )

    def test_difficulty_thresholds_and_total_marks_no_join_inflation(self):
        from quizzes.serializers import StudentQuizDetailSerializer

        now = timezone.now()
        for index in range(3):
            student = User.objects.create_user(
                email=f"extra{index}@example.com", name="Extra"
            )
            Attempt.objects.create(
                student=student,
                quiz=self.quiz,
                started_at=now,
                deadline=now,
                submitted_at=now,
                status="submitted",
                score=2,
                total_marks=2,
            )
        self.assertEqual(
            StudentQuizDetailSerializer(self.quiz, context={"now": now}).data[
                "difficulty"
            ],
            "Easy",
        )
        Attempt.objects.filter(quiz=self.quiz).update(score=1)
        self.assertEqual(
            StudentQuizDetailSerializer(self.quiz, context={"now": now}).data[
                "difficulty"
            ],
            "Medium",
        )
        Attempt.objects.filter(quiz=self.quiz).update(score=0)
        self.assertEqual(
            StudentQuizDetailSerializer(self.quiz, context={"now": now}).data[
                "difficulty"
            ],
            "Hard",
        )
        self.client.force_authenticate(self.teacher)
        row = self.client.get("/api/teacher/quizzes/").data[0]
        self.assertEqual(row["total_marks"], 2)
        self.assertEqual(row["attempt_count"], 3)

    def test_profile_cannot_change_role_or_email(self):
        self.client.force_authenticate(self.student)
        response = self.client.patch(
            "/api/auth/me/",
            {"name": "New name", "role": "teacher", "email": "changed@example.com"},
        )
        self.assertEqual(response.status_code, 200)
        self.student.refresh_from_db()
        self.assertEqual(
            (self.student.role, self.student.email, self.student.name),
            ("student", "student@example.com", "New name"),
        )
