import time

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CartItem, Notification, Order, OrderItem, PaymentTransaction
from ..serializers import CheckoutSerializer, OrderSerializer
from ..services.fcm_service import send_push_to_user
from ..services.payment_service import retrieve_payment_intent
from .cart_views import serialize_cart_state

ORDER_STAGES = [
    "Order placed",
    "Order confirmed",
    "Preparing order",
    "Out for delivery",
    "Delivered",
]


def _find_user_order(user, order_code_or_id):
    queryset = Order.objects.prefetch_related("items", "items__product").filter(user=user)
    if str(order_code_or_id).isdigit():
        order = queryset.filter(pk=int(order_code_or_id)).first()
        if order:
            return order
    return get_object_or_404(queryset, order_code=order_code_or_id)


class OrderListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = Order.objects.prefetch_related("items", "items__product").filter(user=request.user)
        return Response(OrderSerializer(orders, many=True).data)

    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        cart_items = list(
            CartItem.objects.select_related("product").filter(user=request.user, quantity__gt=0)
        )
        if not cart_items:
            return Response({"detail": "Your cart is empty."}, status=400)

        # Compute authoritative totals server-side from database prices
        subtotal = sum(item.product.price * item.quantity for item in cart_items)
        delivery_fee = (
            0
            if subtotal >= settings.DELIVERY_FREE_THRESHOLD
            else settings.DELIVERY_STANDARD_FEE
        )
        total = subtotal + delivery_fee

        payment_method = data["payment_method"]
        payment_intent_id = data.get("payment_intent_id", "").strip()
        payment_status = "pending"
        txn = None

        if payment_method == "card":
            if not payment_intent_id:
                return Response(
                    {"detail": "payment_intent_id is required for card payments."},
                    status=400,
                )
            txn = PaymentTransaction.objects.filter(
                provider_intent_id=payment_intent_id,
                user=request.user,
            ).first()
            if not txn:
                return Response({"detail": "Payment transaction not found."}, status=404)
            if txn.amount != total:
                return Response(
                    {"detail": "Payment amount does not match your current cart total."},
                    status=400,
                )
            if txn.status != "succeeded":
                try:
                    verified = retrieve_payment_intent(payment_intent_id)
                    txn.status = verified["status"]
                    txn.save(update_fields=["status", "updated_at"])
                except RuntimeError as exc:
                    return Response({"detail": str(exc)}, status=503)

            if txn.status == "succeeded":
                payment_status = "paid"
            else:
                return Response(
                    {"detail": f"Payment is not completed yet (status: {txn.status})."},
                    status=400,
                )

        order_code = f"SC{str(int(time.time() * 1000))[-7:]}"
        with transaction.atomic():
            order = Order.objects.create(
                order_code=order_code,
                user=request.user,
                customer_name=data["name"].strip(),
                phone=data["phone"].strip(),
                address=data["address"].strip(),
                delivery_slot=data.get("slot") or "Earliest available",
                payment_method=payment_method,
                payment_status=payment_status,
                status="Order confirmed",
                subtotal=subtotal,
                delivery_fee=delivery_fee,
                total=total,
            )
            for item in cart_items:
                OrderItem.objects.create(
                    order=order,
                    product=item.product,
                    product_name=item.product.name,
                    unit_price=item.product.price,
                    quantity=item.quantity,
                    line_total=item.product.price * item.quantity,
                )

            if txn:
                txn.order = order
                txn.save(update_fields=["order", "updated_at"])

            CartItem.objects.filter(user=request.user).delete()

            notif_title = "Your order is confirmed"
            notif_body = f"Order {order.order_code} · Rs. {order.total:,}"
            Notification.objects.create(
                user=request.user,
                icon="check",
                title=notif_title,
                body=notif_body,
            )

        # Send Firebase Cloud Messaging push (gracefully skipped if unconfigured)
        push_result = send_push_to_user(
            request.user,
            title=notif_title,
            body=notif_body,
            data={"order_id": order.order_code, "status": order.status},
        )

        return Response(
            {
                "order": OrderSerializer(order).data,
                "cart": serialize_cart_state(request.user),
                "push": push_result,
            },
            status=status.HTTP_201_CREATED,
        )


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, order_ref):
        order = _find_user_order(request.user, order_ref)
        return Response(OrderSerializer(order).data)


class OrderAdvanceStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, order_ref):
        order = _find_user_order(request.user, order_ref)
        idx = ORDER_STAGES.index(order.status) if order.status in ORDER_STAGES else 0
        if idx >= len(ORDER_STAGES) - 1:
            return Response(
                {
                    "order": OrderSerializer(order).data,
                    "detail": "Order is already delivered.",
                }
            )

        order.status = ORDER_STAGES[idx + 1]
        order.save(update_fields=["status", "updated_at"])

        title = f"Order update: {order.status}"
        body = f"Your order {order.order_code} has been updated."
        Notification.objects.create(
            user=request.user,
            icon="truck",
            title=title,
            body=body,
        )
        push_result = send_push_to_user(
            request.user,
            title=title,
            body=body,
            data={"order_id": order.order_code, "status": order.status},
        )
        return Response({"order": OrderSerializer(order).data, "push": push_result})


class OrderReorderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, order_ref):
        order = _find_user_order(request.user, order_ref)
        for item in order.items.select_related("product").all():
            if not item.product or not item.product.is_active:
                continue
            cart_item, created = CartItem.objects.get_or_create(
                user=request.user,
                product=item.product,
                defaults={"quantity": item.quantity},
            )
            if not created:
                cart_item.quantity = min(99, cart_item.quantity + item.quantity)
                cart_item.save(update_fields=["quantity", "updated_at"])
        return Response(serialize_cart_state(request.user))
