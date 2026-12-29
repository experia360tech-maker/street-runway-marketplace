import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, Truck } from "lucide-react";
import { services, setApiToken, type Panel } from "@/lib/api";
import { BrandLogo } from "@/components/brand-logo";
import signinPhoto from "@/assets/signin.jpg";

type User = Record<string, unknown>;
const panelCopy: Record<
  Panel,
  { title: string; intro: string; destination: "account" | "vendor" | "admin"; role: string }
> = {
  website: {
    title: "Customer sign in",
    intro: "Sign in to view your profile, orders, and saved addresses.",
    destination: "account",
    role: "customer",
  },
  vendor: {
    title: "Vendor sign in",
    intro: "Sign in to manage your products and orders.",
    destination: "vendor",
    role: "vendor",
  },
  admin: {
    title: "Admin sign in",
    intro: "Sign in to access marketplace administration.",
    destination: "admin",
    role: "super_admin",
  },
};

export function PanelLogin({
  panel,
  onSuccess,
}: {
  panel: Panel;
  onSuccess?: (user: User, token: string, panel: Panel) => void;
}) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const copy = panelCopy[panel];
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await services.auth.login<{
        token?: string;
        user?: User;
        data?: { token?: string; user?: User };
      }>({
        email: String(form.get("email")),
        password: String(form.get("password")),
        panel,
      });
      const session = response.data ?? response;
      if (!session.token || !session.user || String(session.user["role"] ?? "") !== copy.role) {
        throw new Error("This account does not have access to this sign-in page.");
      }
      setApiToken(session.token, panel);
      localStorage.setItem("modora-user", JSON.stringify(session.user));
      onSuccess?.(session.user, session.token, panel);
      await navigate({ to: "/portal/$page", params: { page: copy.destination } });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not sign in. Check your details and try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  const social = (provider: string) =>
    setError(`${provider} sign-in is not available yet. Use your email and password.`);
  return (
    <main className="si">
      <div className="si-bar">
        <span><Truck size={14} /> Free Shipping on orders above ₹999</span>
        <span><Link to="/portal/$page" params={{ page: "orders" }}>Track Order</Link><i /> <Link to="/portal/$page" params={{ page: "info" }}>Help</Link><i /> <Link to="/portal/$page" params={{ page: "info" }}>Contact</Link></span>
      </div>
      <header className="si-head">
        <BrandLogo className="site-brand" tagline />
        <nav>
          <Link to="/">Home</Link>
          <Link to="/">Shop</Link>
          <Link to="/portal/$page" params={{ page: "info" }}>Help</Link>
          <Link to="/portal/$page" params={{ page: "info" }}>Contact</Link>
          <Link to="/portal/$page" params={{ page: "orders" }}>Track Order</Link>
        </nav>
      </header>
      <section className="si-main">
        <div className="si-card">
          <img src={signinPhoto} alt="StreetRunway model in a tailored brown outfit" />
          <form onSubmit={submit}>
            <h1>Welcome Back</h1>
            <p>Sign in to your StreetRunway account</p>
            <label htmlFor="login-email">Email Address</label>
            <input id="login-email" autoComplete="username" name="email" type="email" required placeholder="example@email.com" />
            <label htmlFor="login-password">Password</label>
            <div className="si-pass">
              <input id="login-password" autoComplete="current-password" name="password" type={showPassword ? "text" : "password"} required placeholder="Enter your password" />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
            <div className="si-row">
              <label className="si-check"><input type="checkbox" name="remember" /> Remember me</label>
              {panel === "website" && <Link to="/portal/$page" params={{ page: "forgot-password" }}>Forgot Password?</Link>}
            </div>
            {error && <p role="alert" className="si-error">{error}</p>}
            <button className="si-submit" disabled={busy}>{busy ? "Signing in…" : "Sign In"} <ArrowRight size={16} /></button>
            <div className="si-or">Or sign in with</div>
            <div className="si-social">
              <button type="button" onClick={() => social("Google")}><b>G</b> Google</button>
              <button type="button" onClick={() => social("Apple")}><b>●</b> Apple</button>
            </div>
            <p className="si-foot">
              {panel === "website" ? <>Don’t have an account? <Link to="/portal/$page" params={{ page: "register" }}>Sign Up</Link></> : panel === "vendor" ? <>Need a seller account? <Link to="/portal/$page" params={{ page: "vendor-apply" }}>Apply to sell</Link></> : "Super Admin access only."}
            </p>
          </form>
        </div>
      </section>
      <footer className="si-bottom"><span>© 2026 StreetRunway. All rights reserved.</span><span>Privacy Policy　|　Terms of Service</span></footer>
    </main>
  );
}
