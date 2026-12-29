import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, Truck } from "lucide-react";
import { services, setApiToken, type Panel } from "@/lib/api";
import { BrandLogo } from "@/components/brand-logo";
import photo from "@/assets/signin.jpg";

type User = Record<string, unknown>;
const roles = { website: ["customer", "account"], vendor: ["vendor", "vendor"], admin: ["super_admin", "admin"] } as const;

export function SignIn({ panel, onSuccess }: { panel: Panel; onSuccess?: (user: User, token: string, panel: Panel) => void }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await services.auth.login<{ token?: string; user?: User; data?: { token: string; user: User } }>({
        email: String(form.get("email")), password: String(form.get("password")), panel,
      });
      const session = res.data ?? res;
      const [role, page] = roles[panel];
      if (!session.token || !session.user || session.user["role"] !== role)
        throw new Error("This account does not have access to this sign-in page.");
      setApiToken(session.token, panel);
      localStorage.setItem("modora-user", JSON.stringify(session.user));
      onSuccess?.(session.user, session.token, panel);
      await navigate({ to: "/portal/$page", params: { page } });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const social = (name: string) => setError(`${name} sign-in is not available yet. Use your email and password.`);
  return (
    <div className="si">
      <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap" />
      <div className="si-bar">
        <span><Truck size={14} /> Free Shipping on orders above ₹999</span>
        <span><Link to="/portal/$page" params={{ page: "orders" }}>Track Order</Link> | <Link to="/portal/$page" params={{ page: "info" }}>Help</Link> | <Link to="/portal/$page" params={{ page: "info" }}>Contact</Link></span>
      </div>
      <header className="si-head">
        <BrandLogo tagline />
        <nav>
          <Link to="/">Home</Link><Link to="/">Shop</Link>
          <Link to="/portal/$page" params={{ page: "info" }}>Help</Link>
          <Link to="/portal/$page" params={{ page: "info" }}>Contact</Link>
          <Link to="/portal/$page" params={{ page: "orders" }}>Track Order</Link>
        </nav>
      </header>
      <main className="si-main">
        <div className="si-card">
          <img src={photo} alt="Model in a brown coat" />
          <form onSubmit={submit}>
            <h1>Welcome Back</h1>
            <p>Sign in to your StreetRunway account</p>
            <div className="si-tabs" aria-label="Choose sign in portal">
              <Link className={panel === "website" ? "active" : ""} to="/portal/$page" params={{ page: "login" }}>Customer Login</Link>
              <Link className={panel === "vendor" ? "active" : ""} to="/vendor">Vendor Login</Link>
              <Link className={panel === "admin" ? "active" : ""} to="/admin">Admin Portal</Link>
            </div>
            <label htmlFor="si-email">Email Address</label>
            <input id="si-email" name="email" type="email" required autoComplete="username" placeholder="example@email.com" />
            <label htmlFor="si-pass">Password</label>
            <div className="si-pass">
              <input id="si-pass" name="password" type={show ? "text" : "password"} required autoComplete="current-password" placeholder="••••••••" />
              <button type="button" aria-label="Show password" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            <div className="si-row">
              <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"} password</button>
              <Link to="/portal/$page" params={{ page: "forgot-password" }}>Forgot Password?</Link>
            </div>
            <label className="si-check"><input type="checkbox" name="remember" /> Remember me</label>
            {error && <p role="alert" className="si-error">{error}</p>}
            <button className="si-submit" disabled={busy}>{busy ? "Signing in…" : "Sign In"} <ArrowRight size={16} /></button>
            <div className="si-or">Or sign in with</div>
            <div className="si-social">
              <button type="button" onClick={() => social("Google")}><b>G</b> Google</button>
              <button type="button" onClick={() => social("Apple")}>Apple</button>
            </div>
            <p className="si-foot">Don’t have an account?{" "}
              <Link to="/portal/$page" params={{ page: panel === "vendor" ? "vendor-apply" : "register" }}>Sign Up</Link>
            </p>
          </form>
        </div>
      </main>
      <footer className="si-bottom"><span>© 2026 StreetRunway. All rights reserved.</span><span>Privacy Policy | Terms of Service</span></footer>
    </div>
  );
}
