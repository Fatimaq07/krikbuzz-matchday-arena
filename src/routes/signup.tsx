import { createFileRoute } from "@tanstack/react-router";
import { AuthPreview } from "@/components/auth-preview";
import { metadata } from "@/components/cricket";
export const Route = createFileRoute("/signup")({
  head: () =>
    metadata(
      "Sign up",
      "Preview the Krikbuzz Live sign-up interface. Account services are not connected.",
    ),
  component: () => <AuthPreview signup />,
});
