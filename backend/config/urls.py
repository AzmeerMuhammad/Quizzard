from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(_request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("quizzes.urls")),
    path("api/", include("attempts.urls")),
    path("api/", include("analytics.urls")),
]


from django.conf import settings
from django.conf.urls.static import static

urlpatterns += [
    path("api/", include("notifications.urls")),
    path("api/", include("core.urls")),
    path("api/", include("ai_features.urls")),
]
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
