import { Badge } from "../ui";

export const LOW_STOCK = 5;

export default function StockBadge({ stock, showInStock = false }) {
  if (stock <= 0) return <Badge tone="danger">Out of stock</Badge>;
  if (stock <= LOW_STOCK) return <Badge tone="warning" dot>Only {stock} left</Badge>;
  return showInStock ? <Badge tone="success" dot>In stock</Badge> : null;
}
