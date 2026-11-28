import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  ArrowRight, BarChart3, CheckCircle2, ClipboardCheck, Layers, PackageSearch, ShieldCheck,
  ShoppingBag, Sparkles, Store, Truck,
} from "lucide-react";
import ProductCard, { ProductGrid } from "../../components/product/ProductCard";
import { Button } from "../../components/ui";
import { homeFor, useAuth } from "../../context/auth-context";
import useQuery from "../../hooks/useQuery";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../../lib/demo";
import { getErrorMessage } from "../../lib/errors";
import "./landing.css";

const SHOPPER_FEATURES = [
  { icon: PackageSearch, title: "Find it fast", text: "Search, filter by category and stock, and sort by price, all in shareable URLs." },
  { icon: ShoppingBag, title: "Honest checkout", text: "Live stock checks and totals calculated by the server, so what you see is what you pay." },
  { icon: Truck, title: "Track every order", text: "Follow each item from placed to delivered, per seller." },
];
const SELLER_FEATURES = [
  { icon: Layers, title: "Manage your catalogue", text: "Products with image galleries, categories, pricing, tax and stock in one place." },
  { icon: ClipboardCheck, title: "Fulfil orders", text: "See exactly what to ship and where, then mark items delivered." },
  { icon: BarChart3, title: "Watch revenue grow", text: "Daily, weekly and monthly income charts update as you deliver." },
];
const STACK = ["Django REST Framework", "PostgreSQL · Neon", "JWT auth", "Cloudinary", "React 19 + Vite", "Render · Vercel"];

function DemoLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(null);

  const go = async (role) => {
    setBusy(role);
    try {
      const user = await login(DEMO_ACCOUNTS[role].email, DEMO_ACCOUNTS[role].password);
      toast.success(`Signed in as the ${DEMO_ACCOUNTS[role].label.toLowerCase()}`);
      navigate(homeFor(user));
    } catch (err) {
      toast.error(getErrorMessage(err, "Demo login failed."));
      setBusy(null);
    }
  };

  return (
    <section className="demo" aria-labelledby="demo-title">
      <div className="demo__text">
        <span className="eyebrow-pill"><Sparkles /> No sign-up needed</span>
        <h2 id="demo-title">Take it for a spin</h2>
        <p>Jump in with a ready-made account. Shop as a customer, or run the store as a seller.</p>
        <p className="demo__creds">
          <code>{DEMO_ACCOUNTS.customer.email}</code> · <code>{DEMO_ACCOUNTS.seller.email}</code> · password{" "}
          <code>{DEMO_PASSWORD}</code>
        </p>
      </div>
      <div className="demo__actions">
        <button type="button" className="demo-card" onClick={() => go("customer")} disabled={Boolean(busy)}>
          <span className="demo-card__icon"><ShoppingBag /></span>
          <span className="demo-card__text">
            <strong>Explore as a shopper</strong>
            <span>Browse, add to cart, check out</span>
          </span>
          {busy === "customer" ? <span className="spinner" /> : <ArrowRight className="demo-card__arrow" />}
        </button>
        <button type="button" className="demo-card" onClick={() => go("seller")} disabled={Boolean(busy)}>
          <span className="demo-card__icon demo-card__icon--seller"><Store /></span>
          <span className="demo-card__text">
            <strong>Explore as a seller</strong>
            <span>Dashboard, products, orders</span>
          </span>
          {busy === "seller" ? <span className="spinner" /> : <ArrowRight className="demo-card__arrow" />}
        </button>
      </div>
    </section>
  );
}

