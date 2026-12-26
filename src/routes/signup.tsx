import { createFileRoute } from "@tanstack/react-router";
import { AuthPreview } from "@/components/auth-preview";
import { metadata } from "@/components/cricket";
export const Route = createFileRoute("/signup")({
  head: () => metadata("Sign up", "Create your Krikbuzz Live account with email and password."),
  component: () => <AuthPreview signup />,
});
