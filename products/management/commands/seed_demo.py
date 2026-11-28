"""
Create demo accounts and a small catalogue so a fresh deployment isn't empty.

Idempotent: running it again skips anything that already exists, so it is
safe to call from build.sh on every deploy.

    python manage.py seed_demo
"""

import json
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files import File
from django.core.management.base import BaseCommand
from django.db import transaction

from products.models import Category, Product, ProductImage

SEED_DIR = Path(settings.BASE_DIR) / "seed"

DEMO_PASSWORD = "NexusDemo#2025"
DEMO_USERS = [
    {
        "username": "demo_seller",
        "email": "seller@nexus.demo",
        "full_name": "Demo Seller",
        "is_seller": True,
        "is_customer": False,
    },
    {
        "username": "demo_customer",
        "email": "customer@nexus.demo",
        "full_name": "Demo Customer",
        "is_seller": False,
        "is_customer": True,
    },
]


class Command(BaseCommand):
    help = "Create demo seller/customer accounts and sample products (idempotent)."

    def handle(self, *args, **options):
        manifest = json.loads((SEED_DIR / "products.json").read_text(encoding="utf-8"))
        users = self._create_users()
        seller = users["demo_seller"]

        with transaction.atomic():
            categories = self._create_categories(seller, manifest["categories"])
            created = self._create_products(seller, categories, manifest["products"])

        self.stdout.write(
            self.style.SUCCESS(
                f"Demo data ready ({created} new products). "
                f"Logins: seller@nexus.demo / customer@nexus.demo, password {DEMO_PASSWORD}"
            )
        )

    def _create_users(self):
        User = get_user_model()
        users = {}
        for data in DEMO_USERS:
            user, created = User.objects.get_or_create(
                email=data["email"],
                defaults={k: v for k, v in data.items() if k != "email"},
            )
            if created:
                user.set_password(DEMO_PASSWORD)
                user.save()
                self.stdout.write(f"  + user {user.email}")
            users[data["username"]] = user
        return users

    def _create_categories(self, seller, items):
        categories = {}
        for item in items:
            category, _ = Category.objects.get_or_create(
                owner=seller,
                name=item["name"],
                defaults={"icon": item.get("icon", ""), "description": item.get("description", "")},
            )
            categories[item["name"]] = category
        return categories

    def _create_products(self, seller, categories, items):
        created = 0
        for item in items:
            if Product.objects.filter(owner=seller, name=item["name"]).exists():
                continue

            product = Product(
                owner=seller,
                category=categories[item["category"]],
                name=item["name"],
                price=Decimal(item["price"]),
                stock=item.get("stock", 10),
                short_description=item.get("short_description", ""),
                description=item.get("description", ""),
                weight=Decimal(item["weight"]) if item.get("weight") else None,
                dimensions=item.get("dimensions", ""),
                shipping_fee=Decimal(item.get("shipping_fee", "0")),
                tax_rate=Decimal(item.get("tax_rate", "0")),
            )
            main = SEED_DIR / "images" / item["main_image"]
            with main.open("rb") as fh:
                product.main_image.save(main.name, File(fh), save=False)
            product.save()

            for filename in item.get("gallery", []):
                path = SEED_DIR / "images" / filename
                with path.open("rb") as fh:
                    image = ProductImage(product=product)
                    image.image.save(path.name, File(fh), save=True)

            created += 1
            self.stdout.write(f"  + product {product.name}")
        return created
