from django.contrib.auth import password_validation
from django.contrib.auth.models import User
from rest_framework import serializers

from .models import (
    AssistantMessage,
    CartItem,
    Category,
    DeviceToken,
    Notification,
    Order,
    OrderItem,
    PaymentTransaction,
    Product,
    UserProfile,
)


class UserProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", required=False, allow_blank=True)
    first_name = serializers.CharField(source="user.first_name", required=False, allow_blank=True)
    last_name = serializers.CharField(source="user.last_name", required=False, allow_blank=True)
    is_staff = serializers.BooleanField(source="user.is_staff", read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            "username",
            "email",
            "first_name",
            "last_name",
            "is_staff",
            "phone",
            "address",
            "avatar_url",
            "promo_opt_in",
            "order_updates_opt_in",
            "updated_at",
        ]
        read_only_fields = ["avatar_url", "updated_at"]

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})
        user = instance.user
        for field in ("email", "first_name", "last_name"):
            if field in user_data:
                setattr(user, field, user_data[field])
        if user_data:
            user.save(update_fields=[f for f in ("email", "first_name", "last_name") if f in user_data])

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True, min_length=6)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")
    address = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value.strip()).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value.strip()

    def validate_password(self, value):
        password_validation.validate_password(value)
        return value

    def create(self, validated_data):
        phone = validated_data.pop("phone", "")
        address = validated_data.pop("address", "")
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        UserProfile.objects.create(user=user, phone=phone, address=address)
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)


class CategorySerializer(serializers.ModelSerializer):
    filterValue = serializers.CharField(source="name", read_only=True)
    image = serializers.CharField(source="image_url", read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "label", "filterValue", "image_url", "image", "sort_order"]


class ProductSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.name", read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        source="category",
        queryset=Category.objects.all(),
        write_only=True,
    )
    desc = serializers.CharField(source="description", read_only=True)
    discount = serializers.CharField(source="discount_label", read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "description",
            "desc",
            "price",
            "category",
            "category_id",
            "discount_label",
            "discount",
            "image_url",
            "is_popular",
            "is_active",
            "stock_qty",
        ]


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ["id", "product_id", "product", "quantity", "line_total", "updated_at"]

    def get_line_total(self, obj):
        return obj.product.price * obj.quantity


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True, allow_null=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ["id", "product_id", "product_name", "unit_price", "quantity", "line_total", "image_url"]

    def get_image_url(self, obj):
        return obj.product.image_url if obj.product else ""


class OrderSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="order_code", read_only=True)
    db_id = serializers.IntegerField(source="id", read_only=True)
    order_items = OrderItemSerializer(source="items", many=True, read_only=True)
    items = serializers.SerializerMethodField()
    name = serializers.CharField(source="customer_name", read_only=True)
    slot = serializers.CharField(source="delivery_slot", read_only=True)
    payment = serializers.CharField(source="get_payment_method_display", read_only=True)
    date = serializers.DateTimeField(source="created_at", format="%b %d, %Y %I:%M %p", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "db_id",
            "date",
            "name",
            "phone",
            "address",
            "slot",
            "payment_method",
            "payment",
            "payment_status",
            "status",
            "subtotal",
            "delivery_fee",
            "total",
            "items",
            "order_items",
            "created_at",
        ]

    def get_items(self, obj):
        mapping = {}
        for item in obj.items.all():
            if item.product_id:
                mapping[str(item.product_id)] = item.quantity
        return mapping


class CheckoutSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=32)
    address = serializers.CharField()
    slot = serializers.CharField(max_length=80, required=False, default="Earliest available")
    payment_method = serializers.ChoiceField(choices=["cod", "card"], default="cod")
    payment_intent_id = serializers.CharField(max_length=180, required=False, allow_blank=True, default="")


class PaymentTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentTransaction
        fields = ["id", "provider", "provider_intent_id", "amount", "currency", "status", "created_at"]


class NotificationSerializer(serializers.ModelSerializer):
    read = serializers.BooleanField(source="is_read", read_only=True)
    time = serializers.DateTimeField(source="created_at", format="%b %d, %I:%M %p", read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "icon", "title", "body", "read", "is_read", "time", "created_at"]


class DeviceTokenSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeviceToken
        fields = ["id", "token", "platform", "updated_at"]
        read_only_fields = ["id", "updated_at"]


class AssistantMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssistantMessage
        fields = ["id", "role", "text", "created_at"]
