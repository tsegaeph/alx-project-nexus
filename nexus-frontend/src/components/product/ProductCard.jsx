import { useState } from "react";
import { Link } from "react-router-dom";
import { ImageOff, Plus } from "lucide-react";
import { useAuth } from "../../context/auth-context";
import { useCart } from "../../context/cart-context";
import { formatPrice } from "../../lib/format";
import { Button } from "../ui";
import StockBadge from "./StockBadge";
import "./product.css";

export function ProductImage({ src, alt, className }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`product-img product-img--empty ${className || ""}`} role="img" aria-label={alt}>
        <ImageOff aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      className={`product-img ${className || ""}`}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export default function ProductCard({ product, index = 0 }) {
  const { addItem } = useCart();
  const { isSeller } = useAuth();
  const [adding, setAdding] = useState(false);
  const outOfStock = product.stock <= 0;

  const add = async (e) => {
    e.preventDefault();
    setAdding(true);
    await addItem(product);
    setAdding(false);
  };

  return (
    <article className="product-card" style={{ "--i": index }}>
      <Link to={`/products/${product.id}`} className="product-card__link">
        <div className="product-card__media">
          <ProductImage src={product.main_image} alt={product.name} />
          <div className="product-card__badges">
            <StockBadge stock={product.stock} />
          </div>
        </div>
        <div className="product-card__body">
          {product.category?.name && <p className="product-card__category">{product.category.name}</p>}
          <h3 className="product-card__title">{product.name}</h3>
          {product.short_description && <p className="product-card__desc">{product.short_description}</p>}
        </div>
      </Link>
      <div className="product-card__footer">
        <span className="product-card__price">{formatPrice(product.price)}</span>
        {!isSeller && (
          <Button
            size="sm"
            variant={outOfStock ? "secondary" : "soft"}
            onClick={add}
            loading={adding}
            disabled={outOfStock}
            aria-label={outOfStock ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
          >
            {outOfStock ? "Sold out" : (<><Plus /> Add</>)}
          </Button>
        )}
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card product-card--skeleton" aria-hidden="true">
      <span className="skeleton product-card__media" />
      <div className="product-card__body">
        <span className="skeleton skeleton--text" style={{ width: "35%" }} />
        <span className="skeleton skeleton--text" style={{ width: "80%", height: "1.1em" }} />
        <span className="skeleton skeleton--text" style={{ width: "95%" }} />
      </div>
      <div className="product-card__footer">
        <span className="skeleton" style={{ width: 64, height: 22 }} />
        <span className="skeleton" style={{ width: 72, height: 34 }} />
      </div>
    </div>
  );
}

export function ProductGrid({ children, loading, skeletonCount = 8 }) {
  return (
    <div className="product-grid stagger" aria-busy={loading || undefined}>
      {loading ? Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />) : children}
    </div>
  );
}
