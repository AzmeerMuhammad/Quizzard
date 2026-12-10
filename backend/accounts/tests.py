"""Verification delivery and recovery, using captured email rather than real inboxes."""
from io import StringIO
from smtplib import SMTPAuthenticationError
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from django.core import mail
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import override_settings
from rest_framework.test import APITestCase
from .models import User


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class VerificationDeliveryTests(APITestCase):
    payload = {
        "name": "New User", "email": "new@example.com",
        "password": "password123", "role": "student",
    }

    @override_settings(FRONTEND_URL="https://quiz.example.com/")
    def test_actual_email_link_verifies_each_role_and_allows_login(self):
        for role in ("student", "teacher"):
            with self.subTest(role=role):
                payload = {**self.payload, "role": role, "email": role + "@example.com"}
                response = self.client.post("/api/auth/register/", payload)
                self.assertEqual(response.status_code, 201)
                self.assertEqual(response.data["email_delivery"], "sent")
                message = mail.outbox[-1]
                self.assertEqual(message.to, [payload["email"]])
                link = next(line.split("Verify your email: ")[1] for line in message.body.splitlines() if line.startswith("Verify your email: "))
                parsed = urlsplit(link)
                self.assertEqual(parsed.netloc, "quiz.example.com")
                self.assertEqual(parsed.path, "/verify-email")
                token = parse_qs(parsed.query)["token"][0]
                self.assertEqual(self.client.post("/api/auth/verify-email/", {"token": token}).status_code, 200)
                self.assertEqual(self.client.post("/api/auth/login/", {"email": payload["email"], "password": payload["password"]}).status_code, 200)

    @patch("accounts.services.send_mail", side_effect=SMTPAuthenticationError(535, b"Bad credentials"))
    def test_failed_registration_delivery_preserves_recoverable_account(self, send):
        with self.assertLogs("accounts.services", level="ERROR"):
            response = self.client.post("/api/auth/register/", self.payload)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["email_delivery"], "failed")
        self.assertNotIn("token", response.data)
        user = User.objects.get(email=self.payload["email"])
        self.assertFalse(user.email_verified)
        self.assertIsNone(user.verification_sent_at)
        send.side_effect = None
        send.return_value = 1
        self.client.post("/api/auth/resend-verification/", {"email": user.email})
        user.refresh_from_db()
        self.assertIsNotNone(user.verification_sent_at)
        self.assertEqual(send.call_count, 2)
        self.assertEqual(self.client.post("/api/auth/login/", {"email": user.email, "password": self.payload["password"]}).status_code, 403)

    @patch("accounts.services.send_mail", return_value=0)
    def test_zero_accepted_messages_is_a_delivery_failure(self, send):
        with self.assertLogs("accounts.services", level="ERROR"):
            response = self.client.post("/api/auth/register/", self.payload)
        self.assertEqual(response.data["email_delivery"], "failed")
        self.assertIsNone(User.objects.get(email=self.payload["email"]).verification_sent_at)

    @patch("accounts.services.send_mail", side_effect=TimeoutError)
    def test_resend_failure_retains_generic_response_and_releases_cooldown(self, send):
        user = User.objects.create_user(**self.payload)
        with self.assertLogs("accounts.services", level="ERROR"):
            known = self.client.post("/api/auth/resend-verification/", {"email": user.email})
        unknown = self.client.post("/api/auth/resend-verification/", {"email": "unknown@example.com"})
        self.assertEqual(known.status_code, 200)
        self.assertEqual(known.data, unknown.data)
        user.refresh_from_db()
        self.assertIsNone(user.verification_sent_at)
        self.assertFalse(user.email_verified)

    def test_malformed_verification_payloads_are_client_errors(self):
        for token in (None, [], {}, 123, "", "invalid"):
            with self.subTest(token=token):
                self.assertEqual(self.client.post("/api/auth/verify-email/", {"token": token}, format="json").status_code, 400)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.console.EmailBackend", FRONTEND_URL="http://localhost:5173", EMAIL_USE_TLS=True, EMAIL_USE_SSL=False)
    def test_diagnostics_explain_console_and_local_links(self):
        output = StringIO()
        call_command("check_email", stdout=output)
        self.assertIn("no inbox delivery", output.getvalue())
        self.assertIn("only work on this computer", output.getvalue())

    @override_settings(EMAIL_USE_TLS=True, EMAIL_USE_SSL=True)
    def test_diagnostics_reject_conflicting_encryption(self):
        with self.assertRaisesMessage(CommandError, "never both"):
            call_command("check_email")

    @override_settings(FRONTEND_URL="https://quiz.example.com/verify-email")
    def test_diagnostics_reject_incorrect_frontend_origin(self):
        with self.assertRaisesMessage(CommandError, "frontend origin"):
            call_command("check_email")

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.smtp.EmailBackend",
        EMAIL_HOST="smtp.example.com", DEFAULT_FROM_EMAIL="Quizzard <quiz@example.com>",
        FRONTEND_URL="https://quiz.example.com", EMAIL_USE_TLS=True, EMAIL_USE_SSL=False,
    )
    def test_diagnostics_accept_sender_display_name_without_sending(self):
        with patch("accounts.management.commands.check_email.send_mail") as send:
            output = StringIO()
            call_command("check_email", stdout=output)
            send.assert_not_called()
        self.assertIn("SMTP configuration looks complete", output.getvalue())
