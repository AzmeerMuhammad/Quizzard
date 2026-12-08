from datetime import timedelta

from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsStudent
from quizzes.models import Option, Question, Quiz

from .models import Answer, Attempt
from .serializers import (
    SaveAnswerInputSerializer,
    serialize_attempt_result,
    serialize_attempt_session,
    serialize_attempt_summary,
)
from .services import (
    SUBMISSION_GRACE_SECONDS,
    compute_attempt_deadline,
    grade_and_close_attempt,
    lazy_expire_attempt,
    lazy_expire_attempts_for_student,
)


class StartAttemptView(APIView):
    """
    Start (or resume) a student's single attempt on a published quiz.
    Re-attempt prevention is enforced at both the DB level (UniqueConstraint on
    student + quiz) and application level inside an atomic transaction.
    """

    permission_classes = [IsStudent]

    @transaction.atomic
    def post(self, request, quiz_id):
        quiz = get_object_or_404(Quiz, pk=quiz_id, is_published=True)
        now = timezone.now()

        if quiz.opens_at and now < quiz.opens_at:
            return Response(
                {"detail": "This quiz has not opened yet."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quiz.closes_at and now > quiz.closes_at:
            return Response(
                {"detail": "This quiz window has closed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():
                existing = (
                    Attempt.objects.select_for_update()
                    .filter(student=request.user, quiz=quiz)
                    .first()
                )
                if existing:
                    if existing.status == Attempt.STATUS_IN_PROGRESS:
                        grace_cutoff = existing.deadline + timedelta(
                            seconds=SUBMISSION_GRACE_SECONDS
                        )
                        if now <= grace_cutoff:
                            # Resume the active attempt (supports browser refresh)
                            return Response(
                                serialize_attempt_session(existing, quiz, now, request),
                                status=status.HTTP_200_OK,
                            )
                        grade_and_close_attempt(
                            existing,
                            submitted_at=existing.deadline,
                            is_late=True,
                        )

                    return Response(
                        {"detail": "You have already attempted this quiz."},
                        status=status.HTTP_409_CONFLICT,
                    )

                deadline = compute_attempt_deadline(quiz, now)
                attempt = Attempt.objects.create(
                    student=request.user,
                    quiz=quiz,
                    started_at=now,
                    deadline=deadline,
                    status=Attempt.STATUS_IN_PROGRESS,
                )
        except IntegrityError:
            # Simultaneous double-click caught by UniqueConstraint(student, quiz)
            return Response(
                {"detail": "You have already attempted this quiz."},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            serialize_attempt_session(attempt, quiz, now, request),
            status=status.HTTP_201_CREATED,
        )


class AttemptDetailView(APIView):
    """Fetch/resume an in-progress attempt with lazy-expiry enforcement."""

    permission_classes = [IsStudent]

    def get(self, request, pk):
        attempt = get_object_or_404(Attempt, pk=pk)
        if attempt.student_id != request.user.id:
            return Response(
                {"detail": "You can only view your own attempts."},
                status=status.HTTP_403_FORBIDDEN,
            )
        attempt = lazy_expire_attempt(attempt.id)
        return Response(
            serialize_attempt_session(attempt, attempt.quiz, timezone.now(), request)
        )


class SaveAnswerView(APIView):
    """Autosave a single answer while the server deadline (+ grace) has not passed."""

    permission_classes = [IsStudent]

    @transaction.atomic
    def put(self, request, pk):
        attempt = get_object_or_404(Attempt, pk=pk)
        if attempt.student_id != request.user.id:
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)

        attempt = lazy_expire_attempt(attempt.id)
        if attempt.status != Attempt.STATUS_IN_PROGRESS:
            return Response(
                {"detail": "Time has expired or attempt is already submitted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = SaveAnswerInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question_id = serializer.validated_data["question_id"]
        selected_option_id = serializer.validated_data["selected_option_id"]

        question = Question.objects.filter(pk=question_id, quiz=attempt.quiz).first()
        if not question:
            return Response(
                {"detail": "Question does not belong to this quiz."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        option = Option.objects.filter(pk=selected_option_id, question=question).first()
        if not option:
            return Response(
                {"detail": "Option does not belong to this question."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        Answer.objects.update_or_create(
            attempt=attempt,
            question=question,
            defaults={"selected_option": option},
        )
        return Response(
            {"question_id": question.id, "selected_option_id": option.id},
            status=status.HTTP_200_OK,
        )


class SubmitAttemptView(APIView):
    """
    Idempotent atomic quiz submission.
    Claims submission through a conditional UPDATE; grades saved answers
    server-side and flags late submissions (past deadline + 5s grace) as expired.
    """

    permission_classes = [IsStudent]

    def post(self, request, pk):
        with transaction.atomic():
            attempt = get_object_or_404(
                Attempt.objects.select_for_update().select_related("quiz"),
                pk=pk,
            )
            if attempt.student_id != request.user.id:
                return Response(
                    {"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN
                )

            if attempt.status != Attempt.STATUS_IN_PROGRESS:
                return Response(serialize_attempt_summary(attempt))

            now = timezone.now()
            grace_cutoff = attempt.deadline + timedelta(
                seconds=SUBMISSION_GRACE_SECONDS
            )
            is_late = now > grace_cutoff
            grade_and_close_attempt(
                attempt,
                submitted_at=attempt.deadline if is_late else now,
                is_late=is_late,
            )

        return Response(serialize_attempt_summary(attempt))


class AttemptResultView(APIView):
    """Return full per-question review only after submission or expiry."""

    permission_classes = [IsStudent]

    def get(self, request, pk):
        attempt = get_object_or_404(Attempt.objects.select_related("quiz"), pk=pk)
        if attempt.student_id != request.user.id:
            return Response(
                {"detail": "You can only view your own results."},
                status=status.HTTP_403_FORBIDDEN,
            )

        attempt = lazy_expire_attempt(attempt.id)
        if attempt.status == Attempt.STATUS_IN_PROGRESS:
            return Response(
                {"detail": "Submit the quiz first to view your result review."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(serialize_attempt_result(attempt))


class MyAttemptsListView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        lazy_expire_attempts_for_student(request.user)
        attempts = (
            Attempt.objects.filter(student=request.user)
            .select_related("quiz")
            .order_by("-started_at")
        )
        rows = []
        for attempt in attempts:
            if attempt.status == Attempt.STATUS_IN_PROGRESS:
                rows.append(
                    {
                        "id": attempt.id,
                        "quiz_id": attempt.quiz_id,
                        "quiz_title": attempt.quiz.title,
                        "subject": attempt.quiz.subject,
                        "score": None,
                        "total_marks": None,
                        "percentage": None,
                        "passed": None,
                        "status": attempt.status,
                        "started_at": attempt.started_at.isoformat(),
                        "submitted_at": None,
                        "time_taken_seconds": None,
                    }
                )
            else:
                summary = serialize_attempt_summary(attempt)
                rows.append(
                    {
                        "id": summary["id"],
                        "quiz_id": attempt.quiz_id,
                        "quiz_title": summary["quiz_title"],
                        "subject": summary["subject"],
                        "score": summary["score"],
                        "total_marks": summary["total_marks"],
                        "percentage": summary["percentage"],
                        "passed": summary["passed"],
                        "status": summary["status"],
                        "started_at": summary["started_at"],
                        "submitted_at": summary["submitted_at"],
                        "time_taken_seconds": summary["time_taken_seconds"],
                    }
                )
        return Response(rows)


class MyStatsView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        lazy_expire_attempts_for_student(request.user)
        completed = list(
            Attempt.objects.filter(student=request.user)
            .exclude(status=Attempt.STATUS_IN_PROGRESS)
            .select_related("quiz")
            .order_by("-started_at")
        )
        if not completed:
            return Response(
                {
                    "quizzes_taken": 0,
                    "average_percentage": 0,
                    "best_percentage": 0,
                    "pass_count": 0,
                    "streak": 0,
                }
            )

        percentages = []
        passed_flags = []
        for a in completed:
            pct = round((a.score / a.total_marks) * 100) if a.total_marks else 0
            percentages.append(pct)
            passed_flags.append(
                a.score * 100 >= a.quiz.pass_percentage * a.total_marks
                if a.total_marks
                else False
            )

        streak = 0
        for passed in passed_flags:
            if passed:
                streak += 1
            else:
                break

        return Response(
            {
                "quizzes_taken": len(completed),
                "average_percentage": round(sum(percentages) / len(percentages)),
                "best_percentage": max(percentages),
                "pass_count": sum(1 for p in passed_flags if p),
                "streak": streak,
            }
        )
