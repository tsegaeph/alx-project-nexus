import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, LogIn, LogOut, Menu as MenuIcon, Package, ShoppingBag, Store, User, X,
} from "lucide-react";
import { useAuth } from "../../context/auth-context";
import { useCart } from "../../context/cart-context";
import { Button, Drawer, Menu, ThemeToggle } from "../ui";
import Logo from "./Logo";
import SearchBox from "./SearchBox";

function CartButton() {
  const { count, bumpKey } = useCart();
  return (
    <Link to="/cart" className="btn btn--ghost btn--icon header__cart" aria-label={`Cart, ${count} items`}>
      <ShoppingBag />
      {count > 0 && (
        <span key={bumpKey} className="header__badge" aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

function initials(user) {
  const source = user?.full_name || user?.username || "?";
  return source
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function StoreHeader() {
  const { user, isAuthenticated, isSeller, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile drawer whenever the route changes.
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setDrawerOpen(false);
  }

  const close = () => setDrawerOpen(false);

  return (
    <header className={`header${scrolled ? " header--scrolled" : ""}`}>
      <div className="container header__inner">
        <Logo />

        <nav className="header__nav" aria-label="Main">
          <NavLink to="/shop" className="header__link">Shop</NavLink>
        </nav>

        <div className="header__search">
          <SearchBox />
        </div>

        <div className="header__actions">
          <ThemeToggle className="hide-mobile" />
          {!isSeller && <CartButton />}

          {isAuthenticated ? (
            <Menu
              className="hide-mobile"
              trigger={(props) => (
                <button type="button" className="avatar-btn" aria-label="Account menu" {...props}>
                  <span className="avatar">{initials(user)}</span>
                </button>
              )}
            >
              <div className="menu__header">
                <div className="menu__name">{user.full_name || user.username}</div>
                <div className="menu__email">{user.email}</div>
              </div>
              {isSeller ? (
                <Link role="menuitem" to="/seller/dashboard" className="menu__item">
                  <LayoutDashboard /> Seller dashboard
                </Link>
              ) : (
                <Link role="menuitem" to="/orders" className="menu__item">
                  <Package /> My orders
                </Link>
              )}
              <button role="menuitem" type="button" className="menu__item menu__item--danger" onClick={() => logout()}>
                <LogOut /> Sign out
              </button>
            </Menu>
          ) : (
            <div className="header__auth hide-mobile">
              <Button variant="ghost" to="/auth">Sign in</Button>
              <Button to="/auth?mode=signup">Get started</Button>
            </div>
          )}

          <Button
            variant="ghost"
            iconOnly
            className="show-mobile"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon />
          </Button>
        </div>
      </div>

      <Drawer open={drawerOpen} onClose={close} side="right" label="Menu">
        <div className="mobile-nav">
          <div className="mobile-nav__top">
            <Logo onClick={close} />
            <Button variant="ghost" iconOnly aria-label="Close menu" onClick={close}>
              <X />
            </Button>
          </div>

          <SearchBox onSubmitted={close} />

          {isAuthenticated && (
            <div className="mobile-nav__user">
              <span className="avatar">{initials(user)}</span>
              <div>
                <div className="menu__name">{user.full_name || user.username}</div>
                <div className="menu__email">{user.email}</div>
              </div>
            </div>
          )}

          <nav className="mobile-nav__links" aria-label="Mobile">
            <NavLink to="/shop" className="mobile-nav__link"><Store /> Shop</NavLink>
            {isSeller && (
              <NavLink to="/seller/dashboard" className="mobile-nav__link"><LayoutDashboard /> Seller dashboard</NavLink>
            )}
            {isAuthenticated && !isSeller && (
              <>
                <NavLink to="/cart" className="mobile-nav__link"><ShoppingBag /> Cart</NavLink>
                <NavLink to="/orders" className="mobile-nav__link"><Package /> My orders</NavLink>
              </>
            )}
          </nav>

          <div className="mobile-nav__footer">
            <div className="mobile-nav__theme">
              <span>Appearance</span>
              <ThemeToggle />
            </div>
            {isAuthenticated ? (
              <Button variant="danger-ghost" block onClick={() => logout()}>
                <LogOut /> Sign out
              </Button>
            ) : (
              <>
                <Button block to="/auth?mode=signup"><User /> Create account</Button>
                <Button variant="secondary" block to="/auth"><LogIn /> Sign in</Button>
              </>
            )}
          </div>
        </div>
      </Drawer>
    </header>
  );
}
