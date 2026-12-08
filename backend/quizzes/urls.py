from django.urls import path

from .views import (
    StudentQuizDetailView,
    StudentQuizListView,
    TeacherQuizDetailView,
    TeacherQuizListCreateView,
    TeacherQuizTogglePublishView,
)

urlpatterns = [
    # Teacher quiz CRUD
    path(
        "teacher/quizzes/",
        TeacherQuizListCreateView.as_view(),
        name="teacher-quiz-list",
    ),
    path(
        "teacher/quizzes/<int:pk>/",
        TeacherQuizDetailView.as_view(),
        name="teacher-quiz-detail",
    ),
    path(
        "teacher/quizzes/<int:pk>/publish/",
        TeacherQuizTogglePublishView.as_view(),
        name="teacher-quiz-publish",
    ),
    # Student quiz catalog & instructions
    path("quizzes/", StudentQuizListView.as_view(), name="student-quiz-list"),
    path(
        "quizzes/<int:pk>/", StudentQuizDetailView.as_view(), name="student-quiz-detail"
    ),
]
