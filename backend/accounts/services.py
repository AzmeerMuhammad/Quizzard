import logging
from smtplib import SMTPException
from urllib.parse import urlencode
from django.conf import settings
from django.core import signing
from django.core.mail import send_mail
from django.db.models import Q
from django.utils import timezone
from .models import User

logger = logging.getLogger(__name__)


def send_verification(user):
    # Conditional update enforces the cooldown even for simultaneous requests.
    cutoff = timezone.now() - timezone.timedelta(seconds=60)
    sent_at = timezone.now()
    changed = (
        User.objects.filter(pk=user.pk)
        .filter(
            Q(verification_sent_at__isnull=True) | Q(verification_sent_at__lte=cutoff)
        )
        .update(verification_sent_at=sent_at)
    )
    if not changed:
        return "cooldown"
    token = signing.dumps({"uid": user.pk}, salt="email-verify")
    link = (
        settings.FRONTEND_URL.rstrip("/")
        + "/verify-email?" + urlencode({"token": token})
    )
    try:
        delivered = send_mail(
            "Verify your Quizzard email",
            "Welcome to Quizzard.\n\nVerify your email: " + link
            + "\n\nThis link expires in 24 hours. If you did not create an account, ignore this email.",
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
        )
        if not delivered:
            raise OSError("Email backend did not accept the message")
    except (SMTPException, OSError):
        # Keep the account recoverable and release only this send's cooldown.
        User.objects.filter(pk=user.pk, verification_sent_at=sent_at).update(
            verification_sent_at=None
        )
        # Avoid logging recipient addresses, credentials, or verification tokens.
        logger.error(
            "Verification email delivery failed; check the server email configuration."
        )
        return "failed"
    return (
        "console"
        if settings.EMAIL_BACKEND == "django.core.mail.backends.console.EmailBackend"
        else "sent"
    )
