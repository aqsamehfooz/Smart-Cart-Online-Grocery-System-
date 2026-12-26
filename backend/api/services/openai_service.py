"""OpenAI API integration for the Smart Cart AI Virtual Assistant."""

import json
import logging
import re

from django.conf import settings

logger = logging.getLogger(__name__)


def is_openai_configured() -> bool:
    return bool(settings.OPENAI_API_KEY)


def _format_catalog_context(products) -> str:
    lines = [
        f"- id={p.id}, name={p.name}, category={p.category.name}, price=Rs.{p.price}, desc={p.description}"
        for p in products
    ]
    return "\n".join(lines) if lines else "(catalogue empty)"


def _format_cart_context(cart_items) -> str:
    if not cart_items:
        return "Cart is currently empty."
    return "\n".join(
        f"- product_id={item.product_id}, name={item.product.name}, qty={item.quantity}, line_total=Rs.{item.product.price * item.quantity}"
        for item in cart_items
    )


def _fallback_reply(query: str, products, cart_items, active_order) -> dict:
    """Rule-based fallback used when OPENAI_API_KEY is not configured."""
    s = query.lower().strip()
    actions = []

    qty_match = re.search(r"\b(\d{1,2})\b", s)
    quantity = min(99, max(1, int(qty_match.group(1)))) if qty_match else 1

    matched = None
    for product in sorted(products, key=lambda p: len(p.name), reverse=True):
        if product.name.lower() in s:
            matched = product
            break
    if not matched:
        alias_map = {
            "apple": "Red Apples",
            "apples": "Red Apples",
            "banana": "Bananas",
            "bananas": "Bananas",
            "orange": "Fresh Oranges",
            "oranges": "Fresh Oranges",
            "milk": "Farm Milk",
            "cheese": "Cheddar Cheese",
            "bread": "Whole Wheat Bread",
            "rice": "Basmati Rice",
            "oats": "Rolled Oats",
            "juice": "Orange Juice",
            "water": "Mineral Water",
            "onion": "Red Onion",
            "carrot": "Fresh Carrot",
            "capsicum": "Fresh Capsicum",
            "avocado": "Avocado",
            "croissant": "Butter Croissant",
        }
        for alias, target in alias_map.items():
            if re.search(rf"\b{re.escape(alias)}\b", s):
                matched = next((p for p in products if p.name == target), None)
                if matched:
                    break

    if re.search(r"\b(clear|empty)\s+(my\s+)?(cart|basket)\b", s):
        return {
            "reply": "Your cart has been cleared.",
            "actions": [{"type": "clear_cart"}],
            "source": "fallback",
        }

    if matched and re.search(r"\b(remove|delete|take out|subtract)\b", s):
        actions.append({"type": "remove_item", "product_id": matched.id, "quantity": quantity})
        return {
            "reply": f"Requested removal of {quantity} {matched.name} from your cart.",
            "actions": actions,
            "source": "fallback",
        }

    if matched and re.search(r"\b(add|buy|put|include|order)\b", s):
        actions.append({"type": "add_item", "product_id": matched.id, "quantity": quantity})
        return {
            "reply": f"Added {quantity} {matched.name} to your cart.",
            "actions": actions,
            "source": "fallback",
        }

    if re.search(r"\b(cart|basket|total|subtotal)\b", s):
        if not cart_items:
            return {
                "reply": "Your cart is empty. Try saying 'Add 2 apples to my cart'.",
                "actions": [],
                "source": "fallback",
            }
        subtotal = sum(i.product.price * i.quantity for i in cart_items)
        delivery = 0 if subtotal >= settings.DELIVERY_FREE_THRESHOLD else settings.DELIVERY_STANDARD_FEE
        lines = [f"{i.product.name} × {i.quantity} — Rs. {i.product.price * i.quantity}" for i in cart_items]
        return {
            "reply": "Your cart:\n" + "\n".join(lines) + f"\nSubtotal: Rs. {subtotal}\nDelivery: {'Free' if delivery == 0 else f'Rs. {delivery}'}\nTotal: Rs. {subtotal + delivery}",
            "actions": [],
            "source": "fallback",
        }

    if re.search(r"\b(order|track|delivery|status)\b", s):
        if active_order:
            return {
                "reply": f"Your latest order {active_order.order_code} is currently '{active_order.status}'.",
                "actions": [],
                "source": "fallback",
            }
        return {"reply": "You do not have an active order yet.", "actions": [], "source": "fallback"}

    if matched:
        return {
            "reply": f"{matched.name} — Rs. {matched.price} ({matched.description}). Ask me to add it to your cart!",
            "actions": [],
            "source": "fallback",
        }

    return {
        "reply": (
            "OPENAI_API_KEY is not configured yet on the backend, so I am replying in basic mode. "
            "Add your OpenAI API key in backend/.env to enable full AI Assistant answers. "
            "I can still help add/remove products, check your cart, and check your order status."
        ),
        "actions": [],
        "source": "fallback",
    }


