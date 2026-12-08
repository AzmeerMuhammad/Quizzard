from rest_framework import serializers

from quizzes.models import Option, Question

from .models import Answer, Attempt


class StudentOptionSerializer(serializers.ModelSerializer):
    """Option serializer for active attempts — strictly omits `is_correct`."""

    class Meta:
        model = Option
        fields = ("id", "text")


class StudentQuestionSerializer(serializers.ModelSerializer):
    options = StudentOptionSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = ("id", "order", "text", "marks", "options", "image")


class SavedAnswerSerializer(serializers.ModelSerializer):
    question_id = serializers.IntegerField(read_only=True)
    selected_option_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = Answer
        fields = ("question_id", "selected_option_id")


class SaveAnswerInputSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    selected_option_id = serializers.IntegerField()


class ReviewOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Option
        fields = ("id", "text", "is_correct")


def serialize_attempt_session(attempt, quiz, server_time, request=None):
    """Build payload for starting or resuming an in-progress attempt."""
    questions = quiz.questions.prefetch_related("options").all()
    saved_answers = attempt.answers.filter(selected_option__isnull=False)
    return {
        "id": attempt.id,
        "quiz": quiz.id,
        "quiz_title": quiz.title,
        "duration_minutes": quiz.duration_minutes,
        "started_at": attempt.started_at.isoformat(),
        "deadline": attempt.deadline.isoformat(),
        "server_time": server_time.isoformat(),
        "status": attempt.status,
        "questions": StudentQuestionSerializer(
            questions, many=True, context={"request": request}
        ).data,
        "saved_answers": SavedAnswerSerializer(saved_answers, many=True).data,
    }


def serialize_attempt_summary(attempt):
    quiz = attempt.quiz
    total = attempt.total_marks or 0
    score = attempt.score or 0
    percentage = round((score / total) * 100) if total > 0 else 0
    time_taken = 1
    if attempt.submitted_at and attempt.started_at:
        time_taken = max(
            1, round((attempt.submitted_at - attempt.started_at).total_seconds())
        )
    return {
        "id": attempt.id,
        "quiz": quiz.id,
        "quiz_title": quiz.title,
        "subject": quiz.subject,
        "score": score,
        "total_marks": total,
        "percentage": percentage,
        "passed": score * 100 >= quiz.pass_percentage * total if total else False,
        "pass_percentage": quiz.pass_percentage,
        "status": attempt.status,
        "started_at": attempt.started_at.isoformat(),
        "submitted_at": (
            attempt.submitted_at.isoformat() if attempt.submitted_at else None
        ),
        "time_taken_seconds": time_taken,
        "submitted_late": bool(attempt.submitted_late),
    }


def serialize_attempt_result(attempt):
    summary = serialize_attempt_summary(attempt)
    quiz = attempt.quiz
    questions = quiz.questions.prefetch_related("options").all()
    answers_by_q = {a.question_id: a for a in attempt.answers.all()}

    review_questions = []
    for q in questions:
        ans = answers_by_q.get(q.id)
        options_list = list(q.options.all())
        correct_opt = next((o for o in options_list if o.is_correct), None)
        review_questions.append(
            {
                "id": q.id,
                "order": q.order,
                "text": q.text,
                "marks": q.marks,
                "selected_option_id": ans.selected_option_id if ans else None,
                "correct_option_id": correct_opt.id if correct_opt else None,
                "is_correct": bool(ans and ans.is_correct),
                "options": ReviewOptionSerializer(options_list, many=True).data,
            }
        )

    return {**summary, "questions": review_questions}
