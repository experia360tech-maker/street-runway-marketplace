import { createFileRoute } from "@tanstack/react-router";
import { PanelLogin } from "@/components/portal/PanelLogin";

export const Route = createFileRoute("/admin")({
  component: AdminSignIn,
});

function AdminSignIn() {
  return (
    <main className="portal-page">
      <div className="portal-wrap">
        <div className="portal-kicker">STREET RUNWAY / ADMIN</div>
        <h1>Admin access</h1>
        <PanelLogin panel="admin" />
      </div>
    </main>
  );
}
