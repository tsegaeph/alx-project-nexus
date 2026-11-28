import { Outlet, useLocation } from "react-router-dom";
import StoreFooter from "./StoreFooter";
import StoreHeader from "./StoreHeader";
import "./layout.css";

export default function StoreLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <StoreHeader />
      <main id="main" key={pathname} className="store-main page-enter" tabIndex={-1}>
        <Outlet />
      </main>
      <StoreFooter />
    </>
  );
}
