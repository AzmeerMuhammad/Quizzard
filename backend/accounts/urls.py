from django.urls import path

from .views import (
    VerifyEmailView,
    ResendVerificationView,
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
)

urlpatterns = [
    path("verify-email/", VerifyEmailView.as_view()),
    path("resend-verification/", ResendVerificationView.as_view()),
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", MeView.as_view(), name="auth-me"),
]
