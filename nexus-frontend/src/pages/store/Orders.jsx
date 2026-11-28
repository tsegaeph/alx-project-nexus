import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, MapPin, Package, X } from "lucide-react";
import { ProductImage } from "../../components/product/ProductCard";
import { Badge, Button, EmptyState, PageHeader, Skeleton } from "../../components/ui";
import useQuery from "../../hooks/useQuery";
import { getErrorMessage } from "../../lib/errors";
import { formatDate, formatPrice } from "../../lib/format";
import { orderStatus } from "../../lib/orders";
import "./store.css";

function OrderCard({ order, highlight, index }) {
  const status = orderStatus(order);
  return (
    <article className={`card order${highlight ? " order--new" : ""}`} style={{ "--i": index }}>
      <header className="order__head">
        <div className="order__meta">
          <div>
            <span className="order__label">Order</span>
            <span className="order__value">#{order.id}</span>
          </div>
          <div>
            <span className="order__label">Placed</span>
            <span className="order__value">{formatDate(order.created_at)}</span>
          </div>
          <div>
            <span className="order__label">Total</span>
            <span className="order__value">{formatPrice(order.total)}</span>
          </div>
        </div>
        <Badge tone={status.tone} dot>{status.label}</Badge>
      </header>

      <ul className="order__items">
        {order.items.map((item) => (
          <li key={item.id} className="order__item">
            <Link to={`/products/${item.product.id}`} className="order__thumb">
              <ProductImage src={item.product.main_image} alt={item.product.name} />
            </Link>
            <div className="order__item-info">
              <Link to={`/products/${item.product.id}`} className="order__item-name">{item.product.name}</Link>
              <span className="text-muted">
                {item.quantity} × {formatPrice(item.price)}
              </span>
            </div>
            <Badge tone={item.delivered ? "success" : "neutral"}>{item.delivered ? "Delivered" : "On its way"}</Badge>
          </li>
        ))}
      </ul>

      <footer className="order__foot">
        <span className="order__address"><MapPin /> {order.address}</span>
        <span className="text-muted">
          Subtotal {formatPrice(order.subtotal)} · Shipping {formatPrice(order.shipping)} · Tax {formatPrice(order.tax)}
        </span>
      </footer>
    </article>
  );
}

export default function Orders() {
  const location = useLocation();
  const navigate = useNavigate();
  const [placedId] = useState(location.state?.placedOrderId);
  const [showBanner, setShowBanner] = useState(Boolean(placedId));
  const { results, next, loading, loadingMore, loadMore, error, reload } = useQuery("/orders/");

  const dismiss = () => {
    setShowBanner(false);
    navigate(location.pathname, { replace: true, state: null });
  };

  return (
    <div className="container container--narrow">
      {showBanner && (
        <div className="success-banner" role="status">
          <span className="success-banner__icon"><CheckCircle2 /></span>
          <div>
            <strong>Order #{placedId} confirmed!</strong>
            <p>Thanks for your purchase. The seller has been notified and will deliver soon.</p>
          </div>
          <Button variant="ghost" size="sm" iconOnly aria-label="Dismiss" onClick={dismiss}><X /></Button>
        </div>
      )}

      <PageHeader eyebrow="Account" title="Your orders" description="Track deliveries and review past purchases." />

      {error ? (
        <EmptyState icon={Package} title="Couldn't load your orders" action={<Button variant="secondary" onClick={reload}>Try again</Button>}>
          {getErrorMessage(error)}
        </EmptyState>
      ) : loading ? (
        <div className="orders">
          {[0, 1].map((i) => <Skeleton key={i} height={220} radius="var(--radius-lg)" />)}
        </div>
      ) : results.length === 0 ? (
        <div className="card">
          <EmptyState icon={Package} title="No orders yet" action={<Button to="/shop">Browse products</Button>}>
            When you place an order, you can follow its delivery here.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="orders stagger">
            {results.map((order, i) => (
              <OrderCard key={order.id} order={order} index={i} highlight={showBanner && order.id === placedId} />
            ))}
          </div>
          {next && (
            <div className="load-more">
              <Button variant="secondary" onClick={loadMore} loading={loadingMore}>Load older orders</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
