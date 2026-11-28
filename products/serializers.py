from rest_framework import serializers

from .models import Category, Product, ProductImage

MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB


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
    owner = serializers.ReadOnlyField(source='owner.username')

    class Meta:
        model = Category
        fields = ['id', 'owner', 'name', 'description', 'created_at']

class ProductImageSerializer(serializers.ModelSerializer):
    image = AbsoluteImageField(read_only=True)

    class Meta:
        model = ProductImage
        fields = ['id', 'image']

class ProductSerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source='owner.username')
    seller_id = serializers.IntegerField(source='owner.id', read_only=True)

    category_id = serializers.PrimaryKeyRelatedField(
        write_only=True,
        queryset=Category.objects.all(),
        source='category'
    )
    category = CategorySerializer(read_only=True)

    main_image = AbsoluteImageField(required=False, allow_null=True, validators=[validate_image_size])
    images = ProductImageSerializer(many=True, read_only=True)

    uploaded_images = serializers.ListField(
        child=serializers.ImageField(validators=[validate_image_size]),
        write_only=True,
        required=False
    )

    class Meta:
        model = Product
        fields = [
            'id', 'owner', 'seller_id',
            'category', 'category_id',
            'name', 'short_description', 'description',
            'price', 'weight', 'dimensions',
            'main_image', 'images', 'uploaded_images',
            'created_at', 'seller_phone', 'shipping_fee', 'tax_rate'
        ]

    def validate_category_id(self, category):
        request = self.context.get("request")
        if request and category.owner_id != request.user.id:
            raise serializers.ValidationError("You can only use your own categories.")
        return category

    def create(self, validated_data):
        uploaded_images = validated_data.pop("uploaded_images", [])
        product = Product.objects.create(**validated_data)

        for img in uploaded_images:
            ProductImage.objects.create(product=product, image=img)

        return product
