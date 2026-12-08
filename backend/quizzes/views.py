from django.db import transaction
from django.utils.decorators import method_decorator
from django.db.models import Count, Q, Sum, Subquery, OuterRef
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from attempts.models import Attempt
from attempts.services import lazy_expire_attempts_for_student
from core.permissions import IsQuizOwner, IsStudent, IsTeacher

from .models import Quiz
from .serializers import (
    StudentQuizDetailSerializer,
    StudentQuizListSerializer,
    TeacherQuizDetailSerializer,
    TeacherQuizListSerializer,
    validate_quiz_publishable,
)


@method_decorator(transaction.atomic, name="dispatch")
class TeacherQuizListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsTeacher]

    def get_queryset(self):
        return (
            Quiz.objects.filter(teacher=self.request.user)
            .annotate(
                question_count=Count("questions", distinct=True),
                total_marks=Coalesce(
                    Subquery(
                        Quiz.objects.filter(pk=OuterRef("pk"))
                        .annotate(total=Sum("questions__marks"))
                        .values("total")[:1]
                    ),
                    0,
                ),
                attempt_count=Count("attempts", distinct=True),
            )
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return TeacherQuizDetailSerializer
        return TeacherQuizListSerializer


@method_decorator(transaction.atomic, name="dispatch")
class TeacherQuizDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsTeacher, IsQuizOwner]
    serializer_class = TeacherQuizDetailSerializer

    def get_queryset(self):
        return Quiz.objects.prefetch_related("questions__options")


@method_decorator(transaction.atomic, name="dispatch")
class TeacherQuizTogglePublishView(APIView):
    permission_classes = [IsTeacher, IsQuizOwner]

    def post(self, request, pk):
        quiz = get_object_or_404(
            Quiz.objects.prefetch_related("questions__options"), pk=pk
        )
        self.check_object_permissions(request, quiz)

        if quiz.attempts.exists():
            return Response(
                {"detail": "Publication is locked after an attempt."}, status=400
            )
        next_state = not quiz.is_published
        if next_state:
            questions_payload = [
                {
                    "text": q.text,
                    "marks": q.marks,
                    "options": [
                        {"text": o.text, "is_correct": o.is_correct}
                        for o in q.options.all()
                    ],
                }
                for q in quiz.questions.all()
            ]
            validate_quiz_publishable(questions_payload)

        quiz.is_published = next_state
        quiz.save(update_fields=["is_published", "updated_at"])
        return Response(
            TeacherQuizDetailSerializer(quiz, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class StudentQuizListView(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = StudentQuizListSerializer

    def get_queryset(self):
        qs = (
            Quiz.objects.filter(is_published=True)
            .select_related("teacher")
            .annotate(
                question_count=Count("questions", distinct=True),
                total_marks=Coalesce(Sum("questions__marks"), 0),
            )
            .order_by("-created_at")
        )
        search = self.request.query_params.get("search", "").strip()
        subject = self.request.query_params.get("subject", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(subject__icontains=search)
                | Q(description__icontains=search)
            )
        if subject and subject != "All":
            qs = qs.filter(subject__iexact=subject)
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        lazy_expire_attempts_for_student(self.request.user)
        attempts = Attempt.objects.filter(student=self.request.user)
        context["attempts_by_quiz"] = {a.quiz_id: a for a in attempts}
        context["now"] = timezone.now()
        return context


class StudentQuizDetailView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, pk):
        quiz = get_object_or_404(
            Quiz.objects.select_related("teacher").prefetch_related("questions"),
            pk=pk,
            is_published=True,
        )
        lazy_expire_attempts_for_student(request.user)
        attempt = Attempt.objects.filter(student=request.user, quiz=quiz).first()
        context = {
            "request": request,
            "attempts_by_quiz": {quiz.id: attempt} if attempt else {},
            "now": timezone.now(),
        }
        return Response(StudentQuizDetailSerializer(quiz, context=context).data)
