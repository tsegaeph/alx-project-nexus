/** Overall order status derived from per-item delivery flags. */
export function orderStatus(order) {
  const items = order.items || [];
  const delivered = items.filter((i) => i.delivered).length;
  if (order.status === "cancelled") return { tone: "danger", label: "Cancelled" };
  if (items.length && delivered === items.length) return { tone: "success", label: "Delivered" };
  if (delivered > 0) return { tone: "primary", label: `Partly delivered (${delivered}/${items.length})` };
  return { tone: "warning", label: "Processing" };
}
