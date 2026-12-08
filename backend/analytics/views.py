from django.db.models import Avg, Count, ExpressionWrapper, F, FloatField, Max, Min, Q
from django.db.models.functions import Cast, NullIf
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from attempts.models import Attempt
from attempts.services import lazy_expire_attempts_for_quiz
from core.permissions import IsQuizOwner, IsTeacher
from quizzes.models import Question, Quiz

BUCKETS = [
    ("b_0_10", "0-10", 0.0, 10.0),
    ("b_11_20", "11-20", 10.0001, 20.0),
    ("b_21_30", "21-30", 20.0001, 30.0),
    ("b_31_40", "31-40", 30.0001, 40.0),
    ("b_41_50", "41-50", 40.0001, 50.0),
    ("b_51_60", "51-60", 50.0001, 60.0),
    ("b_61_70", "61-70", 60.0001, 70.0),
    ("b_71_80", "71-80", 70.0001, 80.0),
    ("b_81_90", "81-90", 80.0001, 90.0),
    ("b_91_100", "91-100", 90.0001, 100.0),
]


class QuizAnalyticsView(APIView):
    """
    Aggregated quiz performance metrics for the owning teacher.
    Uses Django ORM aggregations (Avg, Max, Min, Count with filter=) so the
    database computes statistics directly rather than iterating in Python.
    """

    permission_classes = [IsTeacher, IsQuizOwner]

    def get(self, request, pk):
        quiz = get_object_or_404(Quiz, pk=pk)
        self.check_object_permissions(request, quiz)

        lazy_expire_attempts_for_quiz(quiz)

        pct_expr = ExpressionWrapper(
            Cast(F("score"), FloatField())
            * 100.0
            / NullIf(Cast(F("total_marks"), FloatField()), 0.0),
            output_field=FloatField(),
        )

        completed_qs = (
            Attempt.objects.filter(quiz=quiz)
            .exclude(status=Attempt.STATUS_IN_PROGRESS)
            .annotate(pct=pct_expr)
        )

        agg_kwargs = {
            "total_attempts": Count("id"),
            "average_percentage": Avg("pct"),
            "highest": Max("pct"),
            "lowest": Min("pct"),
            "passed_count": Count("id", filter=Q(pct__gte=quiz.pass_percentage)),
        }
        for key, _label, lo, hi in BUCKETS:
            agg_kwargs[key] = Count(
                "id",
                filter=(
                    Q(pct__gte=0, pct__lte=hi)
                    if lo == 0
                    else Q(pct__gt=hi - 10, pct__lte=hi)
                ),
            )

        summary = completed_qs.aggregate(**agg_kwargs)
        total_attempts = summary["total_attempts"] or 0

        score_distribution = [
            {"range": label, "count": summary[key] or 0}
            for key, label, _lo, _hi in BUCKETS
        ]

        # Per-question difficulty via conditional Count on Answer rows
        questions_qs = Question.objects.filter(quiz=quiz).annotate(
            correct_count=Count(
                "answers",
                filter=Q(answers__is_correct=True)
                & ~Q(answers__attempt__status=Attempt.STATUS_IN_PROGRESS),
            )
        )
        question_difficulty = [
            {
                "question_id": q.id,
                "text": q.text,
                "percent_correct": (
                    round((q.correct_count / total_attempts) * 100)
                    if total_attempts > 0
                    else 0
                ),
            }
            for q in questions_qs
        ]

        results = []
        for attempt in completed_qs.select_related("student").order_by("-submitted_at"):
            pct_val = round(attempt.pct or 0)
            time_taken = 1
            if attempt.submitted_at and attempt.started_at:
                time_taken = max(
                    1,
                    round((attempt.submitted_at - attempt.started_at).total_seconds()),
                )
            results.append(
                {
                    "attempt_id": attempt.id,
                    "student": attempt.student.name,
                    "score": attempt.score or 0,
                    "total": attempt.total_marks or 0,
                    "percentage": pct_val,
                    "passed": (attempt.pct or 0) >= quiz.pass_percentage,
                    "time_taken_seconds": time_taken,
                    "submitted_at": (
                        attempt.submitted_at.isoformat()
                        if attempt.submitted_at
                        else None
                    ),
                }
            )

        pass_rate = (
            round((summary["passed_count"] / total_attempts) * 100)
            if total_attempts > 0
            else 0
        )

        return Response(
            {
                "quiz_id": quiz.id,
                "quiz_title": quiz.title,
                "subject": quiz.subject,
                "pass_percentage": quiz.pass_percentage,
                "total_attempts": total_attempts,
                "average_percentage": round(summary["average_percentage"] or 0),
                "highest": round(summary["highest"] or 0),
                "lowest": round(summary["lowest"] or 0),
                "pass_rate": pass_rate,
                "score_distribution": score_distribution,
                "question_difficulty": question_difficulty,
                "results": results,
            }
        )
