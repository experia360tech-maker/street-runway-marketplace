import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Clock3,
  Heart,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Star,
  Truck,
  UserRound,
} from "lucide-react";
import {
  ApiError,
  apiRequest,
  clearApiToken,
  getApiPanel,
  getApiToken,
  isApiConfigured,
  setApiToken,
  services,
  type Panel,
} from "@/lib/api";
import { AdminActions, VendorActions } from "@/components/portal/WorkspaceActions";
import { BrandLogo } from "@/components/brand-logo";
import { PanelLogin } from "@/components/portal/PanelLogin";
import { SignIn } from "@/components/portal/SignIn";

export const Route = createFileRoute("/portal/$page")({ component: Portal });
type Row = Record<string, unknown>;
type Result<T = unknown> = { data?: T; links?: unknown; meta?: unknown } & Record<string, unknown>;
const unwrap = <T,>(value: unknown): T =>
  (value && typeof value === "object" && "data" in value
    ? (value as { data: T }).data
    : value) as T;
const rowsFrom = (value: unknown): Row[] => {
  const inner = unwrap<unknown>(value);
  if (Array.isArray(inner))
    return inner.filter((row): row is Row => Boolean(row) && typeof row === "object");
  if (
    inner &&
    typeof inner === "object" &&
    "data" in inner &&
    Array.isArray((inner as Result).data)
  )
    return (inner as Result<Row[]>).data!;
  return [];
};
const display = (value: unknown): string => {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item !== "object" || item === null))
      return value.map(display).join(", ") || "—";
    return `${value.length} items`;
  }
  if (typeof value === "object") {
    const row = value as Row;
    const label = row["name"] ?? row["title"] ?? row["status"] ?? row["label"];
    return typeof label === "string" || typeof label === "number"
      ? String(label)
      : "Details available";
  }
  return String(value);
};
const money = (value: unknown) => `₹${Number(value ?? 0).toLocaleString("en-IN")}`;

function Portal() {
  const { page } = useParams({ from: "/portal/$page" });
  const navigate = useNavigate();
  const [user, setUser] = useState<Row | null>(() => {
    try {
      if (typeof window === "undefined") return null;
      if (!getApiToken()) {
        localStorage.removeItem("modora-user");
        return null;
      }
      return JSON.parse(localStorage.getItem("modora-user") || "null");
    } catch {
      return null;
    }
  });
  const [notice, setNotice] = useState("");
  const noticeTimeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(noticeTimeout.current), []);
  const inform = (text: string) => {
    window.clearTimeout(noticeTimeout.current);
    setNotice(text);
    noticeTimeout.current = window.setTimeout(() => setNotice(""), 3000);
  };
  const logout = async () => {
    void services.auth.logout().catch(() => undefined);
    clearApiToken();
    localStorage.removeItem("modora-user");
    localStorage.removeItem("modora-cart");
    localStorage.removeItem("modora-wishlist");
    setUser(null);
    await navigate({ to: "/" });
  };
  const authSuccess = (next: Row, token: string, panel: Panel) => {
    setApiToken(token, panel);
    setUser(next);
    localStorage.setItem("modora-user", JSON.stringify(next));
    if (panel === "website")
      void services.wishlist
        .ids<unknown>()
        .then((result) =>
          localStorage.setItem(
            "modora-wishlist",
            JSON.stringify((result as { data?: unknown[] }).data ?? []),
          ),
        )
        .catch(() => undefined);
  };
  const title =
    (
      {
        checkout: "Checkout",
        "vendor-apply": "Become a seller",
        vendor: "Seller workspace",
        admin: "Admin console",
        store: "Seller storefront",
        account: "Your account",
        login: "Sign in",
        register: "Create account",
        "forgot-password": "Reset password",
        orders: "Your orders",
        wishlist: "Saved products",
        info: "Help center",
      } as Record<string, string>
    )[page] || "Marketplace";
  const isCustomerPage = page === "account" || page === "orders" || page === "wishlist";
  const isAuthPage = page === "register";
  if (page === "login") return <SignIn panel="website" onSuccess={authSuccess} />;
  return (
    <div className={isCustomerPage ? "account-site-shell" : undefined}>
      {isCustomerPage && <CustomerSiteHeader />}
      <main className="portal-page">
        {!isCustomerPage && !isAuthPage && (
          <header className="portal-top">
            <BrandLogo className="portal-brand" />
            <Link to="/" className="portal-back">
              <ArrowLeft size={15} /> Back to shop
            </Link>
          </header>
        )}
        <div className={`portal-wrap${isCustomerPage ? " customer-portal-wrap" : ""}${isAuthPage ? " auth-page-wrap" : ""}`}>
          {isAuthPage && <BrandLogo className="auth-page-brand" tagline />}
          {!isCustomerPage && !isAuthPage && (
            <>
              <div className="portal-kicker">STREETRUNWAY / {page.replaceAll("-", " ").toUpperCase()}</div>
              <h1>{title}</h1>
            </>
          )}
        {page === "register" && <Register onSuccess={authSuccess} inform={inform} />}
        {page === "vendor-apply" && <VendorRegister onSuccess={authSuccess} inform={inform} />}
        {page === "forgot-password" && <PasswordReset inform={inform} />}
        {page === "checkout" && <CheckoutArea inform={inform} />}
        {page === "vendor" && <VendorArea user={user} inform={inform} />}
        {page === "admin" && <AdminArea inform={inform} />}
        {page === "store" && (
          <section className="portal-card">
            <h2>Storefront</h2>
            <p>Public vendor storefront lookup is not included in API v1.</p>
          </section>
        )}
        {(page === "account" || page === "orders" || page === "wishlist") && (
          <CustomerArea page={page} user={user} inform={inform} onLogout={() => void logout()} />
        )}
        {page === "info" && (
          <HelpCenter />
        )}
        {!isCustomerPage && user && (
          <section className="portal-card profile-summary">
            <div className="profile-avatar">
              {String(user["first_name"] ?? user["name"] ?? "?")[0]}
            </div>
            <div>
              <b>
                {[user["first_name"], user["last_name"]].filter(Boolean).join(" ") ||
                  String(user["name"] ?? "Signed in")}
              </b>
              <small>
                {String(user["email"] ?? "")} · {getApiPanel()} panel
              </small>
            </div>
            <button className="portal-secondary" onClick={() => void logout()}>
              <LogOut size={15} /> Sign out
            </button>
          </section>
        )}
          {!isCustomerPage && !isAuthPage && (
            <nav className="portal-links">
              <span>QUICK LINKS</span>
              <Link to="/portal/$page" params={{ page: "login" }}>Sign in</Link>
              <Link to="/portal/$page" params={{ page: "account" }}>Account</Link>
              <Link to="/portal/$page" params={{ page: "vendor-apply" }}>Sell with us</Link>
            </nav>
          )}
        </div>
        {notice && (
          <div className="portal-toast">
            <Check size={16} />
            {notice}
          </div>
        )}
      </main>
      {isCustomerPage && <CustomerSiteFooter />}
    </div>
  );
}

