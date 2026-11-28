import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronRight, PackageX, Phone, RotateCcw, ShieldCheck, ShoppingBag, Store, Truck, Zap } from "lucide-react";
import ProductCard, { ProductGrid, ProductImage } from "../../components/product/ProductCard";
import StockBadge from "../../components/product/StockBadge";
import { Button, EmptyState, Skeleton, Stepper } from "../../components/ui";
import { useAuth } from "../../context/auth-context";
import { useCart } from "../../context/cart-context";
import useQuery from "../../hooks/useQuery";
import { formatPrice } from "../../lib/format";
import "./store.css";

function Gallery({ product }) {
  const images = [
    { id: "main", url: product.main_image },
    ...(product.images || []).map((img) => ({ id: img.id, url: img.image })),
  ].filter((img) => img.url);
  const [activeId, setActiveId] = useState("main");
  const active = images.find((img) => img.id === activeId) || images[0];

  return (
    <div className="gallery">
      <div className="gallery__main">
        <ProductImage key={active?.id} src={active?.url} alt={product.name} className="gallery__img" />
      </div>
      {images.length > 1 && (
        <div className="gallery__thumbs" role="group" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              className="gallery__thumb"
              aria-pressed={img.id === active.id}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              onClick={() => setActiveId(img.id)}
            >
              <img src={img.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="pdp" aria-busy="true">
      <Skeleton className="gallery__main" />
      <div className="pdp__info">
        <Skeleton text width="25%" />
        <Skeleton height={40} width="80%" />
        <Skeleton height={32} width="30%" />
        <Skeleton text width="100%" />
        <Skeleton text width="90%" />
        <Skeleton height={50} width="100%" className="pdp__skeleton-cta" />
      </div>
    </div>
  );
}

function Related({ product }) {
  const category = product.category?.name;
  const { results, loading } = useQuery(
    category ? `/products/?category_name=${encodeURIComponent(category)}&in_stock=true` : null
  );
  const others = (results || []).filter((p) => p.id !== product.id).slice(0, 4);
  if (!loading && others.length === 0) return null;

  return (
    <section className="related" aria-labelledby="related-title">
      <div className="section-head">
        <h2 id="related-title">More in {category}</h2>
        <Link to={`/shop?category=${encodeURIComponent(category)}`} className="section-head__link">
          View all <ChevronRight />
        </Link>
      </div>
      <ProductGrid loading={loading} skeletonCount={4}>
        {others.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </ProductGrid>
    </section>
  );
}

function ProductDetailPage({ id }) {
  const navigate = useNavigate();
  const { data: product, loading, error } = useQuery(`/products/${id}/`);
  const { addItem } = useCart();
  const { isSeller } = useAuth();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(null); // "add" | "buy"

  if (error) {
    return (
      <div className="container">
        <EmptyState
          icon={PackageX}
          title={error.response?.status === 404 ? "Product not found" : "Couldn't load this product"}
          action={<Button to="/shop">Back to the shop</Button>}
        >
          It may have been removed by the seller.
        </EmptyState>
      </div>
    );
  }

  const outOfStock = product && product.stock <= 0;
  const quantity = product ? Math.min(qty, Math.max(product.stock, 1)) : qty;

  const handle = async (mode) => {
    setBusy(mode);
    const ok = await addItem(product, quantity);
    setBusy(null);
    if (ok && mode === "buy") navigate("/cart");
  };

  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/shop">Shop</Link>
        {product?.category?.name && (
          <>
            <ChevronRight aria-hidden="true" />
            <Link to={`/shop?category=${encodeURIComponent(product.category.name)}`}>{product.category.name}</Link>
          </>
        )}
        {product && (
          <>
            <ChevronRight aria-hidden="true" />
            <span aria-current="page">{product.name}</span>
          </>
        )}
      </nav>

      {loading || !product ? (
        <DetailSkeleton />
      ) : (
        <div className="pdp">
          <Gallery product={product} />

          <div className="pdp__info">
            <div className="pdp__meta">
              {product.category?.name && <span className="product-card__category">{product.category.name}</span>}
              <StockBadge stock={product.stock} showInStock />
            </div>
            <h1 className="pdp__title">{product.name}</h1>
            <p className="pdp__price">{formatPrice(product.price)}</p>
            {product.short_description && <p className="pdp__lead">{product.short_description}</p>}

            {!isSeller && (
              <div className="pdp__buy">
                {!outOfStock && (
                  <div className="pdp__qty">
                    <span className="field__label">Quantity</span>
                    <Stepper value={quantity} min={1} max={product.stock} onChange={setQty} />
                  </div>
                )}
                <div className="pdp__actions">
                  <Button size="lg" onClick={() => handle("add")} loading={busy === "add"} disabled={outOfStock || busy}>
                    <ShoppingBag /> {outOfStock ? "Out of stock" : "Add to cart"}
                  </Button>
                  {!outOfStock && (
                    <Button size="lg" variant="secondary" onClick={() => handle("buy")} loading={busy === "buy"} disabled={busy}>
                      <Zap /> Buy now
                    </Button>
                  )}
                </div>
              </div>
            )}

            <ul className="perks">
              <li><Truck /> {Number(product.shipping_fee) > 0 ? `${formatPrice(product.shipping_fee)} shipping` : "Free shipping"}</li>
              <li><RotateCcw /> 30-day returns</li>
              <li><ShieldCheck /> Secure checkout</li>
            </ul>

            <div className="seller-card">
              <span className="seller-card__icon"><Store /></span>
              <div>
                <div className="seller-card__label">Sold by</div>
                <div className="seller-card__name">{product.owner}</div>
              </div>
              {product.seller_phone && (
                <a className="btn btn--ghost btn--sm" href={`tel:${product.seller_phone}`}>
                  <Phone /> {product.seller_phone}
                </a>
              )}
            </div>

            <section className="pdp__section">
              <h2>Description</h2>
              <p className="pdp__description">{product.description || "No description provided."}</p>
            </section>

            <section className="pdp__section">
              <h2>Details</h2>
              <dl className="specs">
                {product.dimensions && (<><dt>Dimensions</dt><dd>{product.dimensions}</dd></>)}
                {product.weight && (<><dt>Weight</dt><dd>{Number(product.weight)} kg</dd></>)}
                <dt>Shipping</dt>
                <dd>{Number(product.shipping_fee) > 0 ? formatPrice(product.shipping_fee) : "Free"}</dd>
                <dt>Tax</dt>
                <dd>{Number(product.tax_rate || 0)}%</dd>
                <dt>Availability</dt>
                <dd>{outOfStock ? "Out of stock" : `${product.stock} in stock`}</dd>
              </dl>
            </section>
          </div>
        </div>
      )}

      {product && <Related product={product} />}
    </div>
  );
}

/** Re-mount per product so quantity/image state resets when moving between products. */
export default function ProductDetail() {
  const { id } = useParams();
  return <ProductDetailPage key={id} id={id} />;
}
