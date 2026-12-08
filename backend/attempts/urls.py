from django.urls import path

from .views import (
    AttemptDetailView,
    AttemptResultView,
    MyAttemptsListView,
    MyStatsView,
    SaveAnswerView,
    StartAttemptView,
    SubmitAttemptView,
)

urlpatterns = [
    path(
        "quizzes/<int:quiz_id>/start/", StartAttemptView.as_view(), name="attempt-start"
    ),
    path("attempts/<int:pk>/", AttemptDetailView.as_view(), name="attempt-detail"),
    path(
        "attempts/<int:pk>/answers/",
        SaveAnswerView.as_view(),
        name="attempt-save-answer",
    ),
    path(
        "attempts/<int:pk>/submit/", SubmitAttemptView.as_view(), name="attempt-submit"
    ),
    path(
        "attempts/<int:pk>/result/", AttemptResultView.as_view(), name="attempt-result"
    ),
    path("my/attempts/", MyAttemptsListView.as_view(), name="my-attempts"),
    path("my/stats/", MyStatsView.as_view(), name="my-stats"),
]
