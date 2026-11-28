from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AuthFlowTests(APITestCase):
    def test_signup_as_seller_sets_role(self):
        res = self.client.post(
            "/api/register/",
            {
                "username": "shop",
                "email": "shop@example.com",
                "password": "S3cure-pass-123",
                "full_name": "Shop Owner",
                "role": "seller",
            },
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(email="shop@example.com")
        self.assertTrue(user.is_seller)
        self.assertFalse(user.is_customer)
        self.assertNotIn("password", res.data)

    def test_signup_rejects_weak_password(self):
        res = self.client.post(
            "/api/register/",
            {"username": "x", "email": "x@example.com", "password": "123", "role": "customer"},
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_returns_tokens_and_me_works(self):
        User.objects.create_user("buyer", "buyer@example.com", "S3cure-pass-123")
        res = self.client.post(
            "/api/login/", {"email": "buyer@example.com", "password": "S3cure-pass-123"}
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        me = self.client.get("/api/me/")
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["email"], "buyer@example.com")

    def test_login_with_wrong_password_fails(self):
        User.objects.create_user("buyer", "buyer@example.com", "S3cure-pass-123")
        res = self.client.post("/api/login/", {"email": "buyer@example.com", "password": "nope"})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_requires_auth(self):
        self.assertEqual(self.client.get("/api/me/").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_health_is_public(self):
        res = self.client.get("/api/health/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data, {"status": "ok"})

    def test_root_redirects_to_api_docs(self):
        res = self.client.get("/")
        self.assertEqual(res.status_code, 302)
        self.assertEqual(res["Location"], "/api/docs/")
