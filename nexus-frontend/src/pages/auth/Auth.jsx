import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, ShoppingBag, Store } from "lucide-react";
import GoogleButton from "../../components/auth/GoogleButton";
import { GOOGLE_CLIENT_ID } from "../../components/auth/google-identity";
import Logo from "../../components/layout/Logo";
import { Button, Field, Input, ThemeToggle } from "../../components/ui";
import { homeFor, useAuth } from "../../context/auth-context";
import { DEMO_ACCOUNTS } from "../../lib/demo";
import { getErrorMessage, getFieldErrors } from "../../lib/errors";
import "./auth.css";

const RULES = [
  { test: (p) => p.length >= 8, label: "8+ characters" },
  { test: (p) => /[A-Za-z]/.test(p) && /\d/.test(p), label: "Letters and numbers" },
  { test: (p) => /[^A-Za-z0-9]/.test(p) || /[A-Z]/.test(p), label: "A symbol or capital" },
];

function strength(password) {
  if (!password) return 0;
  return RULES.filter((r) => r.test(password)).length + (password.length >= 12 ? 1 : 0);
}
const STRENGTH = ["", "Weak", "Fair", "Good", "Strong"];

function PasswordInput({ value, onChange, autoComplete, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="input-group input-group--addon">
      <Input
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        {...props}
      />
      <span className="input-group__addon">
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </span>
    </div>
  );
}

function RoleCard({ value, current, onSelect, icon: Icon, title, text }) {
  const checked = current === value;
  return (
    <button type="button" role="radio" aria-checked={checked} className="role-card" onClick={() => onSelect(value)}>
      <span className="role-card__icon"><Icon /></span>
      <span className="role-card__text">
        <strong>{title}</strong>
        <span>{text}</span>
      </span>
      <span className="role-card__check" aria-hidden="true">{checked && <Check />}</span>
    </button>
  );
}

