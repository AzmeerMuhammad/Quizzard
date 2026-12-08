from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Notification


class NotificationsView(APIView):
    # Near real-time via short polling; SSE/WebSockets are a future improvement.
    def get(self, request):
        qs = Notification.objects.filter(user=request.user)
        recent = list(qs.values_list("pk", flat=True)[:200])
        qs = qs.filter(pk__in=recent)
        if request.query_params.get("unread") == "true":
            qs = qs.filter(is_read=False)
        return Response(list(qs.values()[:50]))


class UnreadCountView(APIView):
    def get(self, request):
        recent = Notification.objects.filter(user=request.user).values_list(
            "pk", flat=True
        )[:200]
        return Response(
            {"count": Notification.objects.filter(pk__in=recent, is_read=False).count()}
        )


class ReadView(APIView):
    def post(self, request, pk=None):
        qs = Notification.objects.filter(user=request.user)
        if pk is not None:
            item = get_object_or_404(qs, pk=pk)
            item.is_read = True
            item.save(update_fields=["is_read"])
        else:
            qs.update(is_read=True)
        return Response({"detail": "Marked as read."})
