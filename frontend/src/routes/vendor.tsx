import { createFileRoute } from "@tanstack/react-router";
import { PanelLogin } from "@/components/portal/PanelLogin";

export const Route = createFileRoute("/vendor")({
  component: VendorSignIn,
});

function VendorSignIn() {
  return <PanelLogin panel="vendor" />;
}