export default function Auth() {
  const { user, login, googleLogin, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const mode = params.get("mode") === "signup" ? "signup" : "signin";
  const isSignup = mode === "signup";

  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    username: "",
    role: params.get("role") === "seller" ? "seller" : "customer",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(null); // "form" | "customer" | "seller"

  if (user && !submitting) return <Navigate to={homeFor(user)} replace />;

  const from = location.state?.from;
  const goAfterLogin = (u, { welcome = true } = {}) => {
    const target = from && !u.is_seller ? `${from.pathname}${from.search || ""}` : homeFor(u);
    if (welcome) toast.success(`Welcome${u.full_name ? `, ${u.full_name.split(" ")[0]}` : ""}!`);
    navigate(target, { replace: true });
  };

  const switchMode = (next) => {
    setErrors({});
    setFormError("");
    const p = new URLSearchParams(params);
    if (next === "signup") p.set("mode", "signup");
    else p.delete("mode");
    setParams(p, { replace: true, state: location.state });
  };

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
    setFormError("");
  };

  const validate = () => {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email address.";
    if (!form.password) e.password = "Enter your password.";
    if (mode === "signup") {
      if (!form.full_name.trim()) e.full_name = "Tell us your name.";
      if (!/^[\w.@+-]{3,150}$/.test(form.username)) e.username = "3+ characters: letters, numbers and . _ - only.";
      if (strength(form.password) < 2) e.password = "Use at least 8 characters with letters and numbers.";
    }
    return e;
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setSubmitting("form");
    try {
      const u = mode === "signup" ? await signup(form) : await login(form.email, form.password);
      goAfterLogin(u);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length) {
        setFormError(
          err.response?.status === 401 ? "That email and password don't match. Please try again." : getErrorMessage(err)
        );
      }
      setSubmitting(null);
    }
  };

  const googleSignIn = async (credential) => {
    setSubmitting("google");
    setFormError("");
    try {
      // The role only matters when this Google account is new to Nexus.
      const { user: u, created } = await googleLogin(credential, isSignup ? form.role : "customer");
      if (created) toast.success(u.is_seller ? "Your seller account is ready!" : "Your account is ready!");
      goAfterLogin(u, { welcome: !created });
    } catch (err) {
      setFormError(getErrorMessage(err, "Google sign-in failed. Please try again."));
      setSubmitting(null);
    }
  };

  const demoLogin = async (role) => {
    setSubmitting(role);
    try {
      const { email, password } = DEMO_ACCOUNTS[role];
      goAfterLogin(await login(email, password));
    } catch (err) {
      toast.error(getErrorMessage(err, "Demo login failed. The demo data may not be seeded yet."));
      setSubmitting(null);
    }
  };

  const score = strength(form.password);

  return (
    <div className="auth">
      <aside className="auth__panel" aria-hidden="true">
        <img src="/images/auth.jpg" alt="" className="auth__panel-img" />
        <div className="auth__panel-overlay" />
        <div className="auth__panel-content">
          <Logo />
          <div>
            <p className="auth__quote">“Set up my store in five minutes and had my first order the same day.”</p>
            <p className="auth__quote-by">A very happy (demo) seller</p>
          </div>
          <ul className="auth__points">
            <li><Check /> Real-time stock and server-checked totals</li>
            <li><Check /> Seller dashboard with income analytics</li>
            <li><Check /> Light & dark mode, fully responsive</li>
          </ul>
        </div>
      </aside>

      <main className="auth__main">
        <div className="auth__top">
          <Link to="/" className="auth__back"><ArrowLeft /> Home</Link>
          <ThemeToggle />
        </div>

        <div className="auth__card animate-fade-up">
          <div className="auth__brand"><Logo /></div>
          <h1 className="auth__title">{isSignup ? "Create your account" : "Welcome back"}</h1>
          <p className="auth__subtitle">
            {isSignup ? "Start shopping or open your own store in seconds." : "Sign in to continue to Nexus."}
          </p>

          <div className="segmented auth__tabs" role="tablist" aria-label="Account">
            <button type="button" role="tab" aria-selected={!isSignup} aria-pressed={!isSignup}
              className="segmented__item" onClick={() => switchMode("signin")}>Sign in</button>
            <button type="button" role="tab" aria-selected={isSignup} aria-pressed={isSignup}
              className="segmented__item" onClick={() => switchMode("signup")}>Create account</button>
          </div>

          {formError && (
            <div className="auth__alert" role="alert">
              <AlertCircle /> {formError}
            </div>
          )}

          {isSignup && (
            <div className="role-cards" role="radiogroup" aria-label="I want to">
              <RoleCard value="customer" current={form.role} onSelect={(role) => setForm((f) => ({ ...f, role }))}
                icon={ShoppingBag} title="Shop" text="Browse and buy products" />
              <RoleCard value="seller" current={form.role} onSelect={(role) => setForm((f) => ({ ...f, role }))}
                icon={Store} title="Sell" text="Open a store, manage orders" />
            </div>
          )}

          {GOOGLE_CLIENT_ID && (
            <>
              <GoogleButton
                text={isSignup ? "signup_with" : "signin_with"}
                onCredential={googleSignIn}
                disabled={Boolean(submitting)}
              />
              <div className="auth__divider"><span>or with email</span></div>
            </>
          )}

          <form className="form-stack" onSubmit={submit} noValidate>
            {isSignup && (
              <>
                <div className="form-grid">
                  <Field label="Full name" error={errors.full_name}>
                    <Input autoComplete="name" value={form.full_name} onChange={set("full_name")} placeholder="Abebe Kebede" />
                  </Field>
                  <Field label="Username" error={errors.username}>
                    <Input autoComplete="username" value={form.username} onChange={set("username")} placeholder="abebe" />
                  </Field>
                </div>
              </>
            )}

            <Field label="Email" error={errors.email}>
              <Input type="email" inputMode="email" autoComplete="email" value={form.email} onChange={set("email")}
                placeholder="you@example.com" data-autofocus />
            </Field>

            <Field label="Password" error={errors.password}>
              <PasswordInput value={form.password} onChange={set("password")}
                autoComplete={isSignup ? "new-password" : "current-password"} placeholder="••••••••" />
            </Field>

            {isSignup && form.password && (
              <div className="strength" aria-live="polite">
                <div className="strength__bar" data-score={score}><span /><span /><span /><span /></div>
                <span className="strength__label">{STRENGTH[score]}</span>
                <ul className="strength__rules">
                  {RULES.map((r) => (
                    <li key={r.label} className={r.test(form.password) ? "is-met" : ""}><Check /> {r.label}</li>
                  ))}
                </ul>
              </div>
            )}

            <Button type="submit" size="lg" block loading={submitting === "form"} disabled={Boolean(submitting)}>
              {isSignup ? (form.role === "seller" ? "Create seller account" : "Create account") : "Sign in"}
            </Button>
          </form>

          <div className="auth__divider"><span>or try the demo</span></div>

          <div className="demo-buttons">
            <Button variant="secondary" onClick={() => demoLogin("customer")} loading={submitting === "customer"} disabled={Boolean(submitting)}>
              <ShoppingBag /> Demo shopper
            </Button>
            <Button variant="secondary" onClick={() => demoLogin("seller")} loading={submitting === "seller"} disabled={Boolean(submitting)}>
              <Store /> Demo seller
            </Button>
          </div>

          <p className="auth__legal">
            By continuing you agree to the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy policy</Link>.
          </p>

          <p className="auth__switch">
            {isSignup ? "Already have an account?" : "New to Nexus?"}{" "}
            <button type="button" className="link-btn" onClick={() => switchMode(isSignup ? "signin" : "signup")}>
              {isSignup ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