function CustomerSiteHeader() {
  return (
    <>
      <div className="announcement account-announcement">
        <span><Truck size={13} /> Free Shipping on orders above ₹999</span>
        <span>
          <Link to="/portal/$page" params={{ page: "orders" }}>Track Order</Link>
          <Link to="/portal/$page" params={{ page: "info" }}>Help center</Link>
        </span>
      </div>
      <header className="site-header account-site-header">
        <BrandLogo className="site-brand" tagline />
        <nav className="account-site-nav" aria-label="Main navigation">
          <Link to="/">Shop</Link>
          <Link to="/portal/$page" params={{ page: "orders" }}>Orders</Link>
          <Link to="/portal/$page" params={{ page: "wishlist" }}>Wishlist</Link>
        </nav>
        <Link
          className="icon-button"
          aria-label="Your account"
          to="/portal/$page"
          params={{ page: "account" }}
        >
          <UserRound size={19} />
        </Link>
      </header>
    </>
  );
}

function CustomerSiteFooter() {
  return (
    <footer className="site-footer account-site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <BrandLogo className="footer-wordmark" />
          <p>A more thoughtful way to get dressed.<br />Independent Indian labels, all in one place.</p>
        </div>
        <div>
          <b>EXPLORE</b>
          <Link to="/">Shop all</Link>
          <Link to="/portal/$page" params={{ page: "wishlist" }}>Saved products</Link>
          <Link to="/portal/$page" params={{ page: "orders" }}>Your orders</Link>
        </div>
        <div>
          <b>HERE TO HELP</b>
          <Link to="/portal/$page" params={{ page: "info" }}>Help center</Link>
          <Link to="/portal/$page" params={{ page: "orders" }}>Track your order</Link>
          <Link to="/portal/$page" params={{ page: "account" }}>My account</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Street Runway.</span>
        <Link to="/portal/$page" params={{ page: "info" }}>Help center</Link>
      </div>
    </footer>
  );
}

function HelpCenter() {
  const topics = [
    {
      title: "Where can I find my order status?",
      answer: "Open Your orders from the account menu to review your orders and their latest status.",
    },
    {
      title: "How do I request a return?",
      answer: "Sign in, open your account, and choose Returns. The API accepts return requests for delivered and paid order items.",
    },
    {
      title: "How do I update my account details?",
      answer: "Open My account and choose Profile to review or edit the details available to your account.",
    },
    {
      title: "I cannot sign in. What should I try?",
      answer: "Check that you are using the email and password for the right account, then use Forgot Password to reset your password.",
    },
  ];

  return (
    <section className="portal-card help-center" aria-labelledby="help-center-title">
      <h2 id="help-center-title">How can we help?</h2>
      <p className="portal-muted">Quick answers for your Street Runway account and orders.</p>
      <div className="help-center-topics">
        {topics.map((topic) => (
          <details key={topic.title}>
            <summary>{topic.title}</summary>
            <p>{topic.answer}</p>
          </details>
        ))}
      </div>
      <div className="help-center-links">
        <Link className="portal-primary" to="/portal/$page" params={{ page: "orders" }}>
          View your orders
        </Link>
        <Link className="portal-secondary" to="/portal/$page" params={{ page: "account" }}>
          Open your account
        </Link>
      </div>
    </section>
  );
}

function Register({
  onSuccess,
  inform,
}: {
  onSuccess: (user: Row, token: string, panel: Panel) => void;
  inform: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    const data = new FormData(e.currentTarget);
    if (data.get("password") !== data.get("password_confirmation")) {
      inform("Passwords do not match.");
      setBusy(false);
      return;
    }
    try {
      const result = await services.auth.register<{ token: string; user: Row }>({
        first_name: String(data.get("first_name")),
        last_name: String(data.get("last_name")),
        email: String(data.get("email")),
        phone: String(data.get("phone")),
        password: String(data.get("password")),
        password_confirmation: String(data.get("password_confirmation")),
      });
      onSuccess(result.user, result.token, "website");
      inform("Account created.");
    } catch (error) {
      inform(error instanceof Error ? error.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="portal-card account-card">
      <form className="portal-form" onSubmit={submit}>
        <h1>Create account</h1>
        <p className="auth-form-intro">Join StreetRunway to save your details and shop independent labels.</p>
        <Field label="First name" name="first_name" required />
        <Field label="Last name" name="last_name" required />
        <Field label="Email" name="email" type="email" required />
        <Field label="Phone" name="phone" type="tel" />
        <Field label="Password" name="password" type="password" required />
        <Field label="Confirm password" name="password_confirmation" type="password" required />
        <button disabled={busy} className="portal-primary">
          {busy ? "Creating…" : "Create account"}
        </button>
        <p className="auth-form-switch">Already have an account? <Link to="/portal/$page" params={{ page: "login" }}>Sign in</Link></p>
      </form>
    </section>
  );
}
function VendorRegister({
  onSuccess,
  inform,
}: {
  onSuccess: (user: Row, token: string, panel: Panel) => void;
  inform: (s: string) => void;
}) {
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    if (d.get("password") !== d.get("password_confirmation")) {
      inform("Passwords do not match.");
      return;
    }
    try {
      const result = await services.auth.vendorRegister<{ token: string; user: Row }>({
        first_name: String(d.get("first_name")),
        last_name: String(d.get("last_name")),
        email: String(d.get("email")),
        phone: String(d.get("phone")),
        password: String(d.get("password")),
        password_confirmation: String(d.get("password_confirmation")),
        business_name: String(d.get("business_name")),
        business_phone: String(d.get("business_phone")),
        tax_number: String(d.get("tax_number")),
        address_line: String(d.get("address_line")),
        city: String(d.get("city")),
        state: String(d.get("state")),
        postal_code: String(d.get("postal_code")),
      });
      onSuccess(result.user, result.token, "vendor");
      inform("Vendor registration submitted.");
    } catch (error) {
      inform(error instanceof Error ? error.message : "Vendor registration failed.");
    }
  };
  return (
    <section className="portal-card">
      <form className="portal-form" onSubmit={submit}>
        <div className="form-grid">
          <Field label="First name" name="first_name" required />
          <Field label="Last name" name="last_name" required />
          <Field label="Email" name="email" type="email" required />
          <Field label="Password" name="password" type="password" required />
          <Field label="Confirm password" name="password_confirmation" type="password" required />
          <Field label="Phone" name="phone" required />
          <Field label="Business name" name="business_name" required />
          <Field label="Business phone" name="business_phone" required />
          <Field label="Tax number" name="tax_number" required />
          <Field label="Address" name="address_line" required />
          <Field label="City" name="city" required />
          <Field label="State" name="state" required />
          <Field label="Postal code" name="postal_code" required />
        </div>
        <button className="portal-primary">Register as vendor</button>
      </form>
    </section>
  );
}
function PasswordReset({ inform }: { inform: (s: string) => void }) {
  const [step, setStep] = useState<"request" | "reset">("request");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    try {
      if (step === "request") {
        await services.auth.forgotPassword(String(d.get("email")));
        inform("If the account exists, a reset link was sent.");
      } else {
        await services.auth.resetPassword({
          email: String(d.get("email")),
          token: String(d.get("token")),
          password: String(d.get("password")),
          password_confirmation: String(d.get("password_confirmation")),
        });
        clearApiToken();
        localStorage.removeItem("modora-user");
        inform("Password reset. Sign in again.");
      }
    } catch (error) {
      inform(error instanceof Error ? error.message : "Password reset failed.");
    }
  };
  return (
    <section className="portal-card">
      <div className="portal-tabs">
        <button onClick={() => setStep("request")}>Request reset</button>
        <button onClick={() => setStep("reset")}>Enter reset token</button>
      </div>
      <form className="portal-form" onSubmit={submit}>
        <Field label="Email" name="email" type="email" required />
        {step === "reset" && (
          <>
            <Field label="Reset token" name="token" required />
            <Field label="New password" name="password" type="password" required />
            <Field label="Confirm password" name="password_confirmation" type="password" required />
          </>
        )}
        <button className="portal-primary">
          {step === "request" ? "Send reset email" : "Reset password"}
        </button>
      </form>
    </section>
  );
}
function Field({
  label,
  name,
  type = "text",
  required = false,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <label>
      <span className="field-label-text">
        {label}
        {required && <span className="required-mark" aria-hidden="true">*</span>}
      </span>
      <input name={name} type={type} required={required} defaultValue={defaultValue} />
    </label>
  );
}

