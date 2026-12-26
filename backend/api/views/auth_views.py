from django.contrib.auth import authenticate
from rest_framework import permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import Notification, UserProfile
from ..serializers import LoginSerializer, RegisterSerializer, UserProfileSerializer
from ..services.cloudinary_service import delete_image, upload_image


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        Notification.objects.create(
            user=user,
            icon="bag",
            title="Welcome to Smart Cart",
            body="Your account is ready. Happy shopping!",
        )
        profile = user.profile
        return Response(
            {
                "token": token.key,
                "user": UserProfileSerializer(profile).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = authenticate(
            request=request,
            username=serializer.validated_data["username"].strip(),
            password=serializer.validated_data["password"],
        )
        if not user:
            return Response(
                {"detail": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        token, _ = Token.objects.get_or_create(user=user)
        profile, _ = UserProfile.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserProfileSerializer(profile).data,
            }
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({"detail": "Signed out successfully."})


class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        return Response(UserProfileSerializer(profile).data)

    def patch(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AvatarUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file_obj = request.FILES.get("image")
        if not file_obj:
            return Response({"detail": "Please attach an image file under key 'image'."}, status=400)

        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        try:
            uploaded = upload_image(file_obj, folder="smart_cart/avatars")
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=400)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=503)

        old_public_id = profile.avatar_public_id
        profile.avatar_url = uploaded["secure_url"]
        profile.avatar_public_id = uploaded["public_id"]
        profile.save(update_fields=["avatar_url", "avatar_public_id", "updated_at"])
        if old_public_id and old_public_id != profile.avatar_public_id:
            delete_image(old_public_id)

        return Response(UserProfileSerializer(profile).data)
