import { useSuspenseQuery } from "@tanstack/react-query";
import { matchesOptions, matchOptions } from "@/lib/cricket-data";
import { StoredMatchCard, MatchPending, MatchError, MatchMissing } from "@/components/match-data";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Fixtures, PageHeading, ConnectionNotice, metadata } from "@/components/cricket";
export const Route = createFileRoute("/live-matches")({
  head: () =>
    metadata(
      "Live matches",
      "Explore the sample cricket match and upcoming fixtures in Krikbuzz Live.",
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
  component: LiveMatches,
});
function LiveMatches() {
  const { data } = useSuspenseQuery(matchesOptions());
  return (
    <div className="page-content">
      <PageHeading
        title="The action starts here."
        text="Your front-row seat to every match."
        eyebrow="MATCH CENTRAL"
      />
      <ConnectionNotice>
        Scores come from stored sample matches, not a real feed. Open a match while signed in to follow
        new deliveries live.
      </ConnectionNotice>
      <div className="tabs-row">
        <Link to="/live-matches" className="active">
          Demo match
        </Link>
        <Link to="/live-matches" hash="upcoming">
          Upcoming fixtures
        </Link>
      </div>
      <div style={{ maxWidth: 760 }}>
        {data.matches.length ? (
          data.matches.map((m) => <StoredMatchCard key={m.id} id={m.id} />)
        ) : (
          <p>No stored matches yet.</p>
        )}
        <div className="section-heading section-space" id="upcoming">
          <h2>Coming up next</h2>
          <span>Sample schedule</span>
        </div>
        <Fixtures />
      </div>
    </div>
  );
}
