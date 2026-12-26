from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import AssistantMessage, CartItem, Order, Product
from ..serializers import AssistantMessageSerializer
from ..services.openai_service import generate_assistant_response
from .cart_views import serialize_cart_state

WELCOME_MESSAGE = (
    "Hello! I can help you find groceries, manage your cart, check your order "
    "and answer questions powered by the Smart Cart AI assistant. What would you like to do?"
)


def _apply_cart_actions(user, actions: list[dict]) -> list[str]:
    """Execute safe, validated cart actions requested by the AI assistant."""
    applied = []
    for action in actions:
        if not isinstance(action, dict):
            continue
        action_type = action.get("type")

        if action_type == "clear_cart":
            CartItem.objects.filter(user=user).delete()
            applied.append("clear_cart")
            continue

        product_id = action.get("product_id")
        if not product_id:
            continue
        product = Product.objects.filter(pk=product_id, is_active=True).first()
        if not product:
            continue

        try:
            qty = max(1, min(99, int(action.get("quantity", 1))))
        except (TypeError, ValueError):
            qty = 1

        if action_type == "add_item":
            item, created = CartItem.objects.get_or_create(
                user=user,
                product=product,
                defaults={"quantity": qty},
            )
            if not created:
                item.quantity = min(99, item.quantity + qty)
                item.save(update_fields=["quantity", "updated_at"])
            applied.append(f"add_item:{product.id}:{qty}")
        elif action_type == "remove_item":
            item = CartItem.objects.filter(user=user, product=product).first()
            if item:
                new_qty = item.quantity - qty
                if new_qty <= 0:
                    item.delete()
                else:
                    item.quantity = new_qty
                    item.save(update_fields=["quantity", "updated_at"])
                applied.append(f"remove_item:{product.id}:{qty}")
        elif action_type == "set_qty":
            if qty <= 0:
                CartItem.objects.filter(user=user, product=product).delete()
            else:
                CartItem.objects.update_or_create(
                    user=user,
                    product=product,
                    defaults={"quantity": qty},
                )
            applied.append(f"set_qty:{product.id}:{qty}")

    return applied


class AssistantHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        messages = AssistantMessage.objects.filter(user=request.user).order_by("created_at", "id")
        if not messages.exists():
            welcome = AssistantMessage.objects.create(
                user=request.user,
                role="bot",
                text=WELCOME_MESSAGE,
            )
            messages = [welcome]
        return Response(AssistantMessageSerializer(messages, many=True).data)

    def delete(self, request):
        AssistantMessage.objects.filter(user=request.user).delete()
        welcome = AssistantMessage.objects.create(
            user=request.user,
            role="bot",
            text=WELCOME_MESSAGE,
        )
        return Response(AssistantMessageSerializer([welcome], many=True).data)


class AssistantChatView(APIView):
    """
    AI Virtual Assistant endpoint powered by OpenAI API.
    - Authenticated users: persists chat history in MySQL and applies cart actions server-side.
    - Guests: returns a stateless OpenAI/fallback response + any suggested actions.
    """

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        user_text = (request.data.get("message") or "").strip()
        if not user_text:
            return Response({"detail": "Message cannot be empty."}, status=400)

        products = list(Product.objects.select_related("category").filter(is_active=True))
        is_auth = bool(request.user and request.user.is_authenticated)

        if is_auth:
            history = list(
                AssistantMessage.objects.filter(user=request.user).order_by("created_at", "id")
            )
            cart_items = list(
                CartItem.objects.select_related("product").filter(user=request.user, quantity__gt=0)
            )
            active_order = Order.objects.filter(user=request.user).order_by("-created_at").first()
        else:
            history = []
            cart_items = []
            active_order = None

        result = generate_assistant_response(
            user_message=user_text,
            products=products,
            cart_items=cart_items,
            active_order=active_order,
            history=history,
        )

        response_payload = {
            "reply": result["reply"],
            "source": result["source"],
            "actions": result["actions"],
            "applied_actions": [],
            "cart": None,
        }

        if is_auth:
            AssistantMessage.objects.create(user=request.user, role="user", text=user_text)
            response_payload["applied_actions"] = _apply_cart_actions(request.user, result["actions"])
            AssistantMessage.objects.create(user=request.user, role="bot", text=result["reply"])
            response_payload["cart"] = serialize_cart_state(request.user)

        return Response(response_payload)
