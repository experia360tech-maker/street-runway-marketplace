import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import { services, setApiToken, type Panel } from "@/lib/api";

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
  const copy = panelCopy[panel];
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const session = await services.auth.login<{ token: string; user: User }>({
        email: String(form.get("email")),
        password: String(form.get("password")),
        panel,
      });
      if (!session?.token || String(session.user?.["role"] ?? "") !== copy.role) {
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
  return (
    <section className="portal-card panel-login-card">
      <div className="panel-login-heading">
        <span className="eyebrow">STREET RUNWAY</span>
        <h2>{copy.title}</h2>
        <p>{copy.intro}</p>
      </div>
      <form className="portal-form" onSubmit={submit}>
        <label>
          <span>Email address</span>
          <span className="panel-login-input">
            <Mail size={16} />
            <input
              autoComplete="username"
              name="email"
              type="email"
              required
              placeholder="you@example.com"
            />
          </span>
        </label>
        <label>
          <span>Password</span>
          <span className="panel-login-input">
            <LockKeyhole size={16} />
            <input
              autoComplete="current-password"
              name="password"
              type="password"
              required
              placeholder="Enter your password"
            />
          </span>
        </label>
        {error && (
          <p role="alert" className="portal-error">
            {error}
          </p>
        )}
        <button className="portal-primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
          <ArrowRight size={16} />
        </button>
      </form>
      {panel === "website" && (
        <div className="panel-login-foot">
          <Link to="/portal/$page" params={{ page: "forgot-password" }}>
            Forgot password?
          </Link>
          <span>
            New here?{" "}
            <Link to="/portal/$page" params={{ page: "register" }}>
              Create an account
            </Link>
          </span>
        </div>
      )}
      {panel === "vendor" && (
        <p className="panel-login-foot">
          Need a seller account?{" "}
          <Link to="/portal/$page" params={{ page: "vendor-apply" }}>
            Apply to sell
          </Link>
        </p>
      )}
      {panel === "admin" && <p className="panel-login-foot">Super Admin access only.</p>}
    </section>
  );
}
