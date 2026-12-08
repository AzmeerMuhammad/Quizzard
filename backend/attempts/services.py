from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from quizzes.models import Question

from .models import Answer, Attempt

# Small network-latency grace window for autosave and final submit calls.
SUBMISSION_GRACE_SECONDS = 5


def compute_attempt_deadline(quiz, started_at):
    """
    Compute the server-authoritative deadline:
    min(started_at + duration, quiz.closes_at if set).
    """
    duration_end = started_at + timedelta(minutes=quiz.duration_minutes)
    if quiz.closes_at:
        return min(duration_end, quiz.closes_at)
    return duration_end


@transaction.atomic
def grade_and_close_attempt(attempt, *, submitted_at=None, is_late=False):
    """
    Server-side auto-grading inside an active transaction.
    Marks every quiz question as correct/incorrect based on saved answers,
    computes score and total_marks, and seals the attempt status.
    """
    now = submitted_at or timezone.now()
    # SQLite ignores select_for_update. A conditional write claims submission;
    # IMMEDIATE transactions serialize autosave/start/submit writers before reads.
    target_status = Attempt.STATUS_EXPIRED if is_late else Attempt.STATUS_SUBMITTED
    claimed = Attempt.objects.filter(
        pk=attempt.pk, status=Attempt.STATUS_IN_PROGRESS
    ).update(status=target_status, submitted_at=now)
    if not claimed:
        attempt.refresh_from_db()
        return attempt

    questions = list(
        Question.objects.filter(quiz=attempt.quiz).prefetch_related("options")
    )
    existing_answers = {
        ans.question_id: ans
        for ans in Answer.objects.filter(attempt=attempt).select_related(
            "selected_option"
        )
    }

    score = 0
    total_marks = 0

    for question in questions:
        total_marks += question.marks
        ans = existing_answers.get(question.id)
        if ans and ans.selected_option_id:
            is_correct = bool(
                ans.selected_option
                and ans.selected_option.question_id == question.id
                and ans.selected_option.is_correct
            )
            if ans.is_correct != is_correct:
                ans.is_correct = is_correct
                ans.save(update_fields=["is_correct"])
            if is_correct:
                score += question.marks
        else:
            Answer.objects.update_or_create(
                attempt=attempt,
                question=question,
                defaults={"selected_option": None, "is_correct": False},
            )

    attempt.score = score
    attempt.total_marks = total_marks
    attempt.status = Attempt.STATUS_EXPIRED if is_late else Attempt.STATUS_SUBMITTED
    attempt.submitted_late = bool(is_late)
    attempt.submitted_at = attempt.submitted_at or now
    attempt.save(
        update_fields=[
            "score",
            "total_marks",
            "status",
            "submitted_late",
            "submitted_at",
        ]
    )
    from notifications.services import notify

    notify(
        attempt.quiz.teacher,
        "attempt_submitted",
        attempt.student.name + " submitted " + attempt.quiz.title,
        f"Score: {score}/{total_marks}",
        f"/teacher/quizzes/{attempt.quiz_id}/analytics",
    )
    if is_late:
        notify(
            attempt.student,
            "attempt_expired",
            "Time ran out on " + attempt.quiz.title,
            "Your saved answers have been graded.",
            f"/student/results/{attempt.pk}",
        )
    return attempt


@transaction.atomic
def lazy_expire_attempt(attempt_id):
    """
    Lock and grade an in-progress attempt if its server deadline + grace has passed.
    Safe against concurrent requests via the conditional grading claim.
    """
    attempt = (
        Attempt.objects.select_for_update().select_related("quiz").get(pk=attempt_id)
    )
    if attempt.status != Attempt.STATUS_IN_PROGRESS:
        return attempt

    grace_cutoff = attempt.deadline + timedelta(seconds=SUBMISSION_GRACE_SECONDS)
    if timezone.now() > grace_cutoff:
        return grade_and_close_attempt(
            attempt,
            submitted_at=attempt.deadline,
            is_late=True,
        )
    return attempt


def lazy_expire_attempts_for_student(student):
    """Expire any overdue in-progress attempts belonging to this student."""
    cutoff = timezone.now() - timedelta(seconds=SUBMISSION_GRACE_SECONDS)
    overdue_ids = list(
        Attempt.objects.filter(
            student=student,
            status=Attempt.STATUS_IN_PROGRESS,
            deadline__lt=cutoff,
        ).values_list("id", flat=True)
    )
    for attempt_id in overdue_ids:
        lazy_expire_attempt(attempt_id)


def lazy_expire_attempts_for_quiz(quiz):
    """Expire any overdue in-progress attempts for a quiz before computing analytics."""
    cutoff = timezone.now() - timedelta(seconds=SUBMISSION_GRACE_SECONDS)
    overdue_ids = list(
        Attempt.objects.filter(
            quiz=quiz,
            status=Attempt.STATUS_IN_PROGRESS,
            deadline__lt=cutoff,
        ).values_list("id", flat=True)
    )
    for attempt_id in overdue_ids:
        lazy_expire_attempt(attempt_id)
