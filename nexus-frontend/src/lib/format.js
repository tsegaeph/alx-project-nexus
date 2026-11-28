const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatPrice = (value) => currency.format(Number(value) || 0);

export const formatDate = (value, opts = { month: "short", day: "numeric", year: "numeric" }) =>
  value ? new Date(value).toLocaleDateString(undefined, opts) : "";

export const cx = (...classes) => classes.filter(Boolean).join(" ");

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