export default function Landing() {
  const { isAuthenticated, isSeller } = useAuth();
  const { results: products, loading } = useQuery("/products/?ordering=-created_at&in_stock=true");
  const { data: categories } = useQuery("/categories/public/");
  const featured = (products || []).slice(0, 4);

  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow-pill animate-fade-up"><span className="dot-live" /> Multi-vendor marketplace</span>
            <h1 className="hero__title animate-fade-up delay-1">
              Everyday gear from <span className="text-gradient">independent sellers.</span>
            </h1>
            <p className="hero__lead animate-fade-up delay-2">
              Nexus is a full-stack store where anyone can shop curated products or open their own shop,
              with real-time stock, honest checkout and a seller dashboard built in.
            </p>
            <div className="hero__ctas animate-fade-up delay-3">
              <Button size="lg" to="/shop">Start shopping <ArrowRight /></Button>
              {isSeller ? (
                <Button size="lg" variant="secondary" to="/seller/dashboard"><Store /> Seller dashboard</Button>
              ) : !isAuthenticated ? (
                <Button size="lg" variant="secondary" to="/auth?mode=signup&role=seller"><Store /> Sell on Nexus</Button>
              ) : null}
            </div>
            <ul className="hero__trust animate-fade-up delay-4">
              <li><ShieldCheck /> Secure JWT sign-in</li>
              <li><CheckCircle2 /> Live stock</li>
              <li><BarChart3 /> Seller analytics</li>
            </ul>
          </div>

          <div className="hero__visual" aria-hidden="true">
            <div className="hero__image-wrap">
              <img src="/images/hero.jpg" alt="" className="hero__image" fetchPriority="high" />
            </div>
            <div className="float-card float-card--a">
              <span className="float-card__icon float-card__icon--success"><CheckCircle2 /></span>
              <span><strong>Order #128</strong><small>Delivered just now</small></span>
            </div>
            <div className="float-card float-card--b">
              <span className="float-card__icon"><BarChart3 /></span>
              <span><strong>+$1,778.00</strong><small>Income this week</small></span>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories?.length > 0 && (
        <section className="container landing-section landing-section--tight" aria-label="Shop by category">
          <div className="category-strip">
            {categories.map((c) => (
              <Link key={c.name} to={`/shop?category=${encodeURIComponent(c.name)}`} className="category-tile">
                <span className="category-tile__icon" aria-hidden="true">{c.icon || "🏷️"}</span>
                <span>
                  <strong>{c.name}</strong>
                  <small>{c.product_count} product{c.product_count === 1 ? "" : "s"}</small>
                </span>
                <ArrowRight className="category-tile__arrow" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* New arrivals */}
      <section className="container landing-section" aria-labelledby="new-title">
        <div className="section-head">
          <div>
            <p className="page-header__eyebrow">Just landed</p>
            <h2 id="new-title">New arrivals</h2>
          </div>
          <Link to="/shop" className="section-head__link">Shop all <ArrowRight /></Link>
        </div>
        {!loading && featured.length === 0 ? (
          <p className="text-muted">Products will appear here as soon as sellers list them.</p>
        ) : (
          <ProductGrid loading={loading} skeletonCount={4}>
            {featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </ProductGrid>
        )}
      </section>

      {/* How it works */}
      <section className="container landing-section" aria-labelledby="how-title">
        <div className="section-intro">
          <p className="page-header__eyebrow">How it works</p>
          <h2 id="how-title">One platform, two sides of the counter</h2>
        </div>
        <div className="audiences">
          {[
            { title: "For shoppers", icon: ShoppingBag, items: SHOPPER_FEATURES },
            { title: "For sellers", icon: Store, items: SELLER_FEATURES },
          ].map((group) => (
            <div key={group.title} className="audience card">
              <h3 className="audience__title"><group.icon /> {group.title}</h3>
              <ul className="audience__list">
                {group.items.map((f) => (
                  <li key={f.title}>
                    <span className="audience__icon"><f.icon /></span>
                    <span>
                      <strong>{f.title}</strong>
                      <span className="text-muted">{f.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Demo accounts */}
      {!isAuthenticated && (
        <div className="container landing-section">
          <DemoLogin />
        </div>
      )}

      {/* Tech stack */}
      <section className="container landing-section landing-section--tight" aria-labelledby="stack-title">
        <p id="stack-title" className="stack__title">Built with</p>
        <ul className="stack">
          {STACK.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </section>

      {/* Final CTA */}
      <section className="container landing-section">
        <div className="cta-band">
          <div>
            <h2>Ready to find something new?</h2>
            <p>Fresh products from independent sellers, delivered to your door.</p>
          </div>
          <Button size="lg" variant="secondary" to="/shop">Browse the shop <ArrowRight /></Button>
        </div>
      </section>
    </div>
  );
}
