import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Line } from "react-chartjs-2";
import {
  CategoryScale, Chart as ChartJS, Filler, LinearScale, LineElement, PointElement, Tooltip,
} from "chart.js";
import {
  AlertTriangle, ArrowRight, CheckCircle2, Circle, ClipboardList, DollarSign, Package, Plus, TrendingUp,
} from "lucide-react";
import { ProductImage } from "../../components/product/ProductCard";
import { Badge, Button, EmptyState, PageHeader, Skeleton } from "../../components/ui";
import { useAuth } from "../../context/auth-context";
import useQuery from "../../hooks/useQuery";
import { formatDate, formatPrice } from "../../lib/format";
import { orderStatus } from "../../lib/orders";
import { useTheme } from "../../theme/theme-context";
import "./seller.css";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Filler);

const RANGES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];
const LOW_STOCK = 5;

function StatCard({ icon: Icon, label, value, hint, tone = "primary", loading, index }) {
  return (
    <div className="card stat" style={{ "--i": index }}>
      <div className={`stat__icon stat__icon--${tone}`} aria-hidden="true">
        <Icon />
      </div>
      <div className="stat__body">
        <p className="stat__label">{label}</p>
        {loading ? <Skeleton height={28} width="60%" /> : <p className="stat__value">{value}</p>}
        {hint && !loading && <p className="stat__hint">{hint}</p>}
      </div>
    </div>
  );
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function IncomeChart({ income, range }) {
  const { resolvedTheme } = useTheme();
  const { data, options } = useMemo(() => {
    // Re-read tokens when the theme changes so the chart matches.
    void resolvedTheme;
    const primary = cssVar("--color-primary");
    const muted = cssVar("--color-text-muted");
    const grid = cssVar("--color-border");
    const fmt =
      range === "monthly"
        ? { month: "short", year: "2-digit" }
        : { month: "short", day: "numeric" };
    return {
      data: {
        labels: income.labels.map((l) => formatDate(l, fmt)),
        datasets: [
          {
            label: "Income",
            data: income.values,
            borderColor: primary,
            borderWidth: 2.5,
            tension: 0.35,
            fill: true,
            pointRadius: income.values.length > 20 ? 0 : 4,
            pointHoverRadius: 6,
            pointBackgroundColor: primary,
            backgroundColor: (ctx) => {
              const { chart } = ctx;
              if (!chart.chartArea) return "transparent";
              const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
              g.addColorStop(0, `${primary}40`);
              g.addColorStop(1, `${primary}00`);
              return g;
            },
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => ` ${formatPrice(ctx.parsed.y)}` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: muted, maxRotation: 0, autoSkipPadding: 16 } },
          y: {
            beginAtZero: true,
            grid: { color: grid },
            border: { display: false },
            ticks: { color: muted, callback: (v) => formatPrice(v).replace(".00", "") },
          },
        },
      },
    };
  }, [income, range, resolvedTheme]);

  return (
    <div className="chart">
      <Line data={data} options={options} aria-label="Income over time" role="img" />
    </div>
  );
}

