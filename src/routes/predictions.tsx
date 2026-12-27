import { Suspense, useState } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Target, History, LockKeyhole, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { matchOptions, matchesOptions } from "@/lib/cricket-data";
import {
  BUCKETS,
  bucketLabel,
  POINTS_PER_CORRECT,
  predictionsKey,
  predictionStateOptions,
  type BucketValue,
} from "@/lib/fan-data";
import { useAuth } from "@/hooks/use-auth";
import { useMatchLive } from "@/hooks/use-match-live";
import { StoredMatchCard, MatchPending, MatchError, MatchMissing } from "@/components/match-data";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Badge, ConnectionNotice, metadata, PageHeading, Panel } from "@/components/cricket";
export const Route = createFileRoute("/predictions")({
  head: () =>
    metadata(
      "Over predictions",
      "Predict the runs in the next over and earn points on Krikbuzz Live.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(matchOptions("demo")),
  pendingComponent: MatchPending,
  errorComponent: MatchError,
  notFoundComponent: MatchMissing,
  component: Predictions,
});
const RESULT: Record<string, { text: string; kind: string }> = {
  pending: { text: "WAITING FOR THE OVER", kind: "neutral" },
  won: { text: "CORRECT", kind: "green" },
  lost: { text: "MISSED", kind: "orange" },
  void: { text: "CANCELLED", kind: "neutral" },
};
function Predictions() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [matchId, setMatchId] = useState("demo");
  const [bucket, setBucket] = useState<BucketValue | "">("");
  const [status, setStatus] = useState("");
  useMatchLive(matchId);
  const matches = useQuery(matchesOptions());
  const { data: match } = useSuspenseQuery(matchOptions("demo"));
  const state = useQuery(predictionStateOptions(matchId, user?.id));
  const liveMatches = (matches.data?.matches ?? [match.match]).filter((m) => m.status === "live");
  const target = state.data?.target ?? null;
  const mine = state.data?.predictions ?? [];
  const already = target
    ? mine.find((p) => p.innings === target.innings && p.over_number === target.over_number)
    : undefined;
  const settled = mine.filter((p) => p.status === "won" || p.status === "lost");
  const points = mine.reduce((sum, p) => sum + p.points, 0);
  const submit = useMutation({
    mutationFn: async (choice: BucketValue) => {
      const { data, error } = await supabase.rpc("submit_prediction", {
        _match_id: matchId,
        _bucket: choice,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onMutate: () => setStatus(""),
    onSuccess: (saved) => {
      setBucket("");
      setStatus(
        `Saved: ${bucketLabel(saved.bucket)} runs for over ${saved.over_number + 1} of innings ${saved.innings}. It is locked and will be scored when the over ends.`,
      );
    },
    onError: (error) => setStatus(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: predictionsKey(matchId) }),
  });
  return (
    <div className="page-content">
      <PageHeading
        title="Back your cricket instinct."
        text="One over. Three choices. Make your call."
        eyebrow="OVER PREDICTIONS"
      />
      <ConnectionNotice>
        Predictions are saved to your account and scored from the stored deliveries of the sample
        match. One prediction per over, locked once submitted.
      </ConnectionNotice>
      <div className="two-columns">
        <div className="stack">
          <Panel
            title="Predict the over"
            icon={<Target size={18} />}
            action={
              target ? (
                <Badge>OPEN</Badge>
              ) : (
                <Badge kind="orange">
                  <LockKeyhole size={11} /> {user ? "CLOSED" : loading ? "LOADING" : "SIGN IN"}
                </Badge>
              )
            }
          >
            <div className="content-pad">
              <div className="form-row">
                <div className="field">
                  <label id="match-label">Match</label>
                  <Select value={matchId} onValueChange={setMatchId}>
                    <SelectTrigger aria-labelledby="match-label">
                      <SelectValue placeholder="No match in progress" />
                    </SelectTrigger>
                    <SelectContent>
                      {liveMatches.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="field">
                  <label>Over to predict</label>
                  <p data-testid="prediction-target">
                    {target
                      ? `Over ${target.over_number + 1} · Innings ${target.innings}`
                      : loading || (user && state.isPending)
                        ? "Loading…"
                        : user
                          ? "No over is open"
                          : "Sign in to see the open over"}
                  </p>
                </div>
              </div>
              <h2>How many runs will be scored?</h2>
              <p>
                {target
                  ? `Pick a range for over ${target.over_number + 1}. It locks as soon as you submit, and closes when the over starts.`
                  : "Predictions open for the next over that has not started."}
              </p>
              <div className="prediction-buckets">
                {BUCKETS.map((b) => (
                  <button
                    key={b.value}
                    className="prediction-bucket"
                    aria-pressed={bucket === b.value}
                    disabled={!target || !!already}
                    onClick={() => {
                      setBucket(b.value);
                      setStatus("");
                    }}
                  >
                    <strong>{b.label}</strong>
                    <span>runs</span>
                  </button>
                ))}
              </div>
              {!user && !loading ? (
                <Link className="button primary full" to="/login">
                  Sign in to predict <Target size={16} />
                </Link>
              ) : (
                <button
                  className="button primary full"
                  disabled={!bucket || !target || !!already || submit.isPending}
                  onClick={() => bucket && submit.mutate(bucket)}
                >
                  {submit.isPending ? "Saving…" : "Submit my prediction"} <Target size={16} />
                </button>
              )}
              {already && !status && (
                <p className="form-status" role="status">
                  You predicted {bucketLabel(already.bucket)} runs for over{" "}
                  {already.over_number + 1}. It is locked until the over ends.
                </p>
              )}
              {status && (
                <p className="form-status" role="status">
                  {status}
                </p>
              )}
              {state.isError && (
                <p className="form-status" role="alert">
                  Your predictions could not be loaded. Please reload the page.
                </p>
              )}
            </div>
          </Panel>
          <Panel title="Your prediction history" icon={<History size={17} />}>
            {mine.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>OVER</th>
                      <th>YOUR CALL</th>
                      <th>ACTUAL RUNS</th>
                      <th>RESULT</th>
                      <th>POINTS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mine.map((p) => (
                      <tr key={p.id}>
                        <td>
                          {p.over_number + 1} <small>· Inn {p.innings}</small>
                        </td>
                        <td>{bucketLabel(p.bucket)}</td>
                        <td>{p.actual_runs ?? "—"}</td>
                        <td>
                          <Badge kind={RESULT[p.status]?.kind ?? "neutral"}>
                            {RESULT[p.status]?.text ?? p.status}
                          </Badge>
                        </td>
                        <td>{p.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <History size={28} />
                <h3>A fresh innings.</h3>
                <p>
                  {user
                    ? "No predictions yet. Your calls and their results will appear here."
                    : "Sign in to make predictions and see your history."}
                </p>
              </div>
            )}
          </Panel>
        </div>
        <aside className="stack">
          <Suspense fallback={<MatchPending />}>
            <StoredMatchCard id={matchId} compact />
          </Suspense>
          <Panel title="How it works" icon={<Trophy size={17} />}>
            <div className="content-pad">
              <p>
                1. The next over that has not started is open.
                <br />
                2. Pick 0–5, 6–10 or 11+ runs.
                <br />
                3. Submit once; it cannot be changed.
                <br />
                4. A correct call earns {POINTS_PER_CORRECT} points when the over ends.
              </p>
              <span className="sample-label">
                If an innings ends before the over is completed, that prediction is cancelled.
              </span>
            </div>
          </Panel>
          <Panel>
            <div className="content-pad">
              <p>YOUR POINTS</p>
              <h2 className="section-space" data-testid="my-points">
                {user ? points : "—"}
              </h2>
              <p>
                {user
                  ? `${settled.filter((p) => p.status === "won").length} correct of ${settled.length} scored predictions`
                  : "Sign in to earn points."}
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
