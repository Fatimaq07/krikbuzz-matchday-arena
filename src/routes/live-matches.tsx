import { createFileRoute, Link } from "@tanstack/react-router";
import { Fixtures, MatchCard, PageHeading, ConnectionNotice, metadata } from "@/components/cricket";
export const Route = createFileRoute("/live-matches")({
  head: () =>
    metadata(
      "Live matches",
      "Explore the sample cricket match and upcoming fixtures in Krikbuzz Live.",
    ),
  component: LiveMatches,
});
function LiveMatches() {
  return (
    <div className="page-content">
      <PageHeading
        title="The action starts here."
        text="Your front-row seat to every match."
        eyebrow="MATCH CENTRAL"
      />
      <ConnectionNotice>
        This is a frontend demo. Scores are sample data, not a live feed.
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
        <MatchCard />
        <div className="section-heading section-space" id="upcoming">
          <h2>Coming up next</h2>
          <span>Sample schedule</span>
        </div>
        <Fixtures />
      </div>
    </div>
  );
}
