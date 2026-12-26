from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DeviceToken, Notification
from ..serializers import DeviceTokenSerializer, NotificationSerializer
from ..services.fcm_service import send_push_to_user


class NotificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(user=request.user)
        return Response(NotificationSerializer(notifications, many=True).data)


class NotificationMarkAllReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        notifications = Notification.objects.filter(user=request.user)
        return Response(NotificationSerializer(notifications, many=True).data)


class RegisterDeviceTokenView(APIView):
    """Store an FCM device token for Firebase Cloud Messaging push notifications."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        token = (request.data.get("token") or "").strip()
        platform = (request.data.get("platform") or "web").strip().lower()
        if not token:
            return Response({"detail": "FCM token is required."}, status=400)
        if platform not in ("web", "android", "ios"):
            platform = "web"

        device_token, _ = DeviceToken.objects.update_or_create(
            token=token,
            defaults={"user": request.user, "platform": platform},
        )
        return Response(
            DeviceTokenSerializer(device_token).data,
            status=status.HTTP_201_CREATED,
        )


class SendTestNotificationView(APIView):
    """Create a notification and attempt an FCM push to the signed-in user."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        title = (request.data.get("title") or "Smart Cart Test Notification").strip()
        body = (request.data.get("body") or "Firebase Cloud Messaging is connected!").strip()
        notification = Notification.objects.create(
            user=request.user,
            icon="bag",
            title=title,
            body=body,
        )
        push_result = send_push_to_user(request.user, title=title, body=body)
        return Response(
            {
                "notification": NotificationSerializer(notification).data,
                "push": push_result,
            },
            status=status.HTTP_201_CREATED,
        )
