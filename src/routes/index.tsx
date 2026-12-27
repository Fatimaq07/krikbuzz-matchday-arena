import { useSuspenseQuery } from "@tanstack/react-query";
import { matchesOptions, matchOptions } from "@/lib/cricket-data";
import { MatchPending, MatchError, MatchMissing } from "@/components/match-data";
import { createFileRoute } from "@tanstack/react-router";
import { HomePage, metadata } from "@/components/cricket";
export const Route = createFileRoute("/")({
  head: () =>
    metadata(
      "Your cricket home",
      "Cricket scores, over predictions, fan conversations and match insights. Explore the Krikbuzz Live frontend demo.",
    ),
  loader: async ({ context }) => {
    const data = await context.queryClient.ensureQueryData(matchesOptions());
    await Promise.all(
      data.matches.map((m) => context.queryClient.ensureQueryData(matchOptions(m.id))),
    );
  },
  pendingComponent: MatchPending,
  errorComponent: MatchError,
  notFoundComponent: MatchMissing,
  component: Home,
});

function Home() {
  const { data } = useSuspenseQuery(matchesOptions());
  return <HomePage matchIds={data.matches.map((m) => m.id)} />;
}
