from django.conf import settings
from django.db import connection
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from ..services.cloudinary_service import is_cloudinary_configured
from ..services.fcm_service import is_fcm_configured
from ..services.openai_service import is_openai_configured
from ..services.payment_service import is_stripe_configured


class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        db_ok = True
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
        except Exception:
            db_ok = False

        return Response(
            {
                "status": "ok" if db_ok else "degraded",
                "database": {
                    "engine": settings.DATABASES["default"]["ENGINE"],
                    "connected": db_ok,
                },
                "services": {
                    "openai": is_openai_configured(),
                    "fcm": is_fcm_configured(),
                    "cloudinary": is_cloudinary_configured(),
                    "payment_gateway": is_stripe_configured(),
                },
                "delivery": {
                    "free_threshold": settings.DELIVERY_FREE_THRESHOLD,
                    "standard_fee": settings.DELIVERY_STANDARD_FEE,
                },
            }
        )
