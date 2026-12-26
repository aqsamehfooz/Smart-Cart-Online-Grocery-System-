from django.urls import path

from .views.assistant_views import AssistantChatView, AssistantHistoryView
from .views.auth_views import (
    AvatarUploadView,
    LoginView,
    LogoutView,
    ProfileView,
    RegisterView,
)
from .views.cart_views import CartAddItemView, CartUpdateItemView, CartView
from .views.catalog_views import (
    CategoryListView,
    ProductDetailView,
    ProductImageUploadView,
    ProductListCreateView,
)
from .views.health_views import HealthCheckView
from .views.notification_views import (
    NotificationListView,
    NotificationMarkAllReadView,
    RegisterDeviceTokenView,
    SendTestNotificationView,
)
from .views.order_views import (
    OrderAdvanceStatusView,
    OrderDetailView,
    OrderListCreateView,
    OrderReorderView,
)
from .views.payment_views import (
    CreatePaymentIntentView,
    PaymentConfigView,
    PaymentWebhookView,
    VerifyPaymentView,
)

urlpatterns = [
    # Health & Service Status
    path("health/", HealthCheckView.as_view(), name="health-check"),
    # Django Authentication & Profile
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/profile/", ProfileView.as_view(), name="auth-profile"),
    path("auth/profile/avatar/", AvatarUploadView.as_view(), name="auth-avatar-upload"),
    # Catalogue (Categories & Products + Cloudinary upload)
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("products/", ProductListCreateView.as_view(), name="product-list"),
    path("products/<int:pk>/", ProductDetailView.as_view(), name="product-detail"),
    path(
        "products/<int:pk>/upload-image/",
        ProductImageUploadView.as_view(),
        name="product-image-upload",
    ),
    # Shopping Cart
    path("cart/", CartView.as_view(), name="cart-detail"),
    path("cart/items/", CartAddItemView.as_view(), name="cart-add-item"),
    path("cart/items/<int:product_id>/", CartUpdateItemView.as_view(), name="cart-update-item"),
    # Orders & Tracking
    path("orders/", OrderListCreateView.as_view(), name="order-list-create"),
    path("orders/<str:order_ref>/", OrderDetailView.as_view(), name="order-detail"),
    path(
        "orders/<str:order_ref>/advance/",
        OrderAdvanceStatusView.as_view(),
        name="order-advance",
    ),
    path(
        "orders/<str:order_ref>/reorder/",
        OrderReorderView.as_view(),
        name="order-reorder",
    ),
    # Payment Gateway API (Stripe)
    path("payments/config/", PaymentConfigView.as_view(), name="payment-config"),
    path("payments/create-intent/", CreatePaymentIntentView.as_view(), name="payment-create-intent"),
    path("payments/verify/", VerifyPaymentView.as_view(), name="payment-verify"),
    path("payments/webhook/", PaymentWebhookView.as_view(), name="payment-webhook"),
    # Notifications & Firebase Cloud Messaging (FCM)
    path("notifications/", NotificationListView.as_view(), name="notification-list"),
    path(
        "notifications/mark-read/",
        NotificationMarkAllReadView.as_view(),
        name="notification-mark-read",
    ),
    path(
        "notifications/device-token/",
        RegisterDeviceTokenView.as_view(),
        name="notification-device-token",
    ),
    path(
        "notifications/test/",
        SendTestNotificationView.as_view(),
        name="notification-test",
    ),
    # OpenAI AI Virtual Assistant
    path("assistant/history/", AssistantHistoryView.as_view(), name="assistant-history"),
    path("assistant/chat/", AssistantChatView.as_view(), name="assistant-chat"),
]
