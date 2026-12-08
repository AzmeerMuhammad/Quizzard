from urllib.parse import urlencode
from django.conf import settings
from django.core import signing
from django.core.mail import send_mail
from django.utils import timezone
from .models import User


def send_verification(user):
    # Conditional update enforces the cooldown even for simultaneous requests.
    cutoff = timezone.now() - timezone.timedelta(seconds=60)
    from django.db.models import Q

    changed = (
        User.objects.filter(pk=user.pk)
        .filter(
            Q(verification_sent_at__isnull=True) | Q(verification_sent_at__lte=cutoff)
        )
        .update(verification_sent_at=timezone.now())
    )
    if not changed:
        return
    token = signing.dumps({"uid": user.pk}, salt="email-verify")
    link = settings.FRONTEND_URL + "/verify-email?" + urlencode({"token": token})
    send_mail(
        "Verify your Quizzard email",
        "Verify your email: " + link,
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
    )
