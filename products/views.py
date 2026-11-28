from django.db.models import Count, Min
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import decorators, permissions, response, serializers, viewsets
from rest_framework.filters import OrderingFilter, SearchFilter

from .filters import ProductFilter
from .models import Category, Product
from .permissions import IsSellerOrReadOnly
from .serializers import CategorySerializer, ProductSerializer


class ProductViewSet(viewsets.ModelViewSet):
    """Public catalogue; sellers manage their own products."""

    queryset = (
        Product.objects.select_related("category", "owner")
        .prefetch_related("images")
        .order_by("-created_at")
    )
    serializer_class = ProductSerializer
    permission_classes = [IsSellerOrReadOnly]
    filter_backends = [DjangoFilterBackend, OrderingFilter, SearchFilter]
    filterset_class = ProductFilter
    ordering_fields = ["price", "name", "created_at", "stock"]
    search_fields = ["name", "short_description", "description", "category__name"]

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        if product.orderitem_set.exists():
            return response.Response(
                {"detail": "This product has been ordered, so it can't be deleted. "
                           "Set its stock to 0 to hide it from sale instead."},
                status=400,
            )
        return super().destroy(request, *args, **kwargs)

    @extend_schema(
        parameters=[OpenApiParameter("dashboard_all", bool, description="Return all rows, unpaginated.")]
    )
    @decorators.action(
        detail=False, methods=["get"], url_path="my", permission_classes=[permissions.IsAuthenticated]
    )
    def my_products(self, request):
        """GET /api/products/my/ - the current seller's products (search/filter/order supported)."""
        queryset = self.filter_queryset(self.get_queryset().filter(owner=request.user))

        if request.query_params.get("dashboard_all", "false").lower() == "true":
            return response.Response(self.get_serializer(queryset, many=True).data)

        page = self.paginate_queryset(queryset)
        if page is not None:
            return self.get_paginated_response(self.get_serializer(page, many=True).data)
        return response.Response(self.get_serializer(queryset, many=True).data)


class CategoryViewSet(viewsets.ModelViewSet):
    """Sellers manage their own categories. /public/ lists storefront categories."""

    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Category.objects.none()
        return (
            Category.objects.filter(owner=self.request.user)
            .select_related("owner")
            .annotate(product_count=Count("products"))
            .order_by("name")
        )

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.products.exists():
            return response.Response(
                {"detail": "Move or delete the products in this category first."}, status=400
            )
        return super().destroy(request, *args, **kwargs)

    @decorators.action(
        detail=False, methods=["get"], url_path="my", permission_classes=[permissions.IsAuthenticated]
    )
    def my_categories(self, request):
        """GET /api/categories/my/ - all of the seller's categories with product counts, unpaginated."""
        return response.Response(self.get_serializer(self.get_queryset(), many=True).data)

    @extend_schema(
        responses=inline_serializer(
            "PublicCategory",
            fields={
                "name": serializers.CharField(),
                "icon": serializers.CharField(allow_null=True),
                "product_count": serializers.IntegerField(),
            },
            many=True,
        )
    )
    @decorators.action(
        detail=False,
        methods=["get"],
        url_path="public",
        permission_classes=[permissions.AllowAny],
        authentication_classes=[],
    )
    def public(self, request):
        """GET /api/categories/public/ - category names that have products, merged across sellers."""
        rows = (
            Category.objects.filter(products__isnull=False)
            .values("name")
            .annotate(product_count=Count("products"), icon=Min("icon"))
            .order_by("name")
        )
        return response.Response(list(rows))
