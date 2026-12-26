from django.db.models import Q
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import Category, Product
from ..permissions import IsAdminOrReadOnly
from ..serializers import CategorySerializer, ProductSerializer
from ..services.cloudinary_service import delete_image, upload_image


class CategoryListView(generics.ListCreateAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]


class ProductListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        queryset = Product.objects.select_related("category").filter(is_active=True)

        category = self.request.query_params.get("category")
        if category and category.lower() != "all":
            queryset = queryset.filter(category__name__iexact=category)

        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(category__name__icontains=search)
            )

        if self.request.query_params.get("popular", "").lower() in ("1", "true"):
            queryset = queryset.filter(is_popular=True)

        ordering = self.request.query_params.get("ordering", "popular")
        if ordering == "low":
            queryset = queryset.order_by("price", "id")
        elif ordering == "high":
            queryset = queryset.order_by("-price", "id")
        else:
            queryset = queryset.order_by("-is_popular", "id")

        return queryset


class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Product.objects.select_related("category").all()
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]


class ProductImageUploadView(APIView):
    """Upload a product image to Cloudinary (staff/admin only)."""

    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        product = generics.get_object_or_404(Product, pk=pk)
        file_obj = request.FILES.get("image")
        if not file_obj:
            return Response({"detail": "Please attach an image file under key 'image'."}, status=400)

        try:
            uploaded = upload_image(file_obj, folder="smart_cart/products")
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=400)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=503)

        old_public_id = product.cloudinary_public_id
        product.image_url = uploaded["secure_url"]
        product.cloudinary_public_id = uploaded["public_id"]
        product.save(update_fields=["image_url", "cloudinary_public_id", "updated_at"])
        if old_public_id and old_public_id != product.cloudinary_public_id:
            delete_image(old_public_id)

        return Response(ProductSerializer(product).data, status=status.HTTP_200_OK)
