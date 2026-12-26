import { createFileRoute } from "@tanstack/react-router";
import { HomePage, metadata } from "@/components/cricket";
export const Route = createFileRoute("/")({
  head: () =>
    metadata(
      "Your cricket home",
      "Cricket scores, over predictions, fan conversations and match insights. Explore the Krikbuzz Live frontend demo.",
    ),
  component: HomePage,
});