function Checklist({ hasCategory, hasProduct, hasOrder }) {
  const steps = [
    { done: hasCategory, label: "Create a category", to: "/seller/categories" },
    { done: hasProduct, label: "Add your first product", to: "/seller/products/new" },
    { done: hasOrder, label: "Receive your first order", to: "/shop" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;

  return (
    <section className="card card--pad checklist" aria-labelledby="checklist-title">
      <div className="checklist__head">
        <div>
          <h2 id="checklist-title" className="card__title">Set up your store</h2>
          <p className="card__subtitle">{doneCount} of {steps.length} steps complete</p>
        </div>
        <div className="checklist__progress" aria-hidden="true">
          <span style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
      </div>
      <ol className="checklist__steps">
        {steps.map((step) => (
          <li key={step.label} className={step.done ? "is-done" : ""}>
            {step.done ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />}
            <span>{step.label}</span>
            {!step.done && (
              <Link to={step.to} className="checklist__link">
                Start <ArrowRight />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function SellerDashboard() {
  const { user } = useAuth();
  const [range, setRange] = useState("daily");
  const income = useQuery(`/orders/income/?range=${range}`);
  const products = useQuery("/products/my/?dashboard_all=true");
  const categories = useQuery("/categories/my/");
  const orders = useQuery("/orders/my/");

  const productList = products.data || [];
  const orderList = orders.data || [];
  const pending = orderList.filter((o) => o.items.some((i) => !i.delivered));
  const lowStock = productList.filter((p) => p.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock);
  const incomeData = income.data;
  const hasIncome = incomeData?.values?.some((v) => v > 0);
  const firstName = (user?.full_name || user?.username || "").split(" ")[0];

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={`Welcome back${firstName ? `, ${firstName}` : ""}`}
        description="Here's how your store is doing."
        actions={<Button to="/seller/products/new"><Plus /> Add product</Button>}
      />

      {!products.loading && !categories.loading && !orders.loading && (
        <Checklist
          hasCategory={(categories.data || []).length > 0}
          hasProduct={productList.length > 0}
          hasOrder={orderList.length > 0}
        />
      )}

      <div className="stats stagger">
        <StatCard index={0} icon={DollarSign} label="Today's income" tone="success"
          value={formatPrice(incomeData?.today)} loading={income.loading} />
        <StatCard index={1} icon={TrendingUp} label="Lifetime income"
          value={formatPrice(incomeData?.lifetime_total)} loading={income.loading} hint="From delivered orders" />
        <StatCard index={2} icon={ClipboardList} label="Orders to deliver" tone="warning"
          value={pending.length} loading={orders.loading} hint={`${orderList.length} order${orderList.length === 1 ? "" : "s"} in total`} />
        <StatCard index={3} icon={Package} label="Products" tone="accent"
          value={productList.length} loading={products.loading}
          hint={lowStock.length ? `${lowStock.length} low on stock` : "Stock levels healthy"} />
      </div>

      <div className="dash-grid">
        <section className="card card--pad dash-grid__chart" aria-labelledby="income-title">
          <div className="card__header">
            <div>
              <h2 id="income-title" className="card__title">Income</h2>
              <p className="card__subtitle">Recorded when you mark orders as delivered</p>
            </div>
            <div className="segmented" role="radiogroup" aria-label="Chart range">
              {RANGES.map((r) => (
                <button key={r.value} type="button" role="radio" aria-checked={range === r.value}
                  className="segmented__item" onClick={() => setRange(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          {income.loading ? (
            <Skeleton height={280} radius="var(--radius-md)" />
          ) : hasIncome ? (
            <IncomeChart income={incomeData} range={range} />
          ) : (
            <EmptyState icon={TrendingUp} title="No income yet">
              Deliver your first order and your earnings will chart here.
            </EmptyState>
          )}
        </section>

        <section className="card card--pad" aria-labelledby="recent-title">
          <div className="card__header">
            <h2 id="recent-title" className="card__title">Recent orders</h2>
            <Link to="/seller/orders" className="section-head__link">View all <ArrowRight /></Link>
          </div>
          {orders.loading ? (
            <div className="mini-list">{[0, 1, 2].map((i) => <Skeleton key={i} height={44} />)}</div>
          ) : orderList.length === 0 ? (
            <p className="text-muted mini-empty">No orders yet.</p>
          ) : (
            <ul className="mini-list">
              {orderList.slice(0, 5).map((o) => {
                const s = orderStatus(o);
                return (
                  <li key={o.id}>
                    <Link to="/seller/orders" className="mini-row">
                      <span className="mini-row__main">
                        <strong>#{o.id}</strong>
                        <span className="text-muted">{o.customer_full_name || o.customer_name} · {formatDate(o.created_at, { month: "short", day: "numeric" })}</span>
                      </span>
                      <span className="mini-row__side">
                        <span className="mini-row__amount">{formatPrice(o.seller_total)}</span>
                        <Badge tone={s.tone} dot>{s.label}</Badge>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {lowStock.length > 0 && (
          <section className="card card--pad" aria-labelledby="stock-title">
            <div className="card__header">
              <h2 id="stock-title" className="card__title"><AlertTriangle className="title-icon title-icon--warning" /> Low stock</h2>
              <Link to="/seller/products" className="section-head__link">Manage <ArrowRight /></Link>
            </div>
            <ul className="mini-list">
              {lowStock.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link to={`/seller/products/${p.id}/edit`} className="mini-row">
                    <span className="mini-row__thumb"><ProductImage src={p.main_image} alt="" /></span>
                    <span className="mini-row__main"><strong>{p.name}</strong></span>
                    <Badge tone={p.stock === 0 ? "danger" : "warning"}>{p.stock === 0 ? "Out" : `${p.stock} left`}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
