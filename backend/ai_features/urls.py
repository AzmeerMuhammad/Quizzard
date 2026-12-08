from django.urls import path
from .views import FeaturesView, GenerateView, RecommendationsView

urlpatterns = [
    path("features/", FeaturesView.as_view()),
    path("teacher/ai/generate-questions/", GenerateView.as_view()),
    path("my/recommendations/", RecommendationsView.as_view()),
]
