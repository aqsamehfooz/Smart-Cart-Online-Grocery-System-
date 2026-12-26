"""Firebase Cloud Messaging (FCM) push notification service."""

import json
import logging
from pathlib import Path

from django.conf import settings

logger = logging.getLogger(__name__)

_firebase_app = None


def is_fcm_configured() -> bool:
    return bool(settings.FIREBASE_CREDENTIALS_PATH or settings.FIREBASE_CREDENTIALS_JSON)


def _get_firebase_app():
    global _firebase_app
    if _firebase_app is not None:
        return _firebase_app

    if not is_fcm_configured():
        return None

    try:
        import firebase_admin
        from firebase_admin import credentials

        if firebase_admin._apps:
            _firebase_app = firebase_admin.get_app()
            return _firebase_app

        if settings.FIREBASE_CREDENTIALS_JSON:
            cred_dict = json.loads(settings.FIREBASE_CREDENTIALS_JSON)
            cred = credentials.Certificate(cred_dict)
        else:
            cred_path = Path(settings.FIREBASE_CREDENTIALS_PATH)
            if not cred_path.exists():
                logger.warning("Firebase credentials file not found at %s", cred_path)
                return None
            cred = credentials.Certificate(str(cred_path))

        _firebase_app = firebase_admin.initialize_app(cred)
        return _firebase_app
    except Exception as exc:
        logger.exception("Failed to initialize Firebase Admin SDK: %s", exc)
        return None


def send_push_to_user(user, title: str, body: str = "", data: dict | None = None) -> dict:
    """
    Send an FCM push notification to all registered DeviceTokens for a user.
    Never raises so order/cart workflows remain resilient if FCM is not yet configured.
    """
    tokens = list(user.device_tokens.values_list("token", flat=True))
    if not tokens:
        return {"sent": 0, "failed": 0, "skipped": True, "reason": "no_device_tokens"}

    app = _get_firebase_app()
    if app is None:
        return {"sent": 0, "failed": 0, "skipped": True, "reason": "fcm_not_configured"}

    try:
        from firebase_admin import messaging

        str_data = {str(k): str(v) for k, v in (data or {}).items()}
        message = messaging.MulticastMessage(
            notification=messaging.Notification(title=title, body=body or ""),
            data=str_data,
            tokens=tokens,
        )
        response = messaging.send_each_for_multicast(message)
        return {
            "sent": response.success_count,
            "failed": response.failure_count,
            "skipped": False,
        }
    except Exception as exc:
        logger.exception("Failed to send FCM push notification: %s", exc)
        return {"sent": 0, "failed": len(tokens), "skipped": True, "reason": str(exc)}
