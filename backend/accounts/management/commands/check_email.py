"""Validate email configuration, with an opt-in delivery test for operators."""
from smtplib import SMTPException
from email.utils import parseaddr
from urllib.parse import urlsplit
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.core.mail import get_connection, send_mail
from django.core.validators import validate_email


class Command(BaseCommand):
    help = "Check verification email settings; optionally send a test with --to ADDRESS."

    def add_arguments(self, parser):
        parser.add_argument("--to", help="Send one diagnostic email to this address.")

    def handle(self, *args, **options):
        url = urlsplit(settings.FRONTEND_URL)
        if url.scheme not in ("http", "https") or not url.hostname or url.query or url.fragment or url.path not in ("", "/"):
            raise CommandError("FRONTEND_URL must be the frontend origin, e.g. https://quiz.example.com (no path/query).")
        if settings.EMAIL_USE_TLS and settings.EMAIL_USE_SSL:
            raise CommandError("Enable either EMAIL_USE_TLS or EMAIL_USE_SSL, never both.")
        backend = settings.EMAIL_BACKEND
        if backend == "django.core.mail.backends.console.EmailBackend":
            self.stdout.write("Console mode: verification links print in the Django terminal; no inbox delivery.")
        elif backend == "django.core.mail.backends.smtp.EmailBackend":
            if not settings.EMAIL_HOST:
                raise CommandError("Set EMAIL_HOST to your SMTP provider's server.")
            try:
                sender = parseaddr(settings.DEFAULT_FROM_EMAIL)[1]
                validate_email(sender)
            except ValidationError as error:
                raise CommandError("Set DEFAULT_FROM_EMAIL to a valid sender address.") from error
            if sender.endswith("@localhost"):
                raise CommandError("Set DEFAULT_FROM_EMAIL to a sender verified with your SMTP provider.")
            if not settings.EMAIL_TIMEOUT or settings.EMAIL_TIMEOUT <= 0:
                raise CommandError("EMAIL_TIMEOUT must be a positive number of seconds.")
            self.stdout.write("SMTP configuration looks complete. Credentials and sender authorization still need a delivery test.")
        else:
            self.stdout.write("A custom email backend is configured; confirm that it supports inbox delivery.")
        get_connection()  # Also validates backend options without opening a connection.
        if url.hostname in ("localhost", "127.0.0.1", "::1"):
            self.stdout.write("FRONTEND_URL is local: links only work on this computer. Use your public frontend URL for other users.")
        if options["to"]:
            try:
                validate_email(options["to"])
            except ValidationError as error:
                raise CommandError("Provide a valid recipient with --to.") from error
            try:
                count = send_mail(
                    "Quizzard email delivery test",
                    "Your Quizzard server can send email. Verification links use the configured FRONTEND_URL.",
                    settings.DEFAULT_FROM_EMAIL,
                    [options["to"]],
                )
            except (SMTPException, OSError) as error:
                raise CommandError("Email delivery failed. Check SMTP credentials, encryption, sender authorization and network access.") from error
            if count != 1:
                raise CommandError("The email backend did not accept the test message.")
            self.stdout.write(self.style.SUCCESS("Test message accepted by the email backend. Check the recipient inbox/spam folder."))
