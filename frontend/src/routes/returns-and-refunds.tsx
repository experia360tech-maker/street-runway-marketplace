import { createFileRoute } from "@tanstack/react-router";
import PolicyPage from "@/components/PolicyPage";

export const Route = createFileRoute("/returns-and-refunds")({
  head: () => ({ meta: [{ title: "Returns & Refunds | Street Runway" }] }),
  component: () => <PolicyPage path="/returns-and-refunds" />,
});
