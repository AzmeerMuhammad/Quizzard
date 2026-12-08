import csv
import io
from uuid import uuid4
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from quizzes.models import Quiz, Question, Option
from core.permissions import IsTeacher
from .validators import validate_image, TooLarge


class ImageView(APIView):
    def target(self, request, kind, pk):
        if kind == "avatar":
            return request.user, "avatar"
        if request.user.role != "teacher":
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied()
        if kind == "cover":
            return get_object_or_404(Quiz, pk=pk, teacher=request.user), "cover_image"
        question = get_object_or_404(Question, pk=pk, quiz__teacher=request.user)
        if question.quiz.attempts.exists():
            raise ValidationError({"detail": "Questions are locked after attempts."})
        return question, "image"

    @transaction.atomic
    def post(self, request, kind, pk=None):
        obj, attr = self.target(request, kind, pk)
        file = request.FILES.get("file") or request.FILES.get(attr)
        if not file:
            raise ValidationError({"file": "Choose an image."})
        ext = validate_image(file)
        field = getattr(obj, attr)
        old_name, storage = field.name, field.storage
        field.save(str(uuid4()) + ext, file)
        if old_name:
            transaction.on_commit(lambda: storage.delete(old_name))
        return Response({attr: request.build_absolute_uri(field.url)})

    @transaction.atomic
    def delete(self, request, kind, pk=None):
        obj, attr = self.target(request, kind, pk)
        field = getattr(obj, attr)
        old_name, storage = field.name, field.storage
        setattr(obj, attr, None)
        obj.save(update_fields=[attr])
        if old_name:
            transaction.on_commit(lambda: storage.delete(old_name))
        return Response({attr: None})


class CsvImportView(APIView):
    permission_classes = [IsTeacher]

    @transaction.atomic
    def post(self, request, pk):
        quiz = get_object_or_404(Quiz, pk=pk, teacher=request.user)
        if quiz.attempts.exists():
            raise ValidationError({"detail": "Questions are locked after attempts."})
        file = request.FILES.get("file")
        if not file or not file.name.lower().endswith(".csv"):
            raise ValidationError({"file": "Choose a CSV file."})
        if file.size > 1024 * 1024:
            raise TooLarge()
        try:
            reader = csv.DictReader(
                io.StringIO(file.read().decode("utf-8-sig"), newline="")
            )
            columns = [
                "question",
                "option_a",
                "option_b",
                "option_c",
                "option_d",
                "correct",
                "marks",
            ]
            if not reader.fieldnames or not set(columns).issubset(reader.fieldnames):
                raise ValueError("Required columns: " + ", ".join(columns))
            rows = list(reader)
            if not rows or len(rows) > 200:
                raise ValueError("Provide between 1 and 200 rows.")
        except (UnicodeError, csv.Error, ValueError) as exc:
            raise ValidationError({"file": str(exc)})
        errors, validated = [], []
        for number, row in enumerate(rows, 2):
            try:
                text = (row["question"] or "").strip()
                options = [(row["option_" + letter] or "").strip() for letter in "abcd"]
                correct = str(row["correct"]).strip().lower()
                index = "abcd".index(correct)
                marks = int(row["marks"])
                if (
                    not text
                    or sum(bool(o) for o in options) < 2
                    or not options[index]
                    or marks < 1
                ):
                    raise ValueError()
                validated.append((text, options, index, marks))
            except (ValueError, TypeError, KeyError):
                errors.append(
                    {
                        "row": number,
                        "error": "Provide a question, two options, correct letter a–d and positive integer marks.",
                    }
                )
        if errors:
            return Response({"errors": errors}, status=400)
        offset = quiz.questions.count()
        for i, (text, options, correct, marks) in enumerate(validated, offset + 1):
            question = Question.objects.create(
                quiz=quiz, text=text, marks=marks, order=i
            )
            Option.objects.bulk_create(
                [
                    Option(question=question, text=o, is_correct=j == correct)
                    for j, o in enumerate(options)
                    if o
                ]
            )
        return Response({"created_count": len(validated)}, status=201)
