from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from orders.models import CartItem, Order, SellerIncome
from products.models import Category, Product

User = get_user_model()


class CheckoutFlowTests(APITestCase):
    def setUp(self):
        self.seller = User.objects.create_user(
            "seller", "seller@example.com", "pass", is_seller=True, is_customer=False
        )
        self.customer = User.objects.create_user("buyer", "buyer@example.com", "pass")
        category = Category.objects.create(owner=self.seller, name="Audio")
        self.product = Product.objects.create(
            owner=self.seller, category=category, name="Speaker", price=Decimal("100.00")
        )

    def _checkout(self):
        self.client.force_authenticate(self.customer)
        self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 2})
        return self.client.post("/api/orders/", {"phone": "+251900000000", "address": "Addis Ababa"})

    def test_adding_same_product_twice_increments_quantity(self):
        self.client.force_authenticate(self.customer)
        self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 1})
        self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 2})
        self.assertEqual(CartItem.objects.get(customer=self.customer).quantity, 3)

    def test_checkout_creates_order_with_totals_and_clears_cart(self):
        res = self._checkout()
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(Decimal(res.data["subtotal"]), Decimal("200.00"))
        self.assertEqual(Decimal(res.data["tax"]), Decimal("10.00"))
        self.assertEqual(Decimal(res.data["total"]), Decimal("210.00"))
        self.assertFalse(CartItem.objects.filter(customer=self.customer).exists())

    def test_checkout_with_empty_cart_fails(self):
        self.client.force_authenticate(self.customer)
        res = self.client.post("/api/orders/", {"phone": "1", "address": "x"})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_checkout_requires_phone_and_address(self):
        self.client.force_authenticate(self.customer)
        self.client.post("/api/cart/", {"product_id": self.product.id})
        res = self.client.post("/api/orders/", {})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(CartItem.objects.filter(customer=self.customer).exists())

    def test_seller_marks_delivered_and_income_is_recorded(self):
        order_id = self._checkout().data["id"]

        self.client.force_authenticate(self.seller)
        mine = self.client.get("/api/orders/my/")
        self.assertEqual([o["id"] for o in mine.data], [order_id])

        res = self.client.patch(f"/api/orders/{order_id}/mark_delivered/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(Order.objects.get(id=order_id).status, "delivered")
        self.assertEqual(SellerIncome.objects.get(seller=self.seller).amount, Decimal("200.00"))

        income = self.client.get("/api/orders/income/")
        self.assertEqual(income.data["lifetime_total"], 200.0)

    def test_customer_only_sees_own_orders(self):
        self._checkout()
        other = User.objects.create_user("other", "other@example.com", "pass")
        self.client.force_authenticate(other)
        res = self.client.get("/api/orders/")
        self.assertEqual(res.data["count"], 0)
