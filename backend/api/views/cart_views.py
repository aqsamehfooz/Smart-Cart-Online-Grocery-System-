from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CartItem, Product
from ..serializers import CartItemSerializer


def serialize_cart_state(user) -> dict:
    items = list(
        CartItem.objects.select_related("product", "product__category")
        .filter(user=user, quantity__gt=0)
    )
    subtotal = sum(item.product.price * item.quantity for item in items)
    delivery = (
        0
        if subtotal == 0 or subtotal >= settings.DELIVERY_FREE_THRESHOLD
        else settings.DELIVERY_STANDARD_FEE
    )
    cart_map = {str(item.product_id): item.quantity for item in items}
    return {
        "items": CartItemSerializer(items, many=True).data,
        "cart_map": cart_map,
        "item_count": sum(item.quantity for item in items),
        "subtotal": subtotal,
        "delivery": delivery,
        "total": subtotal + delivery,
    }


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(serialize_cart_state(request.user))

    def delete(self, request):
        CartItem.objects.filter(user=request.user).delete()
        return Response(serialize_cart_state(request.user))


class CartAddItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get("product_id")
        try:
            quantity = max(1, min(99, int(request.data.get("quantity", 1))))
        except (TypeError, ValueError):
            return Response({"detail": "Invalid quantity."}, status=400)

        product = get_object_or_404(Product, pk=product_id, is_active=True)
        item, created = CartItem.objects.get_or_create(
            user=request.user,
            product=product,
            defaults={"quantity": quantity},
        )
        if not created:
            item.quantity = min(99, item.quantity + quantity)
            item.save(update_fields=["quantity", "updated_at"])

        return Response(serialize_cart_state(request.user), status=status.HTTP_200_OK)


class CartUpdateItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, product_id):
        try:
            quantity = int(request.data.get("quantity", 0))
        except (TypeError, ValueError):
            return Response({"detail": "Invalid quantity."}, status=400)

        if quantity <= 0:
            CartItem.objects.filter(user=request.user, product_id=product_id).delete()
        else:
            product = get_object_or_404(Product, pk=product_id, is_active=True)
            CartItem.objects.update_or_create(
                user=request.user,
                product=product,
                defaults={"quantity": min(99, quantity)},
            )
        return Response(serialize_cart_state(request.user))

    def delete(self, request, product_id):
        CartItem.objects.filter(user=request.user, product_id=product_id).delete()
        return Response(serialize_cart_state(request.user))
