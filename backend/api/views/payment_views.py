import logging

from django.conf import settings
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CartItem, Order, PaymentTransaction
from ..services.payment_service import (
    create_payment_intent,
    get_public_payment_config,
    retrieve_payment_intent,
    verify_webhook_event,
)

logger = logging.getLogger(__name__)


class PaymentConfigView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response(get_public_payment_config())


class CreatePaymentIntentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        cart_items = list(
            CartItem.objects.select_related("product").filter(user=request.user, quantity__gt=0)
        )
        if not cart_items:
            return Response({"detail": "Your cart is empty."}, status=400)

        subtotal = sum(item.product.price * item.quantity for item in cart_items)
        delivery_fee = (
            0
            if subtotal >= settings.DELIVERY_FREE_THRESHOLD
            else settings.DELIVERY_STANDARD_FEE
        )
        total = subtotal + delivery_fee

        try:
            intent = create_payment_intent(
                amount_pkr=total,
                user=request.user,
                metadata={"subtotal": str(subtotal), "delivery_fee": str(delivery_fee)},
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=400)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=503)
        except Exception as exc:
            logger.exception("PaymentIntent creation failed: %s", exc)
            return Response({"detail": "Unable to initialize payment gateway."}, status=502)

        PaymentTransaction.objects.create(
            user=request.user,
            provider="stripe",
            provider_intent_id=intent["payment_intent_id"],
            amount=total,
            currency=intent["currency"],
            status=intent["status"],
        )

        return Response(intent, status=status.HTTP_201_CREATED)


class VerifyPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        intent_id = (request.data.get("payment_intent_id") or "").strip()
        if not intent_id:
            return Response({"detail": "payment_intent_id is required."}, status=400)

        txn = PaymentTransaction.objects.filter(
            provider_intent_id=intent_id,
            user=request.user,
        ).first()
        if not txn:
            return Response({"detail": "Payment transaction not found."}, status=404)

        try:
            verified = retrieve_payment_intent(intent_id)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=503)
        except Exception as exc:
            logger.exception("Payment verification failed: %s", exc)
            return Response({"detail": "Unable to verify payment status."}, status=502)

        txn.status = verified["status"]
        txn.save(update_fields=["status", "updated_at"])

        if txn.order_id and txn.status == "succeeded":
            Order.objects.filter(pk=txn.order_id).update(payment_status="paid")

        return Response(
            {
                "payment_intent_id": txn.provider_intent_id,
                "status": txn.status,
                "amount": txn.amount,
                "currency": txn.currency,
                "paid": txn.status == "succeeded",
            }
        )


@method_decorator(csrf_exempt, name="dispatch")
class PaymentWebhookView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")
        try:
            event = verify_webhook_event(request.body, sig_header)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=503)
        except Exception:
            return Response({"detail": "Invalid webhook signature."}, status=400)

        event_type = event.get("type", "")
        data_obj = (event.get("data") or {}).get("object") or {}
        intent_id = data_obj.get("id")

        if intent_id and event_type in ("payment_intent.succeeded", "payment_intent.payment_failed"):
            new_status = "succeeded" if event_type == "payment_intent.succeeded" else "failed"
            txn = PaymentTransaction.objects.filter(provider_intent_id=intent_id).first()
            if txn:
                txn.status = new_status
                txn.save(update_fields=["status", "updated_at"])
                if txn.order_id:
                    Order.objects.filter(pk=txn.order_id).update(
                        payment_status="paid" if new_status == "succeeded" else "failed"
                    )

        return Response({"received": True})
