import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../api/axios";
import { AuthContext } from "./auth-context";

const KEYS = { access: "token", refresh: "refresh_token", role: "role", user: "user" };

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.user)) || null;
  } catch {
    return null;
  }
}

function persist(user, access, refresh) {
  localStorage.setItem(KEYS.access, access);
  localStorage.setItem(KEYS.refresh, refresh);
  localStorage.setItem(KEYS.role, user.is_seller ? "seller" : "customer");
  localStorage.setItem(KEYS.user, JSON.stringify(user));
}

function clearStorage() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

export default function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => (localStorage.getItem(KEYS.access) ? readUser() : null));

  // Refresh the cached profile in the background (also validates the token).
  useEffect(() => {
    if (!localStorage.getItem(KEYS.access)) return;
    api
      .get("/me/")
      .then((res) => {
        setUser(res.data);
        localStorage.setItem(KEYS.user, JSON.stringify(res.data));
      })
      .catch(() => {
        /* 401s are handled by the token-expired event below */
      });
  }, []);

  const logout = useCallback(
    ({ silent = false } = {}) => {
      clearStorage();
      setUser(null);
      if (!silent) toast.success("You've been signed out.");
      navigate("/");
    },
    [navigate]
  );

  useEffect(() => {
    const onExpired = () => {
      clearStorage();
      setUser(null);
      toast.error("Your session expired. Please sign in again.");
      navigate("/auth");
    };
    window.addEventListener("token-expired", onExpired);
    return () => window.removeEventListener("token-expired", onExpired);
  }, [navigate]);

  const login = useCallback(async (email, password) => {
    const res = await api.post("/login/", { email, password });
    persist(res.data.user, res.data.access, res.data.refresh);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const googleLogin = useCallback(async (credential, role = "customer") => {
    const res = await api.post("/auth/google/", { credential, role });
    persist(res.data.user, res.data.access, res.data.refresh);
    setUser(res.data.user);
    return { user: res.data.user, created: Boolean(res.data.created) };
  }, []);

  const signup = useCallback(
    async (data) => {
      await api.post("/register/", data);
      return login(data.email, data.password);
    },
    [login]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isSeller: Boolean(user?.is_seller),
      isCustomer: Boolean(user && !user.is_seller),
      login,
      googleLogin,
      signup,
      logout,
    }),
    [user, login, googleLogin, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
