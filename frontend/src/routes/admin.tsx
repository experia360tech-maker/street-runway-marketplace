import { createFileRoute } from "@tanstack/react-router";
import { SignIn } from "@/components/portal/SignIn";

export const Route = createFileRoute("/admin")({
  component: AdminSignIn,
});

function AdminSignIn() {
  return <SignIn panel="admin" />;
}
