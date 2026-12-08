from django.urls import path
from .views import ImageView, CsvImportView

urlpatterns = [
    path("auth/avatar/", ImageView.as_view(), {"kind": "avatar"}),
    path("teacher/quizzes/<int:pk>/cover/", ImageView.as_view(), {"kind": "cover"}),
    path("teacher/questions/<int:pk>/image/", ImageView.as_view(), {"kind": "image"}),
    path("teacher/quizzes/<int:pk>/import-questions/", CsvImportView.as_view()),
]
