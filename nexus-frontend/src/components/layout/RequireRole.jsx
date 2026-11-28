import { Navigate, useLocation } from "react-router-dom";
import { toast } from "react-hot-toast";
import { homeFor, useAuth } from "../../context/auth-context";

/** Gate a route by role ("customer" | "seller"). Sends guests to sign in, then back. */
export default function RequireRole({ role, children }) {
  const { user, isSeller } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }
  const actual = isSeller ? "seller" : "customer";
  if (role && role !== actual) {
    toast.error(role === "seller" ? "That page is for seller accounts." : "That page is for customer accounts.", {
      id: "wrong-role",
    });
    return <Navigate to={homeFor(user)} replace />;
  }
  return children;
}
