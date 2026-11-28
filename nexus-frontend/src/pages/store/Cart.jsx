import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { ArrowLeft, Lock, ShoppingBag, Trash2 } from "lucide-react";
import { ProductImage } from "../../components/product/ProductCard";
import { LOW_STOCK } from "../../components/product/StockBadge";
import { Button, EmptyState, Field, Input, Modal, PageHeader, Skeleton, Stepper, Textarea } from "../../components/ui";
import api from "../../api/axios";
import { useCart } from "../../context/cart-context";
import { getErrorMessage, getFieldErrors } from "../../lib/errors";
import { formatPrice } from "../../lib/format";
import "./store.css";

const DELIVERY_KEY = "nexus-delivery";

function readDelivery() {
  try {
    return JSON.parse(localStorage.getItem(DELIVERY_KEY)) || { phone: "", address: "" };
  } catch {
    return { phone: "", address: "" };
  }
}

function CheckoutModal({ open, onClose, total }) {
  const navigate = useNavigate();
  const { refresh } = useCart();
  const [form, setForm] = useState(readDelivery);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!/^\+?[\d\s()-]{7,20}$/.test(form.phone.trim())) nextErrors.phone = "Enter a valid phone number.";
    if (form.address.trim().length < 8) nextErrors.address = "Enter a full delivery address.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/orders/", { phone: form.phone.trim(), address: form.address.trim() });
      localStorage.setItem(DELIVERY_KEY, JSON.stringify(form));
      await refresh();
      navigate("/orders", { state: { placedOrderId: res.data.id } });
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, "Couldn't place your order."));
      if (err.response?.status === 409) {
        refresh();
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      dismissible={!submitting}
      title="Delivery details"
      description="We'll share these with the seller so they can deliver your order."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" form="checkout-form" loading={submitting}>
            <Lock /> Place order · {formatPrice(total)}
          </Button>
        </>
      }
    >
      <form id="checkout-form" className="form-stack" onSubmit={submit} noValidate>
        <Field label="Phone number" error={errors.phone} required>
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+251 911 234 567"
            value={form.phone}
            onChange={set("phone")}
            data-autofocus
          />
        </Field>
        <Field label="Delivery address" error={errors.address} hint="Street, building, city" required>
          <Textarea rows={3} autoComplete="street-address" value={form.address} onChange={set("address")} />
        </Field>
        <p className="checkout-note">Demo store: no payment is taken. Orders go straight to the seller.</p>
      </form>
    </Modal>
  );
}

function CartSkeleton() {
  return (
    <div className="cart-layout" aria-busy="true">
      <div className="card cart-lines">
        {[0, 1].map((i) => (
          <div key={i} className="cart-line">
            <Skeleton className="cart-line__img" />
            <div className="cart-line__info">
              <Skeleton text width="60%" />
              <Skeleton text width="30%" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton height={260} radius="var(--radius-lg)" />
    </div>
  );
}

export default function Cart() {
  const { items, summary, count, loading, updateQuantity, removeItem } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const firstLoad = loading && items.length === 0;

  return (
    <div className="container">
      <PageHeader
        eyebrow="Cart"
        title="Your cart"
        description={count > 0 ? `${count} item${count === 1 ? "" : "s"} ready for checkout.` : undefined}
      />

      {firstLoad ? (
        <CartSkeleton />
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            action={<Button to="/shop">Start shopping</Button>}
          >
            Browse the shop and add something you like. It'll wait for you here.
          </EmptyState>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="card cart-lines" aria-label="Cart items">
            <ul className="stagger">
              {items.map((item, i) => {
                const { product } = item;
                return (
                  <li key={item.id} className="cart-line" style={{ "--i": i }}>
                    <Link to={`/products/${product.id}`} className="cart-line__img">
                      <ProductImage src={product.main_image} alt={product.name} />
                    </Link>
                    <div className="cart-line__info">
                      <Link to={`/products/${product.id}`} className="cart-line__name">{product.name}</Link>
                      <p className="cart-line__unit">{formatPrice(product.price)} each</p>
                      {product.stock <= LOW_STOCK && (
                        <p className="cart-line__warn">Only {product.stock} left</p>
                      )}
                    </div>
                    <div className="cart-line__controls">
                      <Stepper
                        value={item.quantity}
                        min={1}
                        max={product.stock}
                        onChange={(q) => updateQuantity(item.id, q)}
                        label={`Quantity for ${product.name}`}
                      />
                      <span className="cart-line__total">{formatPrice(product.price * item.quantity)}</span>
                      <Button
                        variant="danger-ghost"
                        size="sm"
                        iconOnly
                        aria-label={`Remove ${product.name}`}
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link to="/shop" className="cart-lines__back">
              <ArrowLeft /> Continue shopping
            </Link>
          </section>

          <aside className="card card--pad summary" aria-label="Order summary">
            <h2 className="summary__title">Order summary</h2>
            <dl className="summary__rows">
              <div><dt>Subtotal</dt><dd>{formatPrice(summary.subtotal)}</dd></div>
              <div><dt>Shipping</dt><dd>{Number(summary.shipping) > 0 ? formatPrice(summary.shipping) : "Free"}</dd></div>
              <div><dt>Tax</dt><dd>{formatPrice(summary.tax)}</dd></div>
              <div className="summary__total"><dt>Total</dt><dd>{formatPrice(summary.total)}</dd></div>
            </dl>
            <Button size="lg" block onClick={() => setCheckoutOpen(true)} disabled={loading}>
              <Lock /> Checkout
            </Button>
            <p className="summary__note">Shipping and tax are set by each seller.</p>
          </aside>
        </div>
      )}

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} total={summary.total} />
    </div>
  );
}
