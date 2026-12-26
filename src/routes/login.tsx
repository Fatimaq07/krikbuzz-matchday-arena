import { createFileRoute } from "@tanstack/react-router";
import { AuthPreview } from "@/components/auth-preview";
import { metadata } from "@/components/cricket";
export const Route = createFileRoute("/login")({
  head: () => metadata("Log in", "Log in securely to your Krikbuzz Live account."),
  component: AuthPreview,
});