def generate_assistant_response(
    user_message: str,
    products,
    cart_items=None,
    active_order=None,
    history=None,
) -> dict:
    """
    Generate an AI reply using the OpenAI API.

    Returns:
        {
            "reply": str,
            "actions": list[dict],   # optional cart actions
            "source": "openai" | "fallback",
        }
    """
    cart_items = list(cart_items or [])
    history = list(history or [])

    if not is_openai_configured():
        return _fallback_reply(user_message, products, cart_items, active_order)

    try:
        from openai import OpenAI
    except ImportError:
        logger.warning("openai package is not installed; falling back to local assistant.")
        return _fallback_reply(user_message, products, cart_items, active_order)

    order_context = (
        f"Latest order: {active_order.order_code}, status={active_order.status}, total=Rs.{active_order.total}, slot={active_order.delivery_slot}"
        if active_order
        else "No orders placed yet."
    )

    system_prompt = (
        "You are Smart Cart Assistant, a helpful grocery shopping assistant.\n"
        "Use ONLY the product catalogue and customer context below when quoting prices or stock.\n"
        "Delivery rule: Free delivery on orders of Rs. "
        f"{settings.DELIVERY_FREE_THRESHOLD} or more, otherwise Rs. {settings.DELIVERY_STANDARD_FEE}.\n\n"
        "Catalogue:\n"
        f"{_format_catalog_context(products)}\n\n"
        "Current Cart:\n"
        f"{_format_cart_context(cart_items)}\n\n"
        f"{order_context}\n\n"
        "Respond strictly as valid JSON with this schema:\n"
        "{\n"
        '  "reply": "friendly concise answer for the customer",\n'
        '  "actions": [\n'
        '    {"type": "add_item", "product_id": 5, "quantity": 2},\n'
        '    {"type": "remove_item", "product_id": 5, "quantity": 1},\n'
        '    {"type": "set_qty", "product_id": 5, "quantity": 3},\n'
        '    {"type": "clear_cart"}\n'
        "  ]\n"
        "}\n"
        "If no cart mutation is requested, set \"actions\" to []. Never invent product IDs."
    )

    messages = [{"role": "system", "content": system_prompt}]
    for item in history[-10:]:
        role = "assistant" if item.role == "bot" else "user"
        messages.append({"role": role, "content": item.text})
    messages.append({"role": "user", "content": user_message})

    try:
        client = OpenAI(api_key=settings.OPENAI_API_KEY)
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=messages,
            response_format={"type": "json_object"},
            temperature=0.4,
            max_tokens=450,
        )
        raw_content = response.choices[0].message.content or "{}"
        parsed = json.loads(raw_content)
        reply = str(parsed.get("reply") or "").strip()
        actions = parsed.get("actions") if isinstance(parsed.get("actions"), list) else []
        if not reply:
            reply = "How can I help with your groceries today?"
        return {"reply": reply, "actions": actions, "source": "openai"}
    except Exception as exc:
        logger.exception("OpenAI API error: %s", exc)
        fallback = _fallback_reply(user_message, products, cart_items, active_order)
        fallback["reply"] = f"{fallback['reply']}\n\n(Note: OpenAI API request failed; used local fallback.)"
        return fallback
