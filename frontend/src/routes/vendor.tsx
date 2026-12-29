import { createFileRoute } from "@tanstack/react-router";
import { PanelLogin } from "@/components/portal/PanelLogin";

export const Route = createFileRoute("/vendor")({
  component: VendorSignIn,
});

function VendorSignIn() {
  return (
    <main className="portal-page">
      <div className="portal-wrap">
        <div className="portal-kicker">STREET RUNWAY / VENDOR</div>
        <h1>Vendor access</h1>
        <PanelLogin panel="vendor" />
      </div>
    </main>
  );
}
