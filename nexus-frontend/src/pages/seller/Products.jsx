import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ProductImage } from "../../components/product/ProductCard";
import { Badge, Button, ConfirmDialog, EmptyState, Input, PageHeader, Select, Skeleton } from "../../components/ui";
import api from "../../api/axios";
import useDebounced from "../../hooks/useDebounced";
import useQuery from "../../hooks/useQuery";
import { getErrorMessage } from "../../lib/errors";
import { formatDate, formatPrice } from "../../lib/format";
import "./seller.css";

const STOCK_FILTERS = [
  { value: "", label: "All" },
  { value: "true", label: "In stock" },
  { value: "false", label: "Out of stock" },
];

function StockCell({ stock }) {
  if (stock <= 0) return <Badge tone="danger">Out of stock</Badge>;
  if (stock <= 5) return <Badge tone="warning" dot>{stock} left</Badge>;
  return <Badge tone="success" dot>{stock} in stock</Badge>;
}

export default function Products() {
  const [search, setSearch] = useState("");
  const [stock, setStock] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [removed, setRemoved] = useState(() => new Set());
  const debounced = useDebounced(search.trim());

  const url = useMemo(() => {
    const qs = new URLSearchParams({ ordering });
    if (debounced) qs.set("search", debounced);
    if (stock) qs.set("in_stock", stock);
    return `/products/my/?${qs}`;
  }, [debounced, stock, ordering]);

  const { results, count, next, loading, loadingMore, loadMore, error, reload } = useQuery(url);
  const rows = (results || []).filter((p) => !removed.has(p.id));
  const filtered = Boolean(debounced || stock);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/products/${toDelete.id}/`);
      setRemoved((s) => new Set(s).add(toDelete.id));
      toast.success(`“${toDelete.name}” deleted`);
      setToDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't delete the product."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description={count !== undefined ? `${count - removed.size} product${count - removed.size === 1 ? "" : "s"} in your store.` : "Manage your listings."}
        actions={<Button to="/seller/products/new"><Plus /> Add product</Button>}
      />

      <div className="toolbar">
        <div className="input-group input-group--icon toolbar__search">
          <span className="input-group__icon"><Search /></span>
          <Input
            type="search"
            placeholder="Search your products…"
            aria-label="Search your products"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="segmented" role="radiogroup" aria-label="Filter by stock">
          {STOCK_FILTERS.map((f) => (
            <button key={f.value} type="button" role="radio" aria-checked={stock === f.value}
              className="segmented__item" onClick={() => setStock(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
        <Select aria-label="Sort" value={ordering} onChange={(e) => setOrdering(e.target.value)} className="toolbar__sort">
          <option value="-created_at">Newest</option>
          <option value="name">Name</option>
          <option value="price">Price: low to high</option>
          <option value="-price">Price: high to low</option>
          <option value="stock">Stock: lowest first</option>
        </Select>
      </div>

      <div className="card table-card">
        {error ? (
          <EmptyState icon={Package} title="Couldn't load products" action={<Button variant="secondary" onClick={reload}>Try again</Button>}>
            {getErrorMessage(error)}
          </EmptyState>
        ) : loading ? (
          <div className="table-skeleton">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="table-skeleton__row">
                <Skeleton width={48} height={48} radius="var(--radius-sm)" />
                <Skeleton text width="40%" />
                <Skeleton text width="15%" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          filtered ? (
            <EmptyState icon={Search} title="No matching products"
              action={<Button variant="secondary" onClick={() => { setSearch(""); setStock(""); }}>Clear filters</Button>}>
              Try another search term or filter.
            </EmptyState>
          ) : (
            <EmptyState icon={Package} title="No products yet" action={<Button to="/seller/products/new"><Plus /> Add your first product</Button>}>
              Products you add appear here and in the public shop.
            </EmptyState>
          )
        ) : (
          <div className="table-wrap">
            <table className="table table--stack">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Price</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Added</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="stagger">
                {rows.map((p, i) => (
                  <tr key={p.id} style={{ "--i": i }}>
                    <td data-label="Product">
                      <div className="product-cell">
                        <span className="product-cell__thumb"><ProductImage src={p.main_image} alt="" /></span>
                        <span className="product-cell__text">
                          <Link to={`/products/${p.id}`} target="_blank" className="product-cell__name">{p.name}</Link>
                          <span className="text-muted">{p.category?.name}</span>
                        </span>
                      </div>
                    </td>
                    <td data-label="Price" className="num">{formatPrice(p.price)}</td>
                    <td data-label="Stock"><StockCell stock={p.stock} /></td>
                    <td data-label="Added" className="text-muted">{formatDate(p.created_at)}</td>
                    <td className="actions-cell">
                      <Button variant="ghost" size="sm" iconOnly to={`/seller/products/${p.id}/edit`} aria-label={`Edit ${p.name}`} title="Edit">
                        <Pencil />
                      </Button>
                      <Button variant="danger-ghost" size="sm" iconOnly onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`} title="Delete">
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {next && (
        <div className="load-more">
          <Button variant="secondary" onClick={loadMore} loading={loadingMore}>Load more</Button>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        tone="danger"
        title="Delete this product?"
        description={toDelete && `“${toDelete.name}” will be removed from your store and the shop. This can't be undone.`}
        confirmLabel="Delete product"
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
