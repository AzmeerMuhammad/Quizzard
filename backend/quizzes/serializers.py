from django.db import transaction
from rest_framework import serializers

from .models import Option, Question, Quiz


class TeacherOptionSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)

    class Meta:
        model = Option
        fields = ("id", "text", "is_correct")

    def validate_text(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Option text cannot be empty.")
        return cleaned


class TeacherQuestionSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    options = TeacherOptionSerializer(many=True)

    class Meta:
        model = Question
        read_only_fields = ("image",)
        fields = ("id", "order", "text", "marks", "options", "image")

    def validate_text(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Question text cannot be empty.")
        return cleaned

    def validate_marks(self, value):
        if value < 1:
            raise serializers.ValidationError("Marks must be at least 1.")
        return value

    def validate_options(self, options):
        if len(options) < 2 or len(options) > 6:
            raise serializers.ValidationError(
                "Each question must have between 2 and 6 options."
            )
        correct_count = sum(1 for opt in options if opt.get("is_correct"))
        if correct_count != 1:
            raise serializers.ValidationError(
                "Each question must have exactly one correct option."
            )
        return options


def validate_quiz_publishable(questions_data):
    """Validate that a quiz has at least 1 valid question with 1 correct option."""
    if not questions_data:
        raise serializers.ValidationError(
            {
                "questions": [
                    "A quiz must contain at least 1 question before publishing."
                ]
            }
        )
    for idx, q in enumerate(questions_data, start=1):
        opts = q.get("options", [])
        if len(opts) < 2 or len(opts) > 6:
            raise serializers.ValidationError(
                {"questions": [f"Question {idx} must have between 2 and 6 options."]}
            )
        if sum(1 for o in opts if o.get("is_correct")) != 1:
            raise serializers.ValidationError(
                {"questions": [f"Question {idx} must have exactly one correct option."]}
            )


class TeacherQuizListSerializer(serializers.ModelSerializer):
    question_count = serializers.IntegerField(read_only=True)
    total_marks = serializers.IntegerField(read_only=True)
    attempt_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Quiz
        read_only_fields = ("cover_image",)
        fields = (
            "id",
            "title",
            "subject",
            "description",
            "cover_image",
            "duration_minutes",
            "pass_percentage",
            "opens_at",
            "closes_at",
            "is_published",
            "question_count",
            "total_marks",
            "attempt_count",
            "created_at",
            "updated_at",
        )


class TeacherQuizDetailSerializer(serializers.ModelSerializer):
    questions = TeacherQuestionSerializer(many=True)
    question_count = serializers.SerializerMethodField()
    total_marks = serializers.SerializerMethodField()
    attempt_count = serializers.SerializerMethodField()

    class Meta:
        model = Quiz
        read_only_fields = ("cover_image",)
        fields = (
            "id",
            "title",
            "subject",
            "description",
            "cover_image",
            "duration_minutes",
            "pass_percentage",
            "opens_at",
            "closes_at",
            "is_published",
            "questions",
            "question_count",
            "total_marks",
            "attempt_count",
            "created_at",
            "updated_at",
        )

    def get_question_count(self, obj):
        return obj.questions.count()

    def get_total_marks(self, obj):
        return sum(q.marks for q in obj.questions.all())

    def get_attempt_count(self, obj):
        return obj.attempts.count()

    def validate(self, attrs):
        if self.instance and self.instance.attempts.exists():
            for key, value in attrs.items():
                if key not in (
                    "title",
                    "description",
                    "questions",
                ) and value != getattr(self.instance, key):
                    raise serializers.ValidationError(
                        {
                            key: "Only title, description and cover may change after an attempt."
                        }
                    )
            # Existing question payloads are accepted only when identical.
            if "questions" in attrs:
                existing = TeacherQuestionSerializer(
                    self.instance.questions.all(), many=True
                ).data

                def comparable(rows):
                    return [
                        (
                            q["text"],
                            q["marks"],
                            [(o["text"], o["is_correct"]) for o in q["options"]],
                        )
                        for q in rows
                    ]

                if comparable(attrs["questions"]) != comparable(existing):
                    raise serializers.ValidationError(
                        {"questions": "Questions are locked after attempts."}
                    )
        opens_at = attrs.get("opens_at")
        closes_at = attrs.get("closes_at")
        if opens_at and closes_at and opens_at >= closes_at:
            raise serializers.ValidationError(
                {"closes_at": "Close time must be after open time."}
            )

        if attrs.get("duration_minutes", 1) < 1:
            raise serializers.ValidationError(
                {"duration_minutes": "Duration must be at least 1 minute."}
            )

        pass_pct = attrs.get("pass_percentage", 60)
        if pass_pct < 1 or pass_pct > 100:
            raise serializers.ValidationError(
                {"pass_percentage": "Pass percentage must be between 1 and 100."}
            )

        is_published = attrs.get("is_published", False)
        questions = attrs.get("questions", [])
        if is_published or questions is not None:
            if self.instance and self.instance.attempts.exists():
                # Preserve existing questions if attempts already exist; validate existing count when publishing.
                if is_published and not self.instance.questions.exists():
                    raise serializers.ValidationError(
                        {
                            "questions": [
                                "A quiz must have at least 1 question before publishing."
                            ]
                        }
                    )
            else:
                validate_quiz_publishable(questions)
        return attrs

    def _replace_questions(self, quiz, questions_data):
        # Preserve IDs and image files when editing; remove only deleted questions.
        kept = []
        for idx, raw in enumerate(questions_data, start=1):
            q_data = dict(raw)
            options_data = q_data.pop("options", [])
            question_id = q_data.pop("id", None)
            question = (
                quiz.questions.filter(pk=question_id).first() if question_id else None
            )
            if question is None:
                question = Question(quiz=quiz)
            for attr, value in q_data.items():
                setattr(question, attr, value)
            question.order = idx
            question.save()
            kept.append(question.pk)
            question.options.all().delete()
            Option.objects.bulk_create(
                [
                    Option(
                        question=question,
                        text=opt["text"],
                        is_correct=bool(opt.get("is_correct", False)),
                    )
                    for opt in options_data
                ]
            )
        quiz.questions.exclude(pk__in=kept).delete()

    @transaction.atomic
    def create(self, validated_data):
        questions_data = validated_data.pop("questions", [])
        teacher = self.context["request"].user
        quiz = Quiz.objects.create(teacher=teacher, **validated_data)
        self._replace_questions(quiz, questions_data)
        return quiz

    @transaction.atomic
    def update(self, instance, validated_data):
        questions_data = validated_data.pop("questions", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # If students have already started/submitted attempts for this quiz, keep
        # existing questions & options untouched so historical scores and per-question
        # analytics remain consistent and fair.
        if questions_data is not None and not instance.attempts.exists():
            self._replace_questions(instance, questions_data)

        return instance


class StudentQuizListSerializer(serializers.ModelSerializer):
    difficulty = serializers.SerializerMethodField()

    def get_difficulty(self, obj):
        from django.db.models import Avg, F, FloatField, ExpressionWrapper, Count

        stats = obj.attempts.exclude(status="in_progress").aggregate(
            n=Count("id"),
            average=Avg(
                ExpressionWrapper(
                    100.0 * F("score") / F("total_marks"), output_field=FloatField()
                )
            ),
        )
        if stats["n"] < 3:
            return "New"
        avg = stats["average"] or 0
        return "Easy" if avg >= 70 else "Medium" if avg >= 40 else "Hard"

    teacher_name = serializers.CharField(source="teacher.name", read_only=True)
    question_count = serializers.IntegerField(read_only=True)
    total_marks = serializers.IntegerField(read_only=True)
    my_status = serializers.SerializerMethodField()
    my_attempt_id = serializers.SerializerMethodField()

    class Meta:
        model = Quiz
        read_only_fields = ("cover_image",)
        fields = (
            "id",
            "title",
            "subject",
            "description",
            "cover_image",
            "duration_minutes",
            "pass_percentage",
            "opens_at",
            "closes_at",
            "teacher_name",
            "question_count",
            "total_marks",
            "difficulty",
            "my_status",
            "my_attempt_id",
        )

    def _get_attempt(self, obj):
        attempts_map = self.context.get("attempts_by_quiz", {})
        return attempts_map.get(obj.id)

    def get_my_status(self, obj):
        now = self.context["now"]
        attempt = self._get_attempt(obj)
        if attempt:
            if attempt.status == "in_progress" and now <= attempt.deadline:
                return "in_progress"
            return "completed"
        if obj.closes_at and now > obj.closes_at:
            return "expired"
        if obj.opens_at and now < obj.opens_at:
            return "upcoming"
        return "available"

    def get_my_attempt_id(self, obj):
        attempt = self._get_attempt(obj)
        return attempt.id if attempt else None


class StudentQuizDetailSerializer(StudentQuizListSerializer):
    """Instructions view only — deliberately excludes questions and options."""

    question_count = serializers.SerializerMethodField()
    total_marks = serializers.SerializerMethodField()

    def get_question_count(self, obj):
        return obj.questions.count()

    def get_total_marks(self, obj):
        return sum(q.marks for q in obj.questions.all())
