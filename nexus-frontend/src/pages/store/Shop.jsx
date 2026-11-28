import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { PackageSearch, X } from "lucide-react";
import ProductCard, { ProductGrid } from "../../components/product/ProductCard";
import { Button, EmptyState, PageHeader, Select } from "../../components/ui";
import useQuery from "../../hooks/useQuery";
import { getErrorMessage } from "../../lib/errors";
import "./store.css";

const SORTS = [
  { value: "-created_at", label: "Newest" },
  { value: "price", label: "Price: low to high" },
  { value: "-price", label: "Price: high to low" },
  { value: "name", label: "Name: A–Z" },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "-created_at";
  const inStock = params.get("in_stock") === "1";

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setParams(next, { replace: true });
  };

  const productsUrl = useMemo(() => {
    const qs = new URLSearchParams({ ordering: sort });
    if (q) qs.set("search", q);
    if (category) qs.set("category_name", category);
    if (inStock) qs.set("in_stock", "true");
    return `/products/?${qs}`;
  }, [q, category, sort, inStock]);

  const { results, count, next, loading, loadingMore, loadMore, error, reload } = useQuery(productsUrl);
  const { data: categories } = useQuery("/categories/public/");

  const hasFilters = Boolean(q || category || inStock);
  const title = category || "All products";

  return (
    <div className="container">
      <PageHeader
        eyebrow="Shop"
        title={title}
        description={
          q ? (
            <>Results for “<strong>{q}</strong>”{count !== undefined && ` · ${count} found`}</>
          ) : (
            "Curated gear from independent sellers. Free returns, fast delivery."
          )
        }
      />

      <div className="shop-toolbar">
        <div className="chips" role="group" aria-label="Filter by category">
          <button type="button" className="chip" aria-pressed={!category} onClick={() => update({ category: "" })}>
            All
          </button>
          {(categories || []).map((c) => (
            <button
              key={c.name}
              type="button"
              className="chip"
              aria-pressed={category === c.name}
              onClick={() => update({ category: category === c.name ? "" : c.name })}
            >
              {c.icon && <span aria-hidden="true">{c.icon}</span>}
              {c.name}
              <span className="chip__count">{c.product_count}</span>
            </button>
          ))}
        </div>

        <div className="shop-toolbar__right">
          <label className="switch">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => update({ in_stock: e.target.checked ? "1" : "" })}
            />
            <span className="switch__track" aria-hidden="true" />
            In stock only
          </label>
          <Select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => update({ sort: e.target.value === "-created_at" ? "" : e.target.value })}
            className="shop-toolbar__sort"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
        </div>
      </div>

      {hasFilters && (
        <div className="active-filters">
          {q && (
            <button type="button" className="chip chip--removable" onClick={() => update({ q: "" })}>
              Search: {q} <X aria-label="Remove" />
            </button>
          )}
          {category && (
            <button type="button" className="chip chip--removable" onClick={() => update({ category: "" })}>
              {category} <X aria-label="Remove" />
            </button>
          )}
          {inStock && (
            <button type="button" className="chip chip--removable" onClick={() => update({ in_stock: "" })}>
              In stock <X aria-label="Remove" />
            </button>
          )}
          <button type="button" className="link-btn" onClick={() => setParams({}, { replace: true })}>
            Clear all
          </button>
        </div>
      )}

      {error ? (
        <EmptyState
          icon={PackageSearch}
          title="Couldn't load products"
          action={<Button variant="secondary" onClick={reload}>Try again</Button>}
        >
          {getErrorMessage(error)}
        </EmptyState>
      ) : !loading && results?.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title={hasFilters ? "No matches" : "No products yet"}
          action={
            hasFilters && (
              <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </Button>
            )
          }
        >
          {hasFilters
            ? "Try a different search or remove a filter."
            : "Sellers haven't listed anything yet. Check back soon."}
        </EmptyState>
      ) : (
        <>
          <ProductGrid loading={loading}>
            {results?.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </ProductGrid>

          {next && (
            <div className="load-more">
              <Button variant="secondary" size="lg" onClick={loadMore} loading={loadingMore}>
                Load more
              </Button>
              <p className="text-muted">Showing {results.length} of {count}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
