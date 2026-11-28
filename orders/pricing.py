"""Single source of truth for cart and order totals."""

from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal

CENT = Decimal("0.01")


def _money(value) -> Decimal:
    return Decimal(value or 0).quantize(CENT, rounding=ROUND_HALF_UP)


@dataclass(frozen=True)
class Totals:
    subtotal: Decimal
    shipping: Decimal
    tax: Decimal
    total: Decimal
    item_count: int

    def as_dict(self):
        return {
            "subtotal": str(self.subtotal),
            "shipping": str(self.shipping),
            "tax": str(self.tax),
            "total": str(self.total),
            "item_count": self.item_count,
        }


def calculate_totals(lines) -> Totals:
    """
    lines: iterable of (product, quantity).

    - Shipping: the product's flat shipping fee, charged once per product line.
    - Tax: the product's tax rate (%) applied to that line's subtotal.
    """
    subtotal = shipping = tax = Decimal("0")
    count = 0
    for product, quantity in lines:
        line_total = product.price * quantity
        subtotal += line_total
        shipping += product.shipping_fee or 0
        tax += line_total * (product.tax_rate or 0) / Decimal("100")
        count += quantity

    subtotal, shipping, tax = _money(subtotal), _money(shipping), _money(tax)
    return Totals(subtotal, shipping, tax, subtotal + shipping + tax, count)