const adminTabs = [
  "Dashboard",
  "Vendors",
  "Products",
  "Categories",
  "Customers",
  "Orders",
  "Coupons",
  "Returns",
  "Reviews",
  "Reports",
  "Latest arrivals",
] as const;
function AdminArea({ inform }: { inform: (s: string) => void }) {
  const [tab, setTab] = useState<(typeof adminTabs)[number]>("Dashboard");
  const [range, setRange] = useState("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [customerActive, setCustomerActive] = useState("");
  const endpoint =
    (
      {
        Dashboard: "admin/dashboard",
        Vendors: "admin/vendors",
        Products: "admin/products",
        Categories: "admin/categories",
        Customers: "admin/customers",
        Orders: "admin/orders",
        Coupons: "admin/coupons",
        Returns: "admin/returns",
        Reviews: "admin/reviews",
        Reports: "admin/reports/sales",
        "Latest arrivals": "admin/settings/latest-arrivals",
      } as Record<string, string>
    )[tab] ?? "admin/dashboard";
  const params: Record<string, string | number> = {};
  if (tab === "Dashboard") {
    params["range"] = range;
    if (range === "custom" && from && to) {
      params["from"] = from;
      params["to"] = to;
    }
  }
  if (status && ["Vendors", "Products", "Orders", "Coupons", "Returns", "Reviews"].includes(tab))
    params["status"] = status;
  if (tab === "Customers" && search.trim()) params["search"] = search.trim();
  if (tab === "Customers" && customerActive) params["is_active"] = customerActive;
  const statuses: Record<string, string[]> = {
    Vendors: ["pending", "approved", "rejected"],
    Products: ["pending", "approved", "rejected"],
    Orders: ["pending", "confirmed", "shipped", "delivered", "cancelled"],
    Coupons: ["active", "inactive", "expired"],
    Returns: ["requested", "approved", "rejected", "refunded"],
    Reviews: ["pending", "approved", "hidden", "rejected"],
  };
  return (
    <WorkspaceGate panel="admin">
      {
        <div className="admin-layout">
          <aside className="admin-sidebar">
            <div>
              <BrandLogo className="workspace-brand" /> <small>SUPER ADMIN</small>
            </div>
            {adminTabs.map((t) => (
              <button key={t} className={tab === t ? "current" : ""} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </aside>
          <div className="admin-main">
            {tab === "Dashboard" ? (
              <label className="portal-filter">
                Range
                <select value={range} onChange={(e) => setRange(e.target.value)}>
                  <option>today</option>
                  <option>yesterday</option>
                  <option>7d</option>
                  <option>30d</option>
                  <option>90d</option>
                  <option>this_month</option>
                  <option>last_month</option>
                  <option>this_year</option>
                  <option>custom</option>
                </select>
              </label>
            ) : null}
            {tab === "Dashboard" && range === "custom" && (
              <div className="portal-filter-row">
                <label className="portal-filter">
                  From
                  <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label className="portal-filter">
                  To
                  <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
              </div>
            )}
            {statuses[tab] && (
              <label className="portal-filter">
                Status
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All statuses</option>
                  {statuses[tab].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            )}
            {tab === "Customers" && (
              <div className="portal-filter-row">
                <label className="portal-filter">
                  Search
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Name, email or phone"
                  />
                </label>
                <label className="portal-filter">
                  Account
                  <select
                    value={customerActive}
                    onChange={(e) => setCustomerActive(e.target.value)}
                  >
                    <option value="">All</option>
                    <option value="1">Active</option>
                    <option value="0">Disabled</option>
                  </select>
                </label>
              </div>
            )}
            {tab === "Dashboard" && range === "custom" && (!from || !to) ? (
              <p className="portal-muted">Choose both dates to load a custom dashboard range.</p>
            ) : (
              <ResourcePanel
                key={`${tab}-${JSON.stringify(params)}`}
                title={tab}
                endpoint={endpoint}
                params={params}
              />
            )}
            {tab !== "Dashboard" && (
              <section className="portal-card">
                <h2>{tab} actions</h2>
                <AdminActions module={tab} />
              </section>
            )}
          </div>
        </div>
      }
    </WorkspaceGate>
  );
}
const vendorTabs = ["Dashboard", "Products", "Orders", "Reviews"] as const;
function VendorArea({ user, inform }: { user: Row | null; inform: (s: string) => void }) {
  const [tab, setTab] = useState<(typeof vendorTabs)[number]>("Dashboard");
  const [range, setRange] = useState("30d");
  const [status, setStatus] = useState("");
  const endpoint =
    (
      {
        Dashboard: "vendor/dashboard",
        Products: "vendor/products",
        Orders: "vendor/orders",
        Reviews: "vendor/reviews",
      } as Record<string, string>
    )[tab] ?? "vendor/dashboard";
  const params: Record<string, string | number> = {};
  if (tab === "Dashboard") params["range"] = range;
  if (status && (tab === "Products" || tab === "Orders")) params["status"] = status;
  if (status && tab === "Reviews") params["rating"] = Number(status);
  return (
    <WorkspaceGate panel="vendor">
      {
        <div className="studio-layout">
          <aside className="studio-sidebar">
            <b>{String(user?.["business_name"] ?? user?.["name"] ?? "Vendor")}</b>
            {vendorTabs.map((t) => (
              <button key={t} className={tab === t ? "current" : ""} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </aside>
          <div className="studio-main">
            {tab === "Dashboard" && (
              <label className="portal-filter">
                Range
                <select value={range} onChange={(e) => setRange(e.target.value)}>
                  <option>today</option>
                  <option>yesterday</option>
                  <option>7d</option>
                  <option>30d</option>
                  <option>90d</option>
                  <option>this_month</option>
                  <option>last_month</option>
                  <option>this_year</option>
                </select>
              </label>
            )}
            {(tab === "Products" || tab === "Orders" || tab === "Reviews") && (
              <label className="portal-filter">
                {tab === "Reviews" ? "Rating" : "Status"}
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All</option>
                  {(tab === "Products"
                    ? ["pending", "approved", "rejected"]
                    : tab === "Orders"
                      ? ["pending", "confirmed", "shipped", "delivered", "cancelled"]
                      : ["1", "2", "3", "4", "5"]
                  ).map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
            )}
            <ResourcePanel
              key={`${tab}-${JSON.stringify(params)}`}
              title={tab}
              endpoint={endpoint}
              params={params}
            />
            {tab !== "Dashboard" && (
              <section className="portal-card">
                <h2>{tab} actions</h2>
                <VendorActions module={tab} />
              </section>
            )}
            {tab === "Products" && <ImageUploadPanel inform={inform} />}
          </div>
        </div>
      }
    </WorkspaceGate>
  );
}

function WorkspaceGate({ panel, children }: { panel: "admin" | "vendor"; children: ReactNode }) {
  const [state, setState] = useState<"checking" | "allowed" | "denied" | "error">("checking");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let live = true;
    if (!getApiToken() || getApiPanel() !== panel) {
      setMessage(
        `Sign in with a ${panel === "admin" ? "super admin" : "vendor"} account to continue.`,
      );
      setState("denied");
      return () => {
        live = false;
      };
    }
    services.auth
      .me<unknown>()
      .then((response) => {
        if (!live) return;
        const user = unwrap<Row>(response);
        const role = String(user["role"] ?? "");
        const expected = panel === "admin" ? "super_admin" : "vendor";
        const vendorStatus = String((user["vendor_profile"] as Row | undefined)?.["status"] ?? "");
        if (role !== expected) {
          setMessage("This account does not have access to this workspace.");
          setState("denied");
        } else if (panel === "vendor" && vendorStatus !== "approved") {
          setMessage(
            `Vendor access is ${vendorStatus || "not approved"}. Selling tools become available after admin approval.`,
          );
          setState("denied");
        } else setState("allowed");
      })
      .catch((error) => {
        if (live) {
          setMessage(error instanceof Error ? error.message : "Could not verify your session.");
          setState("error");
        }
      });
    return () => {
      live = false;
    };
  }, [panel]);
  if (state === "allowed") return <>{children}</>;
  return (
    <section className="portal-card">
      <h2>{state === "checking" ? "Checking access" : "Workspace unavailable"}</h2>
      <p className={state === "error" ? "portal-error" : "portal-muted"}>
        {state === "checking" ? "Verifying your account with the marketplace API…" : message}
      </p>
      {state !== "checking" && (
        <Link className="portal-primary" to={panel === "admin" ? "/admin" : "/vendor"}>
          Sign in with the correct account
        </Link>
      )}
    </section>
  );
}
function ImageUploadPanel({ inform }: { inform: (s: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<unknown>(null);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    const d = new FormData(e.currentTarget);
    const files = d.getAll("images").filter((x): x is File => x instanceof File && x.size > 0);
    if (files.length < 1 || files.length > 5) {
      inform("Select one to five product images.");
      setBusy(false);
      return;
    }
    const body = new FormData();
    files.forEach((file) => body.append("images[]", file));
    try {
      setResult(await services.vendor.products.uploadImages(String(d.get("product_id")), body));
      inform("Images uploaded.");
    } catch (error) {
      inform(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="portal-card">
      <h3>Upload product images</h3>
      <form className="portal-form" onSubmit={submit}>
        <Field label="Product ID" name="product_id" required />
        <label>
          Images (1–5 per upload)
          <input
            name="images"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            required
          />
        </label>
        <button className="portal-primary" disabled={busy}>
          {busy ? "Uploading…" : "Upload images"}
        </button>
      </form>
      {result != null && <DataView value={result} />}
    </section>
  );
}

function CustomerArea({
  page,
  user,
  inform,
  onLogout,
}: {
  page: string;
  user: Row | null;
  inform: (s: string) => void;
  onLogout: () => void;
}) {
  const [authState, setAuthState] = useState<
    "checking" | "signed-in" | "signed-out" | "unavailable"
  >("checking");
  const [authError, setAuthError] = useState("");
  const [authAttempt, setAuthAttempt] = useState(0);
  const onLogoutRef = useRef(onLogout);
  onLogoutRef.current = onLogout;
  const [tab, setTab] = useState(
    page === "orders" ? "Orders" : page === "wishlist" ? "Wishlist" : "Profile",
  );
  const [profile, setProfile] = useState<Row>(user ?? {});
  const [addresses, setAddresses] = useState<Row[]>([]);
  const [recentOrders, setRecentOrders] = useState<Row[]>([]);
  const [data, setData] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    setAuthState("checking");
    setAuthError("");
    if (!isApiConfigured()) {
      setAuthError("The marketplace API URL is not configured for this site.");
      setAuthState("unavailable");
      return () => {
        active = false;
      };
    }
    if (!getApiToken() || getApiPanel() !== "website") {
      setAuthState("signed-out");
      return () => {
        active = false;
      };
    }
    services.auth
      .me<unknown>()
      .then((result) => {
        if (!active) return;
        const current = unwrap<Row>(result);
        if (String(current["role"] ?? "") !== "customer") {
          setAuthState("signed-out");
          setAuthError("Sign in with a customer account to view this page.");
          return;
        }
        setProfile(current);
        setAuthState("signed-in");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 401) {
          onLogoutRef.current();
          setAuthState("signed-out");
          setAuthError("Your session has ended. Sign in again to continue.");
        } else {
          setAuthState("unavailable");
          setAuthError(
            reason instanceof Error ? reason.message : "Could not reach the marketplace API.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [authAttempt]);
  useEffect(() => {
    setTab(page === "orders" ? "Orders" : page === "wishlist" ? "Wishlist" : "Profile");
  }, [page]);
  const load = useCallback(async () => {
    if (authState !== "signed-in") return;
    setLoading(true);
    setError("");
    try {
      if (tab === "Profile") {
        const [addressResult, orderResult] = await Promise.all([
          services.addresses.list(),
          services.orders.list(),
        ]);
        setAddresses(rowsFrom(addressResult));
        setRecentOrders(rowsFrom(orderResult).slice(0, 3));
        return;
      }
      const value =
        tab === "Orders"
          ? await services.orders.list()
          : tab === "Wishlist"
            ? await services.wishlist.list()
            : tab === "Addresses"
              ? await services.addresses.list()
              : tab === "Returns"
                ? await services.returns.list()
                : tab === "Reviews"
                  ? await services.reviews.mine()
                  : tab === "Eligible reviews"
                    ? await services.reviews.eligible()
                    : tab === "Recently viewed"
                      ? await services.recentlyViewed.list(12)
                      : tab === "Recommendations"
                        ? await services.recommendations.personalized(8)
                        : null;
      setData(value);
      if (tab === "Addresses") setAddresses(rowsFrom(value));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        onLogoutRef.current();
        setAuthState("signed-out");
        setAuthError("Your session has ended. Sign in again to continue.");
      } else {
        setError(e instanceof Error ? e.message : "Could not load account data.");
      }
    } finally {
      setLoading(false);
    }
  }, [authState, tab]);
  useEffect(() => {
    void load();
  }, [load]);
  const tabs = [
    { name: "Profile", icon: <UserRound size={17} /> },
    { name: "Orders", icon: <Package size={17} /> },
    { name: "Addresses", icon: <MapPin size={17} /> },
    { name: "Wishlist", icon: <Heart size={17} /> },
    { name: "Reviews", icon: <Star size={17} /> },
    { name: "Returns", icon: <RotateCcw size={17} /> },
    { name: "Recently viewed", icon: <Clock3 size={17} /> },
    { name: "Recommendations", icon: <Heart size={17} /> },
    { name: "Account settings", icon: <Settings size={17} /> },
  ];
  const saveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const result = await services.profile.update({
        first_name: d.get("first_name"),
        last_name: d.get("last_name"),
        date_of_birth: d.get("date_of_birth"),
        gender: d.get("gender"),
      });
      setProfile(unwrap<Row>(result));
      setEditing(false);
      inform("Profile updated.");
      await load();
    } catch (e) {
      inform(e instanceof Error ? e.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };
  const resendVerification = async () => {
    try {
      await services.auth.resendVerification({});
      inform("Verification email requested.");
    } catch (e) {
      inform(e instanceof Error ? e.message : "Could not resend verification email.");
    }
  };
  const addressSaved = async (message: string) => {
    inform(message);
    await load();
  };
  const accountName =
    [profile["first_name"], profile["last_name"]].filter(Boolean).join(" ") ||
    String(
      profile["full_name"] ??
        profile["name"] ??
        user?.["full_name"] ??
        user?.["name"] ??
        "Customer",
    );
  const operationPath =
    (
      {
        Orders: "orders",
        Wishlist: "wishlist",
        Addresses: "addresses",
        Returns: "returns",
        Reviews: "reviews/mine",
        "Recently viewed": "recently-viewed?limit=12",
        Recommendations: "recommendations",
      } as Record<string, string>
    )[tab] ?? "profile";
  if (authState === "checking") {
    return (
      <section className="account-access-card" role="status">
        <div className="account-access-spinner" />
        <h2>Checking your account…</h2>
        <p>Verifying your customer session with Street Runway.</p>
      </section>
    );
  }
  if (authState === "signed-out") {
    return (
      <section className="account-access-card">
        <UserRound size={26} />
        <h2>Sign in to your account</h2>
        <p>{authError || "Your orders, addresses, and profile are available after you sign in."}</p>
        <Link className="portal-primary" to="/portal/$page" params={{ page: "login" }}>
          Sign in
        </Link>
        <Link className="account-access-register" to="/portal/$page" params={{ page: "register" }}>
          Create an account
        </Link>
      </section>
    );
  }
  if (authState === "unavailable") {
    return (
      <section className="account-access-card account-access-error">
        <CircleHelp size={26} />
        <h2>We couldn’t load your account</h2>
        <p>{authError}</p>
        <button
          className="portal-secondary"
          onClick={() => setAuthAttempt((attempt) => attempt + 1)}
        >
          Try again
        </button>
        <Link className="account-access-register" to="/portal/$page" params={{ page: "login" }}>
          Return to sign in
        </Link>
      </section>
    );
  }
  return (
    <div className="customer-layout">
      <aside className="account-sidebar">
        <div className="account-identity">
          <div className="account-avatar" aria-hidden="true">
            {accountName
              .split(/\s+/)
              .map((part) => part[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <b>{accountName}</b>
          <span>{String(profile["email"] ?? user?.["email"] ?? "")}</span>
        </div>
        {tabs.map((item) => (
          <button
            className={tab === item.name ? "current" : ""}
            key={item.name}
            onClick={() => setTab(item.name)}
          >
            {item.icon}
            {item.name}
          </button>
        ))}
        <button className="account-logout" onClick={onLogout}>
          <LogOut size={17} /> Sign out
        </button>
      </aside>
      <section className="account-workspace">
        <div className="account-banner">
          <span className="eyebrow">YOUR STREET RUNWAY ACCOUNT</span>
          <h2>
            My <em>{tab}</em>
          </h2>
          <p>Manage your profile, orders, addresses and more.</p>
        </div>
        {error && (
          <p role="alert" className="portal-error account-alert">
            {error}
          </p>
        )}
        {tab === "Profile" ? (
          <>
            <div className="account-section-heading">
              <h3>My Profile</h3>
              <button
                className="portal-secondary"
                onClick={() => setEditing((current) => !current)}
              >
                <Pencil size={15} /> {editing ? "Cancel edit" : "Edit profile"}
              </button>
            </div>
            {loading ? (
              <p className="portal-muted">Loading your account…</p>
            ) : (
              <div className="account-dashboard-grid">
                <article className="account-panel personal-panel">
                  <header>
                    <UserRound size={20} />
                    <h4>Personal information</h4>
                  </header>
                  {editing ? (
                    <form className="portal-form account-edit-form" onSubmit={saveProfile}>
                      <Field
                        label="First name"
                        name="first_name"
                        defaultValue={String(profile["first_name"] ?? "")}
                        required
                      />
                      <Field
                        label="Last name"
                        name="last_name"
                        defaultValue={String(profile["last_name"] ?? "")}
                        required
                      />
                      <label>
                        Email address
                        <input value={String(profile["email"] ?? "")} readOnly />
                      </label>
                      <label>
                        Mobile number
                        <input value={String(profile["phone"] ?? "")} readOnly />
                      </label>
                      <Field
                        label="Date of birth"
                        name="date_of_birth"
                        type="date"
                        defaultValue={String(profile["date_of_birth"] ?? "")}
                      />
                      <label>
                        Gender
                        <select name="gender" defaultValue={String(profile["gender"] ?? "")}>
                          <option value="">Prefer not to say</option>
                          <option value="female">Female</option>
                          <option value="male">Male</option>
                          <option value="other">Other</option>
                        </select>
                      </label>
                      <button className="portal-primary" disabled={saving}>
                        {saving ? "Saving…" : "Save profile"}
                      </button>
                    </form>
                  ) : (
                    <dl className="account-details">
                      <div>
                        <dt>Full name</dt>
                        <dd>{accountName}</dd>
                      </div>
                      <div>
                        <dt>Email address</dt>
                        <dd>{String(profile["email"] ?? "Not provided")}</dd>
                      </div>
                      <div>
                        <dt>Mobile number</dt>
                        <dd>{String(profile["phone"] ?? "Not provided")}</dd>
                      </div>
                      <div>
                        <dt>Date of birth</dt>
                        <dd>{String(profile["date_of_birth"] ?? "Not provided")}</dd>
                      </div>
                      <div>
                        <dt>Gender</dt>
                        <dd>{String(profile["gender"] ?? "Not provided")}</dd>
                      </div>
                    </dl>
                  )}
                  {!profile["email_verified_at"] && (
                    <button
                      className="account-inline-action"
                      onClick={() => void resendVerification()}
                    >
                      Resend email verification
                    </button>
                  )}
                </article>
                <article className="account-panel addresses-panel">
                  <header>
                    <MapPin size={20} />
                    <h4>Saved addresses</h4>
                    <details className="account-add-address">
                      <summary>
                        <Plus size={14} /> Add new address
                      </summary>
                      <AddressForm compact onSaved={addressSaved} />
                    </details>
                  </header>
                  {addresses.length ? (
                    <div className="account-address-list">
                      {addresses.map((address) => (
                        <AddressCard key={String(address["id"])} address={address} />
                      ))}
                    </div>
                  ) : (
                    <p className="account-empty">
                      No saved addresses yet. Add one for a faster checkout.
                    </p>
                  )}
                </article>
                <article className="account-panel recent-orders-panel">
                  <header>
                    <Package size={20} />
                    <h4>Recent orders</h4>
                    <button className="account-inline-action" onClick={() => setTab("Orders")}>
                      View all orders <ArrowRight size={14} />
                    </button>
                  </header>
                  {recentOrders.length ? (
                    <div className="recent-order-list">
                      {recentOrders.map((order) => (
                        <OrderSummary key={String(order["id"])} order={order} />
                      ))}
                    </div>
                  ) : (
                    <p className="account-empty">No orders to show yet.</p>
                  )}
                </article>
              </div>
            )}
          </>
        ) : tab === "Account settings" ? (
          <PasswordChangeForm inform={inform} />
        ) : (
          <section className="account-panel account-list-panel">
            <div className="account-section-heading">
              <h3>{tab}</h3>
              <button className="portal-secondary" onClick={() => void load()} disabled={loading}>
                <RefreshCw size={15} /> Refresh
              </button>
            </div>
            {loading ? <p className="portal-muted">Loading…</p> : <DataView value={data} />}
            {tab === "Addresses" && <AddressForm onSaved={addressSaved} />}
            {tab === "Returns" && <ReturnForm inform={inform} />}
            {tab === "Reviews" && <ReviewForm inform={inform} />}
            <details className="account-api-details">
              <summary>More {tab.toLowerCase()} actions</summary>
              <OperationPanel inform={inform} defaultPath={operationPath} />
            </details>
          </section>
        )}
      </section>
    </div>
  );
}

function AddressCard({ address }: { address: Row }) {
  const lines = [
    address["address_line1"],
    address["address_line2"],
    address["landmark"],
    address["city"],
    address["state"],
    address["postal_code"],
    address["country"],
  ]
    .filter(Boolean)
    .map(String);
  return (
    <article className="account-address-card">
      <MapPin size={19} />
      <div>
        <strong>{String(address["label"] ?? address["full_name"] ?? "Address")}</strong>
        {Boolean(address["is_default"]) && <span className="account-default-badge">Default</span>}
        <p>{lines.length ? lines.join(", ") : "Address details unavailable"}</p>
        <small>
          {String(address["full_name"] ?? "")}{" "}
          {address["phone"] ? `· ${String(address["phone"])}` : ""}
        </small>
      </div>
    </article>
  );
}

function OrderSummary({ order }: { order: Row }) {
  const number = String(
    order["order_number"] ?? order["number"] ?? `#${String(order["id"] ?? "")}`,
  );
  const placed = order["created_at"]
    ? new Date(String(order["created_at"])).toLocaleDateString()
    : "Date unavailable";
  const total = order["total"] ?? order["grand_total"] ?? order["payable"];
  return (
    <article className="recent-order-row">
      <div>
        <small>Order</small>
        <strong>{number}</strong>
      </div>
      <div>
        <small>Placed on</small>
        <strong>{placed}</strong>
      </div>
      <div>
        <small>Status</small>
        <strong className="account-order-status">{String(order["status"] ?? "Pending")}</strong>
      </div>
      <div>
        <small>Total</small>
        <strong>{total == null ? "—" : money(total)}</strong>
      </div>
    </article>
  );
}

function PasswordChangeForm({ inform }: { inform: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    if (values.get("password") !== values.get("password_confirmation")) {
      setError("The new password fields must match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await services.profile.changePassword({
        current_password: String(values.get("current_password")),
        password: String(values.get("password")),
        password_confirmation: String(values.get("password_confirmation")),
      });
      form.reset();
      inform("Password changed successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change password.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="account-panel account-settings-panel">
      <h3>Account settings</h3>
      <p>Change the password used to sign in to your account.</p>
      <form className="portal-form" onSubmit={submit}>
        <Field label="Current password" name="current_password" type="password" required />
        <Field label="New password" name="password" type="password" required />
        <Field label="Confirm new password" name="password_confirmation" type="password" required />
        <button className="portal-primary" disabled={busy}>
          {busy ? "Updating…" : "Update password"}
        </button>
        {error && (
          <p role="alert" className="portal-error">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
function CheckoutArea({ inform }: { inform: (s: string) => void }) {
  const [addresses, setAddresses] = useState<Row[]>([]);
  const [addressId, setAddressId] = useState("");
  const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState<Row | null>(null);
  const [cart, setCart] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<unknown>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!getApiToken() || getApiPanel() !== "website") {
        setError("Sign in with a website customer account to continue checkout.");
        return;
      }
      try {
        const cached = JSON.parse(localStorage.getItem("modora-cart") || "[]") as {
          product: Row;
          qty: number;
        }[];
        if (cached.length) {
          await services.cart.merge(
            cached.map((item) => ({ product_id: item.product["id"], quantity: item.qty })),
          );
          localStorage.removeItem("modora-cart");
        }
        const [remoteCart, remoteAddresses] = await Promise.all([
          services.cart.get(),
          services.addresses.list(),
        ]);
        if (!active) return;
        setCart(remoteCart);
        const list = rowsFrom(remoteAddresses);
        setAddresses(list);
        const defaultAddress = list.find((a) => a["is_default"]);
        if (defaultAddress) setAddressId(String(defaultAddress["id"]));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not load checkout.");
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);
  const preview = async () => {
    setBusy(true);
    setError("");
    try {
      const result = unwrap<Row>(
        await services.checkout.preview(addressId || undefined, coupon || undefined),
      );
      setQuote(result);
      if (result["can_place_order"] === false)
        setError("Resolve the checkout issues shown above before placing the order.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not preview checkout.");
    } finally {
      setBusy(false);
    }
  };
  const place = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!quote?.["can_place_order"]) {
      setError("Refresh the checkout preview before placing an order.");
      return;
    }
    const data = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const order = await services.orders.create({
        address_id: Number(addressId),
        payment_method: String(data.get("payment_method")),
        coupon_code: coupon || undefined,
        notes: String(data.get("notes") || ""),
      });
      setPlaced(order);
      setCart(null);
      await services.cart.clear();
      inform("Order placed.");
    } catch (error) {
      inform(
        error instanceof Error
          ? error.message
          : "Order placement failed. Check order history before retrying.",
      );
    } finally {
      setBusy(false);
    }
  };
  const addressSaved = (message: string) => {
    inform(message);
    void services.addresses
      .list()
      .then((response) => {
        const list = rowsFrom(response);
        setAddresses(list);
        const preferred = list.find((a) => a["is_default"]) ?? list[0];
        if (preferred) setAddressId(String(preferred["id"]));
      })
      .catch(() => undefined);
  };
  return (
    <section className="portal-card checkout-card">
      <h2>Checkout</h2>
      {error && <p className="portal-error">{error}</p>}
      {placed ? (
        <>
          <h3>Order placed</h3>
          <DataView value={placed} />
          <Link className="portal-primary" to="/portal/$page" params={{ page: "orders" }}>
            View orders
          </Link>
        </>
      ) : (
        <>
          <h3>Cart</h3>
          <DataView value={cart} />
          {addresses.length === 0 && <AddressForm onSaved={addressSaved} />}
          <form className="portal-form checkout-form" onSubmit={place}>
            <label>
              Delivery address
              <select
                value={addressId}
                onChange={(e) => {
                  setAddressId(e.target.value);
                  setQuote(null);
                }}
                required
              >
                <option value="">Select an address</option>
                {addresses.map((a) => (
                  <option key={String(a["id"])} value={String(a["id"])}>
                    {String(a["label"] ?? a["full_name"])} · {String(a["address_line1"] ?? "")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Coupon code (optional)
              <input
                value={coupon}
                onChange={(e) => {
                  setCoupon(e.target.value);
                  setQuote(null);
                }}
              />
            </label>
            <label>
              Payment method
              <select name="payment_method">
                <option value="cod">Cash on delivery</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="netbanking">Net banking</option>
              </select>
            </label>
            <Field label="Order notes" name="notes" />
            <button
              type="button"
              className="portal-secondary"
              disabled={!addressId || busy}
              onClick={() => void preview()}
            >
              {busy ? "Checking…" : "Refresh order preview"}
            </button>
            {quote && (
              <>
                <h3>Server checkout quote</h3>
                <DataView value={quote} />
              </>
            )}
            <button className="portal-primary" disabled={busy || !quote?.["can_place_order"]}>
              {busy ? "Submitting…" : "Place order"}
            </button>
            <small>Order totals and eligibility are determined by the API.</small>
          </form>
        </>
      )}
    </section>
  );
}
function AddressForm({
  onSaved,
  compact = false,
}: {
  onSaved: (s: string) => void;
  compact?: boolean;
}) {
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const body = { ...Object.fromEntries(d.entries()), is_default: d.get("is_default") === "1" };
    try {
      await services.addresses.create(body);
      onSaved("Address saved.");
    } catch (error) {
      onSaved(error instanceof Error ? error.message : "Address save failed.");
    }
  };
  const form = (
    <form
      className={`portal-form address-form${compact ? " address-form-compact" : ""}`}
      onSubmit={submit}
    >
      {[
        "label",
        "full_name",
        "phone",
        "address_line1",
        "address_line2",
        "landmark",
        "city",
        "state",
        "postal_code",
        "country",
      ].map((name) => (
        <Field
          key={name}
          label={name.replaceAll("_", " ")}
          name={name}
          required={!["address_line2", "landmark"].includes(name)}
        />
      ))}
      <label className="address-default-field">
        <input type="checkbox" name="is_default" value="1" /> Default address
      </label>
      <button className="portal-primary">Save address</button>
    </form>
  );
  if (compact) return <div className="account-address-popover">{form}</div>;
  return (
    <details className="portal-card">
      <summary>Add address</summary>
      {form}
    </details>
  );
}
function ReturnForm({ inform }: { inform: (s: string) => void }) {
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    try {
      const result = await services.returns.create({
        order_item_id: Number(d.get("order_item_id")),
        reason: String(d.get("reason")),
      });
      inform("Return request submitted.");
    } catch (error) {
      inform(error instanceof Error ? error.message : "Return request failed.");
    }
  };
  return (
    <details>
      <summary>Request a return</summary>
      <form className="portal-form" onSubmit={submit}>
        <Field label="Delivered order item ID" name="order_item_id" type="number" required />
        <label>
          Reason
          <textarea name="reason" required maxLength={2000} />
        </label>
        <button className="portal-primary">Submit return request</button>
      </form>
    </details>
  );
}
function ReviewForm({ inform }: { inform: (s: string) => void }) {
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    try {
      await services.reviews.create({
        product_id: Number(d.get("product_id")),
        rating: Number(d.get("rating")),
        title: String(d.get("title")),
        comment: String(d.get("comment")),
      });
      inform("Review submitted.");
    } catch (error) {
      inform(error instanceof Error ? error.message : "Review submission failed.");
    }
  };
  return (
    <details>
      <summary>Write a review</summary>
      <form className="portal-form" onSubmit={submit}>
        <Field label="Product ID" name="product_id" type="number" required />
        <label>
          Rating
          <select name="rating">
            <option value="5">5</option>
            <option value="4">4</option>
            <option value="3">3</option>
            <option value="2">2</option>
            <option value="1">1</option>
          </select>
        </label>
        <Field label="Title" name="title" required />
        <label>
          Comment
          <textarea name="comment" required maxLength={5000} />
        </label>
        <button className="portal-primary">Submit review</button>
      </form>
    </details>
  );
}

function ResourcePanel({
  title,
  endpoint,
  params,
}: {
  title: string;
  endpoint: string;
  params?: Record<string, string | number>;
}) {
  const [value, setValue] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const paginated =
    /^(admin\/(vendors|products|categories|customers|orders|coupons|returns|reviews)|vendor\/(products|orders|reviews))$/.test(
      endpoint,
    );
  const paramsText = params ? JSON.stringify(params) : "";
  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const search = new URLSearchParams(
        Object.entries(JSON.parse(paramsText || "{}") as Record<string, string | number>).map(
          ([k, v]) => [k, String(v)],
        ),
      );
      if (paginated) search.set("page", String(page));
      const query = `?${search}`;
      const result = await apiRequest(`/${endpoint}${query}`);
      setValue(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }, [endpoint, page, paginated, paramsText]);
  useEffect(() => {
    void load();
  }, [load]);
  const meta =
    value && typeof value === "object" && "meta" in value
      ? (value as { meta?: Row }).meta
      : undefined;
  const lastPage = Number(meta?.["last_page"] ?? 1);
  return (
    <section className="portal-card">
      <div className="studio-title">
        <h2>{title}</h2>
        <button className="portal-secondary" onClick={() => void load()}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {busy ? (
        <p>Loading…</p>
      ) : error ? (
        <p className="portal-error">{error}</p>
      ) : (
        <>
          <DataView value={value} />
          {paginated && lastPage > 1 && (
            <div className="portal-pagination">
              <button
                className="portal-secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {lastPage}
              </span>
              <button
                className="portal-secondary"
                disabled={page >= lastPage}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
function DataView({ value }: { value: unknown }) {
  if (value == null) return <p className="portal-muted">No data loaded.</p>;
  const rows = rowsFrom(value);
  if (rows.length) {
    const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))]
      .filter((key) => rows.some((row) => row[key] != null && row[key] !== ""))
      .slice(0, 10);
    if (!keys.length) return <p className="portal-muted">No details available.</p>;
    return (
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {keys.map((k) => (
                <th key={k}>{k.replaceAll("_", " ")}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={String(row["id"] ?? i)}>
                {keys.map((k) => (
                  <td key={k}>{display(row[k])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (typeof value === "object" && !Array.isArray(value)) {
    const details = Object.entries(value as Row).filter(([, item]) => item != null);
    if (details.length) {
      return (
        <dl className="api-details-grid">
          {details.map(([key, item]) => (
            <div key={key}>
              <dt>{key.replaceAll("_", " ")}</dt>
              <dd>{display(item)}</dd>
            </div>
          ))}
        </dl>
      );
    }
  }
  return <p className="portal-muted">No details available.</p>;
}
function OperationPanel({
  inform,
  defaultPath = "",
}: {
  inform: (s: string) => void;
  defaultPath?: string;
}) {
  const [method, setMethod] = useState("GET");
  const [path, setPath] = useState(defaultPath);
  const [body, setBody] = useState("{}");
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setPath(defaultPath), [defaultPath]);
  const run = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const parsed = method === "GET" || method === "DELETE" ? undefined : JSON.parse(body);
      if (method === "DELETE" && !window.confirm("Delete this API resource?")) return;
      const output = await apiRequest(path.replace(/^\//, ""), {
        method,
        ...(parsed === undefined ? {} : { body: JSON.stringify(parsed) }),
      });
      if (/\/invoice(?:\?|$)/.test(path) && typeof output === "string") {
        const url = URL.createObjectURL(new Blob([output], { type: "text/html" }));
        window.open(url, "_blank", "noopener");
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setResult("Invoice opened in a new tab.");
      } else if (/format=csv/.test(path) && typeof output === "string") {
        const url = URL.createObjectURL(new Blob([output], { type: "text/csv" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "marketplace-report.csv";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setResult("CSV report downloaded.");
      } else setResult(output ?? "Request completed (204 No Content).");
      inform("API request completed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "API request failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <form className="portal-form" onSubmit={run}>
        <label>
          Method
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Path (relative to /api/v1/)
          <input value={path} onChange={(e) => setPath(e.target.value)} />
        </label>
        <label>
          JSON body
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} />
        </label>
        <button className="portal-primary" disabled={busy}>
          {busy ? "Sending…" : "Send API request"}
        </button>
      </form>
      {error && <p className="portal-error">{error}</p>}
      {result != null && <DataView value={result} />}
    </>
  );
}
