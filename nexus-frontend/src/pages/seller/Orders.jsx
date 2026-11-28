import { useState } from "react";
import { toast } from "react-hot-toast";
import { CheckCircle2, ClipboardList, MapPin, Phone, User } from "lucide-react";
import { ProductImage } from "../../components/product/ProductCard";
import { Badge, Button, ConfirmDialog, EmptyState, PageHeader, Skeleton } from "../../components/ui";
import api from "../../api/axios";
import useQuery from "../../hooks/useQuery";
import { getErrorMessage } from "../../lib/errors";
import { formatDateTime, formatPrice } from "../../lib/format";
import "./seller.css";

const FILTERS = [
  { value: "todo", label: "To deliver" },
  { value: "done", label: "Delivered" },
  { value: "all", label: "All" },
];

const isDelivered = (order) => order.items.every((i) => i.delivered);

export default function SellerOrders() {
  const { data, loading, error, reload } = useQuery("/orders/my/");
  const [filter, setFilter] = useState("todo");
  const [overrides, setOverrides] = useState({}); // orderId -> updated order
  const [toDeliver, setToDeliver] = useState(null);
  const [saving, setSaving] = useState(false);

  const orders = (data || []).map((o) => overrides[o.id] || o);
  const counts = {
    todo: orders.filter((o) => !isDelivered(o)).length,
    done: orders.filter(isDelivered).length,
    all: orders.length,
  };
  const visible = orders.filter((o) => (filter === "all" ? true : filter === "done" ? isDelivered(o) : !isDelivered(o)));

  const markDelivered = async () => {
    setSaving(true);
    try {
      const res = await api.patch(`/orders/${toDeliver.id}/mark_delivered/`);
      setOverrides((o) => ({ ...o, [toDeliver.id]: res.data }));
      toast.success(`Order #${toDeliver.id} marked as delivered`);
      setToDeliver(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't update the order."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Sales" title="Orders" description="Orders that include your products. Mark them delivered to record income." />

      <div className="toolbar">
        <div className="segmented" role="radiogroup" aria-label="Filter orders">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" role="radio" aria-checked={filter === f.value}
              className="segmented__item" onClick={() => setFilter(f.value)}>
              {f.label} <span className="segmented__count">{counts[f.value]}</span>
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="card">
          <EmptyState icon={ClipboardList} title="Couldn't load orders" action={<Button variant="secondary" onClick={reload}>Try again</Button>}>
            {getErrorMessage(error)}
          </EmptyState>
        </div>
      ) : loading ? (
        <div className="seller-orders">{[0, 1].map((i) => <Skeleton key={i} height={200} radius="var(--radius-lg)" />)}</div>
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={filter === "todo" ? CheckCircle2 : ClipboardList}
            title={filter === "todo" && orders.length ? "All caught up!" : "No orders here"}
          >
            {filter === "todo" && orders.length
              ? "Every order has been delivered. Nice work."
              : "When customers buy your products, their orders show up here."}
          </EmptyState>
        </div>
      ) : (
        <div className="seller-orders stagger">
          {visible.map((order, i) => {
            const delivered = isDelivered(order);
            return (
              <article key={order.id} className="card seller-order" style={{ "--i": i }}>
                <header className="seller-order__head">
                  <div>
                    <h2 className="seller-order__title">Order #{order.id}</h2>
                    <p className="text-muted">{formatDateTime(order.created_at)}</p>
                  </div>
                  <Badge tone={delivered ? "success" : "warning"} dot>{delivered ? "Delivered" : "To deliver"}</Badge>
                </header>

                <div className="seller-order__body">
                  <div className="seller-order__customer">
                    <p className="seller-order__label">Deliver to</p>
                    <p><User /> {order.customer_full_name || order.customer_name}</p>
                    <p><Phone /> <a href={`tel:${order.phone}`}>{order.phone}</a></p>
                    <p><MapPin /> <span>{order.address}</span></p>
                  </div>

                  <div className="seller-order__items">
                    <p className="seller-order__label">Your items</p>
                    <ul>
                      {order.items.map((item) => (
                        <li key={item.id}>
                          <span className="seller-order__thumb"><ProductImage src={item.product.main_image} alt="" /></span>
                          <span className="seller-order__name">{item.product.name}</span>
                          <span className="text-muted">× {item.quantity}</span>
                          <span className="num">{formatPrice(item.price * item.quantity)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <footer className="seller-order__foot">
                  <span>
                    Your share <strong>{formatPrice(order.seller_total)}</strong>
                    <span className="text-muted"> · {order.total_items} item{order.total_items === 1 ? "" : "s"}</span>
                  </span>
                  {!delivered && (
                    <Button onClick={() => setToDeliver(order)}>
                      <CheckCircle2 /> Mark as delivered
                    </Button>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDeliver)}
        title={toDeliver ? `Mark order #${toDeliver.id} as delivered?` : ""}
        description="Your items in this order will be marked delivered and the income added to your dashboard."
        confirmLabel="Mark delivered"
        loading={saving}
        onCancel={() => setToDeliver(null)}
        onConfirm={markDelivered}
      />
    </>
  );
}
