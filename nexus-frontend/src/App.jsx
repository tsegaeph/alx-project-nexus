import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import PageLoader from "./components/layout/PageLoader";
import RequireRole from "./components/layout/RequireRole";
import ScrollToTop from "./components/layout/ScrollToTop";
import SellerLayout from "./components/layout/SellerLayout";
import StoreLayout from "./components/layout/StoreLayout";

// Route-level code splitting: customers never download the seller dashboard (and chart.js).
const Landing = lazy(() => import("./pages/landing/Landing"));
const Auth = lazy(() => import("./pages/auth/Auth"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Privacy = lazy(() => import("./pages/legal/Legal").then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import("./pages/legal/Legal").then((m) => ({ default: m.Terms })));
const Shop = lazy(() => import("./pages/store/Shop"));
const ProductDetail = lazy(() => import("./pages/store/ProductDetail"));
const Cart = lazy(() => import("./pages/store/Cart"));
const Orders = lazy(() => import("./pages/store/Orders"));
const SellerDashboard = lazy(() => import("./pages/seller/Dashboard"));
const SellerProducts = lazy(() => import("./pages/seller/Products"));
const NewProduct = lazy(() => import("./pages/seller/ProductForm").then((m) => ({ default: m.NewProduct })));
const EditProduct = lazy(() => import("./pages/seller/ProductForm").then((m) => ({ default: m.EditProduct })));
const Categories = lazy(() => import("./pages/seller/Categories"));
const SellerOrders = lazy(() => import("./pages/seller/Orders"));

// Dev-only design system preview (tree-shaken out of production builds)
const Styleguide = import.meta.env.DEV ? lazy(() => import("./pages/dev/Styleguide")) : null;

const customer = (el) => <RequireRole role="customer">{el}</RequireRole>;

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route index element={<Landing />} />
            <Route path="shop" element={<Shop />} />
            <Route path="products/:id" element={<ProductDetail />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="cart" element={customer(<Cart />)} />
            <Route path="orders" element={customer(<Orders />)} />
            {Styleguide && <Route path="styleguide" element={<Styleguide />} />}
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="auth" element={<Auth />} />

          <Route
            path="seller"
            element={
              <RequireRole role="seller">
                <SellerLayout />
              </RequireRole>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<SellerDashboard />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="products/new" element={<NewProduct />} />
            <Route path="products/:id/edit" element={<EditProduct />} />
            <Route path="categories" element={<Categories />} />
            <Route path="orders" element={<SellerOrders />} />
          </Route>

          {/* Old URLs */}
          <Route path="customer/dashboard" element={<Navigate to="/shop" replace />} />
          <Route path="customer/cart" element={<Navigate to="/cart" replace />} />
          <Route path="customer/profile" element={<Navigate to="/orders" replace />} />
          <Route path="seller/add-product" element={<Navigate to="/seller/products/new" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
