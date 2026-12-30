import { createFileRoute } from "@tanstack/react-router";
import PolicyPage from "@/components/PolicyPage";

export const Route = createFileRoute("/terms-and-conditions")({
  head: () => ({ meta: [{ title: "Terms & Conditions | Street Runway" }] }),
  component: () => <PolicyPage path="/terms-and-conditions" />,
});
