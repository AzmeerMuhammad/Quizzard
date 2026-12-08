from django.urls import path
from .views import NotificationsView, UnreadCountView, ReadView

urlpatterns = [
    path("notifications/", NotificationsView.as_view()),
    path("notifications/unread-count/", UnreadCountView.as_view()),
    path("notifications/<int:pk>/read/", ReadView.as_view()),
    path("notifications/read-all/", ReadView.as_view()),
]
