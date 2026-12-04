from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from attempts.models import Attempt
from attempts.services import SUBMISSION_GRACE_SECONDS, lazy_expire_attempt


class Command(BaseCommand):
    help = 'Grade and expire any in-progress attempts whose server deadline has passed.'

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(seconds=SUBMISSION_GRACE_SECONDS)
        overdue_ids = list(
            Attempt.objects.filter(
                status=Attempt.STATUS_IN_PROGRESS,
                deadline__lt=cutoff,
            ).values_list('id', flat=True)
        )
        for attempt_id in overdue_ids:
            lazy_expire_attempt(attempt_id)

        self.stdout.write(
            self.style.SUCCESS(f'Closed {len(overdue_ids)} expired attempt(s).')
        )

