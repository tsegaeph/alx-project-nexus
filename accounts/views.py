import re

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import UserLoginSerializer, UserSerializer, UserSignupSerializer

User = get_user_model()


def auth_response(user, *, status_code=status.HTTP_200_OK, **extra):
    """JWT pair + public user payload, shared by password and Google sign-in."""
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": UserSerializer(user).data,
            **extra,
        },
        status=status_code,
    )


# -----------------------------
# SIGNUP
# -----------------------------
class SignupView(generics.CreateAPIView):
    serializer_class = UserSignupSerializer
    permission_classes = []
    authentication_classes = []


# -----------------------------
# LOGIN
# -----------------------------
class LoginView(generics.GenericAPIView):
    serializer_class = UserLoginSerializer
    permission_classes = []
    authentication_classes = []

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]
        password = serializer.validated_data["password"]

        user_obj = User.objects.filter(email__iexact=email).order_by("id").first()
        user = authenticate(request, username=user_obj.username, password=password) if user_obj else None
        if not user:
            return Response({"detail": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)
        return auth_response(user)


# -----------------------------
# GOOGLE SIGN-IN
# -----------------------------
class GoogleLoginSerializer(serializers.Serializer):
    credential = serializers.CharField(help_text="ID token from Google Identity Services")
    role = serializers.ChoiceField(choices=["customer", "seller"], default="customer",
                                   help_text="Only used when a new account is created")


def _unique_username(email, name):
    base = re.sub(r"[^\w.@+-]", "", (email.split("@")[0] or name or "user"))[:30] or "user"
    candidate, n = base, 1
    while User.objects.filter(username__iexact=candidate).exists():
        n += 1
        candidate = f"{base}{n}"
    return candidate


def verify_google_token(credential):
    """Verify signature, audience, expiry and issuer with Google's public keys."""
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token

    return id_token.verify_oauth2_token(
        credential, google_requests.Request(), settings.GOOGLE_CLIENT_ID, clock_skew_in_seconds=10
    )


class GoogleLoginView(generics.GenericAPIView):
    """
    POST /api/auth/google/ {credential, role?}

    Signs in with a Google ID token. Existing accounts are matched by verified
    email; otherwise a passwordless account is created with the given role.
    """

    serializer_class = GoogleLoginSerializer
    permission_classes = []
    authentication_classes = []

    def post(self, request, *args, **kwargs):
        if not settings.GOOGLE_CLIENT_ID:
            return Response({"detail": "Google sign-in is not configured."},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        from google.auth.exceptions import GoogleAuthError

        try:
            info = verify_google_token(serializer.validated_data["credential"])
        except ValueError:
            return Response({"detail": "Google sign-in failed. Please try again."},
                            status=status.HTTP_401_UNAUTHORIZED)
        except GoogleAuthError:
            # e.g. Google's public keys couldn't be fetched
            return Response({"detail": "Couldn't reach Google right now. Please try again."},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)

        if info.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
            return Response({"detail": "Invalid Google token."}, status=status.HTTP_401_UNAUTHORIZED)
        email = (info.get("email") or "").strip().lower()
        if not email or not info.get("email_verified"):
            return Response({"detail": "Your Google email address isn't verified."},
                            status=status.HTTP_401_UNAUTHORIZED)

        with transaction.atomic():
            user = User.objects.select_for_update().filter(email__iexact=email).order_by("id").first()
            created = user is None
            if created:
                is_seller = serializer.validated_data["role"] == "seller"
                user = User(
                    username=_unique_username(email, info.get("name")),
                    email=email,
                    full_name=info.get("name", "")[:255],
                    is_seller=is_seller,
                    is_customer=not is_seller,
                )
                user.set_unusable_password()
                user.save()

        if not user.is_active:
            return Response({"detail": "This account is disabled."}, status=status.HTTP_403_FORBIDDEN)

        return auth_response(user, status_code=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
                             created=created)


# -----------------------------
# CURRENT USER (PROFILE)
# -----------------------------
class UserMeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user
