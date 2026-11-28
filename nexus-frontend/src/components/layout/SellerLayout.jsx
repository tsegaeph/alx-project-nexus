import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ClipboardList, ExternalLink, LayoutDashboard, LogOut, Menu as MenuIcon, Package, PlusCircle, Tags, X,
} from "lucide-react";
import { useAuth } from "../../context/auth-context";
import { Button, Drawer, ThemeToggle } from "../ui";
import Logo from "./Logo";
import "./layout.css";

const NAV = [
  { to: "/seller/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/seller/products", label: "Products", icon: Package, end: true },
  { to: "/seller/products/new", label: "Add product", icon: PlusCircle },
  { to: "/seller/categories", label: "Categories", icon: Tags },
  { to: "/seller/orders", label: "Orders", icon: ClipboardList },
];

function SidebarContent({ onNavigate, onClose }) {
  const { user, logout } = useAuth();
  return (
    <div className="sidebar">
      <div className="sidebar__top">
        <Logo to="/seller/dashboard" suffix="Seller" onClick={onNavigate} />
        {onClose && (
          <Button variant="ghost" iconOnly aria-label="Close menu" onClick={onClose}>
            <X />
          </Button>
        )}
      </div>

      <nav className="sidebar__nav" aria-label="Seller">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className="sidebar__link" onClick={onNavigate}>
            <item.icon aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__bottom">
        <a className="sidebar__link" href="/shop" target="_blank" rel="noreferrer">
          <ExternalLink aria-hidden="true" /> View storefront
        </a>
        <div className="sidebar__user">
          <span className="avatar">{(user?.full_name || user?.username || "?").slice(0, 1).toUpperCase()}</span>
          <div className="sidebar__user-text">
            <div className="menu__name">{user?.full_name || user?.username}</div>
            <div className="menu__email">{user?.email}</div>
          </div>
          <ThemeToggle />
        </div>
        <Button variant="danger-ghost" block onClick={() => logout()}>
          <LogOut /> Sign out
        </Button>
      </div>
    </div>
  );
}

export default function SellerLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const close = () => setOpen(false);

  return (
    <div className="seller-shell">
      <a href="#main" className="skip-link">Skip to content</a>

      <aside className="seller-shell__sidebar">
        <SidebarContent />
      </aside>

      <header className="seller-topbar">
        <Button variant="ghost" iconOnly aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
          <MenuIcon />
        </Button>
        <Logo to="/seller/dashboard" suffix="Seller" />
        <ThemeToggle />
      </header>

      <Drawer open={open} onClose={close} side="left" label="Seller menu">
        <SidebarContent onNavigate={close} onClose={close} />
      </Drawer>

      <main id="main" key={pathname} className="seller-shell__main page-enter" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
