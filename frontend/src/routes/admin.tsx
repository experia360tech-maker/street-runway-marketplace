import { createFileRoute } from "@tanstack/react-router";
import { PanelLogin } from "@/components/portal/PanelLogin";

export const Route = createFileRoute("/admin")({
  component: AdminSignIn,
});

function AdminSignIn() {
  return <PanelLogin panel="admin" />;
}
