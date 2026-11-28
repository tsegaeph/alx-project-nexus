from django.contrib.auth import authenticate, get_user_model
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import (
    UserSignupSerializer,
    UserLoginSerializer,
    UserSerializer,
)

User = get_user_model()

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

        try:
            user_obj = User.objects.get(email=email)
            username = user_obj.username
        except User.DoesNotExist:
            return Response({"detail": "Invalid credentials"}, status=401)

        user = authenticate(request, username=username, password=password)
        if not user:
            return Response({"detail": "Invalid credentials"}, status=401)

        refresh = RefreshToken.for_user(user)

        return Response({
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "full_name": user.full_name,
                "is_seller": user.is_seller,
                "is_customer": user.is_customer,
            }
        })


# -----------------------------
# CURRENT USER (PROFILE)
# -----------------------------
class UserMeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user
