"""Payment Gateway API integration (Stripe PaymentIntents)."""

import logging

from django.conf import settings

logger = logging.getLogger(__name__)


def is_stripe_configured() -> bool:
    return bool(settings.STRIPE_SECRET_KEY)


def _get_stripe():
    import stripe

    stripe.api_key = settings.STRIPE_SECRET_KEY
    return stripe


def get_public_payment_config() -> dict:
    return {
        "provider": "stripe",
        "configured": is_stripe_configured(),
        "publishable_key": settings.STRIPE_PUBLISHABLE_KEY,
        "currency": settings.STORE_CURRENCY,
        "methods": [
            {"id": "cod", "label": "Cash on delivery", "available": True},
            {
                "id": "card",
                "label": "Card (Payment Gateway)",
                "available": is_stripe_configured(),
            },
        ],
    }


def create_payment_intent(amount_pkr: int, user, metadata: dict | None = None) -> dict:
    """
    Create a Stripe PaymentIntent for an authoritative server-computed amount.
    Stripe expects smallest currency unit (paisa for PKR => amount_pkr * 100).
    """
    if not is_stripe_configured():
        raise RuntimeError(
            "Stripe Payment Gateway is not configured. Set STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY in backend/.env."
        )

    if amount_pkr <= 0:
        raise ValueError("Payment amount must be greater than zero.")

    stripe = _get_stripe()
    intent = stripe.PaymentIntent.create(
        amount=int(amount_pkr) * 100,
        currency=settings.STORE_CURRENCY,
        automatic_payment_methods={"enabled": True},
        metadata={
            "user_id": str(user.id),
            "username": user.username,
            **(metadata or {}),
        },
    )
    return {
        "payment_intent_id": intent.id,
        "client_secret": intent.client_secret,
        "amount": amount_pkr,
        "currency": intent.currency,
        "status": intent.status,
    }


def retrieve_payment_intent(payment_intent_id: str) -> dict:
    if not is_stripe_configured():
        raise RuntimeError("Stripe Payment Gateway is not configured.")

    stripe = _get_stripe()
    intent = stripe.PaymentIntent.retrieve(payment_intent_id)
    return {
        "payment_intent_id": intent.id,
        "status": intent.status,
        "amount": int(intent.amount) // 100,
        "currency": intent.currency,
    }


def verify_webhook_event(payload: bytes, sig_header: str):
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise RuntimeError("STRIPE_WEBHOOK_SECRET is not configured.")

    stripe = _get_stripe()
    return stripe.Webhook.construct_event(
        payload=payload,
        sig_header=sig_header,
        secret=settings.STRIPE_WEBHOOK_SECRET,
    )
