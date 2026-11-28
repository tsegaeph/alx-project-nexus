import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../api/axios";
import { getErrorMessage } from "../lib/errors";
import { useAuth } from "./auth-context";
import { CartContext } from "./cart-context";

const PENDING_KEY = "nexus-pending-cart-add";
const EMPTY_SUMMARY = { subtotal: "0", shipping: "0", tax: "0", total: "0", item_count: 0 };

export default function CartProvider({ children }) {
  const { isCustomer, isSeller } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [bumpKey, setBumpKey] = useState(0); // changes on add, to animate the badge
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    if (!isCustomer) return;
    const id = ++requestId.current;
    setLoading(true);
    try {
      const [cartRes, summaryRes] = await Promise.all([api.get("/cart/"), api.get("/cart/summary/")]);
      if (id !== requestId.current) return;
      setItems(cartRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      if (id === requestId.current) toast.error(getErrorMessage(err, "Couldn't load your cart."));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [isCustomer]);

  // Load on sign-in, clear on sign-out (derived from auth state, keyed by role).
  const [loadedFor, setLoadedFor] = useState(null);
  if (loadedFor !== isCustomer) {
    setLoadedFor(isCustomer);
    if (!isCustomer) {
      setItems([]);
      setSummary(EMPTY_SUMMARY);
    }
  }
  useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = useCallback(
    async (product, quantity = 1) => {
      if (isSeller) {
        toast.error("Seller accounts can't place orders. Sign in as a customer to shop.");
        return false;
      }
      if (!isCustomer) {
        sessionStorage.setItem(PENDING_KEY, JSON.stringify({ id: product.id, name: product.name, quantity }));
        toast("Sign in to add items to your cart.", { icon: "🛒" });
        navigate("/auth", { state: { from: location } });
        return false;
      }
      try {
        await api.post("/cart/", { product_id: product.id, quantity });
        setBumpKey((k) => k + 1);
        toast.success(`${product.name} added to cart`);
        refresh();
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err, "Couldn't add that item."));
        return false;
      }
    },
    [isCustomer, isSeller, navigate, location, refresh]
  );

  // Finish an "add to cart" that was interrupted by the sign-in screen.
  useEffect(() => {
    if (!isCustomer) return;
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    sessionStorage.removeItem(PENDING_KEY);
    try {
      const pending = JSON.parse(raw);
      addItem({ id: pending.id, name: pending.name }, pending.quantity || 1);
    } catch {
      /* ignore malformed entry */
    }
  }, [isCustomer, addItem]);

  const updateQuantity = useCallback(
    async (itemId, quantity) => {
      const previous = items;
      setItems((list) => list.map((it) => (it.id === itemId ? { ...it, quantity } : it)));
      try {
        await api.patch(`/cart/${itemId}/`, { quantity });
        refresh();
      } catch (err) {
        setItems(previous);
        toast.error(getErrorMessage(err, "Couldn't update quantity."));
      }
    },
    [items, refresh]
  );

  const removeItem = useCallback(
    async (itemId) => {
      const previous = items;
      setItems((list) => list.filter((it) => it.id !== itemId));
      try {
        await api.delete(`/cart/${itemId}/`);
        refresh();
      } catch (err) {
        setItems(previous);
        toast.error(getErrorMessage(err, "Couldn't remove that item."));
      }
    },
    [items, refresh]
  );

  const value = useMemo(
    () => ({
      items,
      summary,
      count: summary.item_count || 0,
      loading,
      bumpKey,
      refresh,
      addItem,
      updateQuantity,
      removeItem,
    }),
    [items, summary, loading, bumpKey, refresh, addItem, updateQuantity, removeItem]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
