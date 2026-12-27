import { useSuspenseQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { matchOptions } from "@/lib/cricket-data";
import { MatchCard } from "./cricket";
export function StoredMatchCard({ id, compact = false }: { id: string; compact?: boolean }) {
  const { data } = useSuspenseQuery(matchOptions(id));
  return <MatchCard data={data} compact={compact} />;
}
export function MatchPending() {
  return (
    <div className="content-pad" role="status">
      Loading match data…
    </div>
  );
}
export function MatchMissing() {
  return (
    <div className="page-content">
      <h1>Match not found</h1>
      <Link to="/live-matches">Back to matches</Link>
    </div>
  );
}
export function MatchError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const boundary = useQueryErrorResetBoundary();
  return (
    <div className="page-content" role="alert">
      <h1>Match unavailable</h1>
      <p>Stored match data could not be loaded. No sample scores have been substituted.</p>
      <button
        className="button"
        onClick={() => {
          boundary.reset();
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </div>
  );
}
