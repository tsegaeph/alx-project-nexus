from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from .models import Category, Product, ProductImage

MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB
MAX_GALLERY_IMAGES = 6


class AbsoluteImageField(serializers.ImageField):
    """
    Always return a full URL.

    Cloudinary storage already returns absolute https URLs; local storage
    returns /media/... which we expand with the request host when available.
    """

    def to_representation(self, value):
        if not value:
            return None
        url = value.url
        if url.startswith(("http://", "https://")):
            return url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


def validate_image_size(image):
    if image and image.size > MAX_IMAGE_SIZE:
        raise serializers.ValidationError("Image must be 5 MB or smaller.")
    return image


class CategorySerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source="owner.username")
    product_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Category
        fields = ["id", "owner", "name", "description", "icon", "product_count", "created_at"]
        read_only_fields = ["created_at"]

    def validate_name(self, value):
        value = value.strip()
        request = self.context.get("request")
        if request:
            qs = Category.objects.filter(owner=request.user, name__iexact=value)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError("You already have a category with this name.")
        return value


class ProductImageSerializer(serializers.ModelSerializer):
    image = AbsoluteImageField(read_only=True)

    class Meta:
        model = ProductImage
        fields = ["id", "image"]


class ProductSerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source="owner.username")
    seller_id = serializers.IntegerField(source="owner.id", read_only=True)

    category_id = serializers.PrimaryKeyRelatedField(
        write_only=True, queryset=Category.objects.all(), source="category"
    )
    category = CategorySerializer(read_only=True)

    main_image = AbsoluteImageField(
        required=False, allow_null=True, validators=[validate_image_size]
    )
    images = ProductImageSerializer(many=True, read_only=True)

    uploaded_images = serializers.ListField(
        child=serializers.ImageField(validators=[validate_image_size]),
        write_only=True,
        required=False,
    )
    remove_image_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False
    )
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "owner", "seller_id",
            "category", "category_id",
            "name", "short_description", "description",
            "price", "stock", "in_stock", "weight", "dimensions",
            "main_image", "images", "uploaded_images", "remove_image_ids",
            "created_at", "seller_phone", "shipping_fee", "tax_rate",
        ]
        extra_kwargs = {
            "price": {"min_value": Decimal("0")},
            "shipping_fee": {"min_value": Decimal("0")},
            "tax_rate": {"min_value": Decimal("0"), "max_value": Decimal("100")},
        }

    def get_in_stock(self, obj) -> bool:
        return obj.stock > 0

    def validate_category_id(self, category):
        request = self.context.get("request")
        if request and category.owner_id != request.user.id:
            raise serializers.ValidationError("You can only use your own categories.")
        return category

    def validate(self, attrs):
        if not self.instance and not attrs.get("main_image"):
            raise serializers.ValidationError({"main_image": "A main image is required."})

        existing = self.instance.images.count() if self.instance else 0
        removing = len(attrs.get("remove_image_ids", []))
        adding = len(attrs.get("uploaded_images", []))
        if existing - removing + adding > MAX_GALLERY_IMAGES:
            raise serializers.ValidationError(
                {"uploaded_images": f"A product can have at most {MAX_GALLERY_IMAGES} gallery images."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        uploaded_images = validated_data.pop("uploaded_images", [])
        validated_data.pop("remove_image_ids", None)
        product = Product.objects.create(**validated_data)
        for img in uploaded_images:
            ProductImage.objects.create(product=product, image=img)
        return product

    @transaction.atomic
    def update(self, instance, validated_data):
        uploaded_images = validated_data.pop("uploaded_images", [])
        remove_ids = validated_data.pop("remove_image_ids", [])
        instance = super().update(instance, validated_data)
        if remove_ids:
            instance.images.filter(id__in=remove_ids).delete()
        for img in uploaded_images:
            ProductImage.objects.create(product=instance, image=img)
        return instance
