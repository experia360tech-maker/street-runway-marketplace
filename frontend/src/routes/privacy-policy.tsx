import { createFileRoute } from "@tanstack/react-router";
import PolicyPage from "@/components/PolicyPage";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({ meta: [{ title: "Privacy Policy | Street Runway" }] }),
  component: () => <PolicyPage path="/privacy-policy" />,
});
