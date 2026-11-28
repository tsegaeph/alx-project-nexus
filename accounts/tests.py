from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import override_settings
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


GOOGLE_INFO = {
    "iss": "https://accounts.google.com",
    "email": "Ada.Lovelace@gmail.com",
    "email_verified": True,
    "name": "Ada Lovelace",
}


@override_settings(GOOGLE_CLIENT_ID="test-client.apps.googleusercontent.com")
class GoogleLoginTests(APITestCase):
    url = "/api/auth/google/"

    def post(self, info=GOOGLE_INFO, **data):
        with patch("accounts.views.verify_google_token", return_value=dict(info)) as mock:
            res = self.client.post(self.url, {"credential": "fake-id-token", **data})
        return res, mock

    def test_new_google_user_is_created_as_customer_without_password(self):
        res, mock = self.post()
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertTrue(res.data["created"])
        self.assertIn("access", res.data)
        mock.assert_called_once_with("fake-id-token")
        user = User.objects.get(email="ada.lovelace@gmail.com")
        self.assertEqual(user.full_name, "Ada Lovelace")
        self.assertTrue(user.is_customer)
        self.assertFalse(user.has_usable_password())

    def test_new_google_user_can_choose_seller(self):
        res, _ = self.post(role="seller")
        self.assertTrue(res.data["user"]["is_seller"])

    def test_existing_account_is_reused_by_email(self):
        existing = User.objects.create_user("ada", "ada.lovelace@gmail.com", "S3cure-pass-123")
        res, _ = self.post(role="seller")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(res.data["created"])
        self.assertEqual(res.data["user"]["id"], existing.id)
        self.assertFalse(res.data["user"]["is_seller"])  # role isn't changed for existing users
        self.assertEqual(User.objects.count(), 1)

    def test_username_collision_gets_suffix(self):
        User.objects.create_user("ada.lovelace", "other@example.com", "x")
        res, _ = self.post()
        self.assertEqual(res.data["user"]["username"], "ada.lovelace2")

    def test_unverified_email_is_rejected(self):
        res, _ = self.post(info={**GOOGLE_INFO, "email_verified": False})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(User.objects.exists())

    def test_invalid_token_is_rejected(self):
        with patch("accounts.views.verify_google_token", side_effect=ValueError("bad token")):
            res = self.client.post(self.url, {"credential": "garbage"})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_google_unreachable_returns_503(self):
        from google.auth.exceptions import TransportError

        with patch("accounts.views.verify_google_token", side_effect=TransportError("down")):
            res = self.client.post(self.url, {"credential": "x"})
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_wrong_issuer_is_rejected(self):
        res, _ = self.post(info={**GOOGLE_INFO, "iss": "evil.example.com"})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    @override_settings(GOOGLE_CLIENT_ID="")
    def test_disabled_when_not_configured(self):
        res = self.client.post(self.url, {"credential": "x"})
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)


class EmailUniquenessTests(APITestCase):
    def test_signup_rejects_duplicate_email_case_insensitively(self):
        User.objects.create_user("first", "same@example.com", "S3cure-pass-123")
        res = self.client.post("/api/register/", {
            "username": "second", "email": "SAME@example.com",
            "password": "S3cure-pass-123", "role": "customer",
        })
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", res.data)

    def test_login_email_is_case_insensitive(self):
        User.objects.create_user("buyer", "buyer@example.com", "S3cure-pass-123")
        res = self.client.post("/api/login/", {"email": "Buyer@Example.com", "password": "S3cure-pass-123"})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
