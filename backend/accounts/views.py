from django.core import signing
from .models import User
from .services import send_verification
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import LoginSerializer, RegisterSerializer, UserSerializer


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        delivery = send_verification(user)
        return Response(
            {
                "detail": (
                    "Your account was created, but we could not send the verification email. Please try resending."
                    if delivery == "failed"
                    else "Check your email for a verification link."
                ),
                "email_delivery": delivery,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        if not user.email_verified:
            return Response(
                {
                    "detail": "Please verify your email before logging in.",
                    "code": "email_not_verified",
                },
                status=403,
            )
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserSerializer(user, context={"request": request}).data,
            }
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({"detail": "Successfully logged out."})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        # Only a display name may be changed through this endpoint.
        name = request.data.get("name", "").strip()
        if not name or len(name) > 150:
            return Response(
                {"name": ["Enter a name of at most 150 characters."]}, status=400
            )
        request.user.name = name
        request.user.save(update_fields=["name"])
        return Response(UserSerializer(request.user, context={"request": request}).data)


class VerifyEmailView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        token = request.data.get("token")
        if not isinstance(token, str) or not token:
            return Response(
                {"detail": "Verification link is missing or invalid."}, status=400
            )
        try:
            payload = signing.loads(
                token, salt="email-verify", max_age=86400
            )
            user = User.objects.get(pk=payload["uid"])
        except (
            signing.BadSignature,
            User.DoesNotExist,
            KeyError,
            TypeError,
            ValueError,
            AttributeError,
        ):
            return Response(
                {"detail": "Verification link is invalid or expired."}, status=400
            )
        user.email_verified = True
        user.save(update_fields=["email_verified"])
        return Response({"detail": "Email verified. You can now log in."})


class ResendVerificationView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        user = User.objects.filter(
            email__iexact=str(request.data.get("email", "")).strip()
        ).first()
        if user and not user.email_verified:
            send_verification(user)
        return Response(
            {"detail": "If this account needs verification, we have requested an email. Check your inbox and spam folder. If it does not arrive, contact the site administrator."}
        )
