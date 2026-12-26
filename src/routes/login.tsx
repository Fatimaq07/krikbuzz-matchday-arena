import { createFileRoute } from "@tanstack/react-router";
import { AuthPreview } from "@/components/auth-preview";
import { metadata } from "@/components/cricket";
export const Route = createFileRoute("/login")({
  head: () =>
    metadata(
      "Log in",
      "Preview the Krikbuzz Live login interface. Account services are not connected.",
    ),
  component: AuthPreview,
});
