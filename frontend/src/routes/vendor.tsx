import { createFileRoute } from "@tanstack/react-router";
import { SignIn } from "@/components/portal/SignIn";

export const Route = createFileRoute("/vendor")({
  component: VendorSignIn,
});

function VendorSignIn() {
  return <SignIn panel="vendor" />;
}
