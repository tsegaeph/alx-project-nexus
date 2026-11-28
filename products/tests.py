import shutil
import tempfile
from io import BytesIO, StringIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from products.models import Category, Product

User = get_user_model()
MEDIA_ROOT = tempfile.mkdtemp()


def make_image(name="test.jpg"):
    buf = BytesIO()
    Image.new("RGB", (10, 10), "red").save(buf, "JPEG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/jpeg")


@override_settings(MEDIA_ROOT=MEDIA_ROOT)
class ProductApiTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA_ROOT, ignore_errors=True)

    def setUp(self):
        self.seller = User.objects.create_user(
            "seller", "seller@example.com", "pass", is_seller=True, is_customer=False
        )
        self.other_seller = User.objects.create_user(
            "other", "other@example.com", "pass", is_seller=True, is_customer=False
        )
        self.customer = User.objects.create_user("buyer", "buyer@example.com", "pass")
        self.category = Category.objects.create(owner=self.seller, name="Audio")
        self.foreign_category = Category.objects.create(owner=self.other_seller, name="Other")

    def _payload(self, **extra):
        data = {
            "name": "Speaker",
            "price": "49.99",
            "category_id": self.category.id,
            "main_image": make_image(),
            "uploaded_images": [make_image("a.jpg"), make_image("b.jpg")],
        }
        data.update(extra)
        return data

    def test_product_list_is_public(self):
        res = self.client.get("/api/products/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_seller_can_create_product_with_images_and_gets_absolute_urls(self):
        self.client.force_authenticate(self.seller)
        res = self.client.post("/api/products/", self._payload(), format="multipart")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertTrue(res.data["main_image"].startswith("http://testserver/media/"))

        detail = self.client.get(f"/api/products/{res.data['id']}/")
        self.assertEqual(len(detail.data["images"]), 2)
        self.assertTrue(detail.data["images"][0]["image"].startswith("http://"))

    def test_customer_cannot_create_product(self):
        self.client.force_authenticate(self.customer)
        res = self.client.post("/api/products/", self._payload(), format="multipart")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_seller_cannot_use_another_sellers_category(self):
        self.client.force_authenticate(self.seller)
        res = self.client.post(
            "/api/products/",
            self._payload(category_id=self.foreign_category.id),
            format="multipart",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("category_id", res.data)

    def test_seller_cannot_edit_another_sellers_product(self):
        product = Product.objects.create(
            owner=self.other_seller, category=self.foreign_category, name="X", price=1
        )
        self.client.force_authenticate(self.seller)
        res = self.client.patch(f"/api/products/{product.id}/", {"price": "2.00"})
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_categories_are_scoped_to_owner(self):
        self.client.force_authenticate(self.seller)
        res = self.client.get("/api/categories/")
        names = [c["name"] for c in res.data["results"]]
        self.assertEqual(names, ["Audio"])


@override_settings(MEDIA_ROOT=MEDIA_ROOT)
class SeedDemoTests(APITestCase):
    def test_seed_demo_is_idempotent(self):
        call_command("seed_demo", stdout=StringIO())
        first = Product.objects.count()
        call_command("seed_demo", stdout=StringIO())
        self.assertGreater(first, 0)
        self.assertEqual(Product.objects.count(), first)
        self.assertTrue(User.objects.filter(email="seller@nexus.demo", is_seller=True).exists())
