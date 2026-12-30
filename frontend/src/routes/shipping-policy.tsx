import { createFileRoute } from "@tanstack/react-router";
import PolicyPage from "@/components/PolicyPage";

export const Route = createFileRoute("/shipping-policy")({
  head: () => ({ meta: [{ title: "Shipping Policy | Street Runway" }] }),
  component: () => <PolicyPage path="/shipping-policy" />,
});
