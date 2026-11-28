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
            owner=self.seller,
            category=category,
            name="Speaker",
            price=Decimal("100.00"),
            stock=5,
            tax_rate=Decimal("5.00"),
            shipping_fee=Decimal("7.50"),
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
        self.assertEqual(Decimal(res.data["shipping"]), Decimal("7.50"))
        self.assertEqual(Decimal(res.data["total"]), Decimal("217.50"))
        self.assertFalse(CartItem.objects.filter(customer=self.customer).exists())
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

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
        self.assertEqual(Decimal(str(mine.data[0]["seller_total"])), Decimal("200.00"))
        self.assertEqual(mine.data[0]["items"][0]["price"], "100.00")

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

    def test_cart_summary_matches_checkout_total(self):
        self.client.force_authenticate(self.customer)
        self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 2})
        summary = self.client.get("/api/cart/summary/").data
        order = self.client.post("/api/orders/", {"phone": "1", "address": "x"}).data
        self.assertEqual(Decimal(summary["total"]), Decimal(order["total"]))
        self.assertEqual(summary["item_count"], 2)

    def test_cannot_add_more_than_stock(self):
        self.client.force_authenticate(self.customer)
        res = self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 6})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 4})
        res = self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 2})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_add_out_of_stock_product(self):
        self.product.stock = 0
        self.product.save()
        self.client.force_authenticate(self.customer)
        res = self.client.post("/api/cart/", {"product_id": self.product.id})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_checkout_rejects_when_stock_ran_out_after_adding(self):
        self.client.force_authenticate(self.customer)
        self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 3})
        Product.objects.filter(id=self.product.id).update(stock=1)
        res = self.client.post("/api/orders/", {"phone": "1", "address": "x"})
        self.assertEqual(res.status_code, status.HTTP_409_CONFLICT)
        self.assertFalse(Order.objects.exists())
        self.assertTrue(CartItem.objects.filter(customer=self.customer).exists())

    def test_seller_cannot_buy_own_product(self):
        self.client.force_authenticate(self.seller)
        res = self.client.post("/api/cart/", {"product_id": self.product.id})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_income_uses_price_paid_not_current_price(self):
        order_id = self._checkout().data["id"]
        Product.objects.filter(id=self.product.id).update(price=Decimal("999.00"))
        self.client.force_authenticate(self.seller)
        self.client.patch(f"/api/orders/{order_id}/mark_delivered/")
        self.assertEqual(SellerIncome.objects.get(seller=self.seller).amount, Decimal("200.00"))

    def test_customer_cannot_edit_or_delete_order(self):
        order_id = self._checkout().data["id"]
        self.assertEqual(
            self.client.patch(f"/api/orders/{order_id}/", {"address": "y"}).status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertEqual(
            self.client.delete(f"/api/orders/{order_id}/").status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def test_cart_is_not_paginated(self):
        category = self.product.category
        self.client.force_authenticate(self.customer)
        for i in range(15):
            p = Product.objects.create(owner=self.seller, category=category, name=f"P{i}", price=1, stock=1)
            self.client.post("/api/cart/", {"product_id": p.id})
        res = self.client.get("/api/cart/")
        self.assertIsInstance(res.data, list)
        self.assertEqual(len(res.data), 15)

    def test_ordered_product_cannot_be_deleted(self):
        self._checkout()
        self.client.force_authenticate(self.seller)
        res = self.client.delete(f"/api/products/{self.product.id}/")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(Product.objects.filter(id=self.product.id).exists())
