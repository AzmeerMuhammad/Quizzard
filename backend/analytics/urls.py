from django.urls import path

from .views import QuizAnalyticsView

urlpatterns = [
    path(
        'teacher/quizzes/<int:pk>/analytics/',
        QuizAnalyticsView.as_view(),
        name='teacher-quiz-analytics',
    ),
]

