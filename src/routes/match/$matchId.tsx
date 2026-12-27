import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Activity, Sparkles, Radio } from "lucide-react";
import {
  Ball,
  Badge,
  ConnectionNotice,
  MatchCard,
  metadata,
  Panel,
  PredictionPromo,
} from "@/components/cricket";
import { MatchPending, MatchError, MatchMissing } from "@/components/match-data";
import { matchOptions, ballsOptions, deliveryLabel, runsByOver } from "@/lib/cricket-data";
import { useMatchLive, type LiveStatus } from "@/hooks/use-match-live";
export const Route = createFileRoute("/match/$matchId")({
  head: () =>
    metadata(
      "Match centre",
      "Live cricket scorecards, player statistics and ball-by-ball history on Krikbuzz Live.",
    ),
  loader: async ({ params, context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(matchOptions(params.matchId)),
      context.queryClient.ensureQueryData(ballsOptions(params.matchId)),
    ]);
  },
  pendingComponent: MatchPending,
  notFoundComponent: MatchMissing,
  errorComponent: MatchError,
  component: MatchCentre,
});
function LiveNotice({ status }: { status: LiveStatus }) {
  return (
    <div role="status" aria-live="polite">
      <ConnectionNotice>
        {status === "live" && (
          <>
            Live updates on · New deliveries appear here as soon as they are stored. This is a
            sample match played by the server simulator, not a real fixture.
          </>
        )}
        {status === "connecting" && <>Connecting to live updates…</>}
        {status === "reconnecting" && (
          <>Connection lost · Reconnecting. Missed deliveries are loaded in order when it returns.</>
        )}
        {status === "signed-out" && (
          <>
            Stored sample match · <Link to="/login">Sign in</Link> to receive live updates. Until
            then, reload to see new deliveries.
          </>
        )}
      </ConnectionNotice>
    </div>
  );
}
function MatchCentre() {
  const { matchId } = Route.useParams();
  const live = useMatchLive(matchId);
  const { data } = useSuspenseQuery(matchOptions(matchId));
  const { data: balls } = useSuspenseQuery(ballsOptions(matchId));
  const { match, scorecard: score, players } = data;
  const inningsBalls = balls.filter((b) => b.innings === match.current_innings);
  const batters = players.filter(
    (p) => p.team === match.batting_team && (p.balls_faced > 0 || p.dismissed),
  );
  const bowlers = players.filter(
    (p) => p.team === match.bowling_team && (p.bowling_legal_balls > 0 || p.runs_conceded > 0),
  );
  const groups = runsByOver(balls, match.current_innings);
  const completed = groups.filter((g) => g.legal === 6).slice(-6);
  return (
    <div className="page-content">
      <Link className="match-back" to="/live-matches">
        <ArrowLeft size={14} /> Back to matches
      </Link>
      <LiveNotice status={live} />
      <div className="two-columns">
        <div className="stack">
          <div className="match-big">
            <MatchCard data={data} />
          </div>
          {!score ? (
            <Panel>
              <p className="content-pad">No scorecard available.</p>
            </Panel>
          ) : (
            <div className="stat-grid">
              <div className="stat-item">
                <span>CURRENT RUN RATE</span>
                <strong>{Number(score.run_rate ?? 0).toFixed(2)}</strong>
              </div>
              <div className="stat-item">
                <span>PROJECTED SCORE</span>
                <strong>
                  {score.legal_balls ? Math.round(Number(score.run_rate ?? 0) * 20) : "—"}
                </strong>
                <small>At current run rate · Estimate</small>
              </div>
              <div className="stat-item">
                <span>BOUNDARIES</span>
                <strong>
                  {inningsBalls.filter((b) => b.batter_runs === 4).length} <small>4s</small> ·{" "}
                  {inningsBalls.filter((b) => b.batter_runs === 6).length} <small>6s</small>
                </strong>
              </div>
              <div className="stat-item">
                <span>INNINGS</span>
                <strong>{match.current_innings === 1 ? "1st" : "2nd"}</strong>
                <small>{match.batting_team} batting</small>
              </div>
            </div>
          )}
          <Panel title="Batting scorecard" icon={<Activity size={16} />}>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>BATTER</th>
                    <th>R</th>
                    <th>B</th>
                    <th>4s</th>
                    <th>6s</th>
                    <th>SR</th>
                  </tr>
                </thead>
                <tbody>
                  {batters.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                        <small>{p.dismissed ? " · Out" : " · Not out"}</small>
                      </td>
                      <td>{p.batting_runs}</td>
                      <td>{p.balls_faced}</td>
                      <td>{p.fours}</td>
                      <td>{p.sixes}</td>
                      <td>
                        {p.balls_faced
                          ? ((p.batting_runs * 100) / p.balls_faced).toFixed(2)
                          : "0.00"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!batters.length && <p className="content-pad">No batting statistics yet.</p>}
            <div className="content-pad">
              {bowlers.map((p) => (
                <p key={p.id}>
                  Bowling: <strong>{p.name}</strong> · {Math.floor(p.bowling_legal_balls / 6)}.
                  {p.bowling_legal_balls % 6} overs · {p.runs_conceded} runs · {p.bowling_wickets}{" "}
                  wickets · Economy{" "}
                  {p.bowling_legal_balls
                    ? ((p.runs_conceded * 6) / p.bowling_legal_balls).toFixed(2)
                    : "0.00"}
                </p>
              ))}
              {!bowlers.length && <p>No bowling statistics yet.</p>}
            </div>
          </Panel>
          <Panel
            title="Ball-by-ball commentary"
            icon={<Radio size={16} />}
            action={<Badge kind="neutral">STORED HISTORY</Badge>}
          >
            {balls.length ? (
              [...balls].reverse().map((b) => (
                <div className="commentary-item" key={b.id}>
                  <span className="delivery-no">
                    {b.over_number}.{b.ball_number}
                    <small>
                      {" "}
                      · #{b.seq} · Inn {b.innings}
                    </small>
                  </span>
                  <Ball value={deliveryLabel(b)} />
                  <div>
                    <strong>
                      {b.bowler} to {b.batter} · {deliveryLabel(b)}
                    </strong>
                    <p>{b.commentary || "No commentary stored for this delivery."}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="content-pad">No deliveries recorded yet.</p>
            )}
          </Panel>
        </div>
        <aside className="stack">
          <PredictionPromo />
          <Panel title="Recent balls">
            <div className="content-pad">
              {groups.slice(-2).map((g) => (
                <div key={g.over}>
                  <p>
                    Over {g.over + 1} · {g.runs} runs
                    {g.legal === 6 ? " · Complete" : " · In progress"}
                  </p>
                  <div className="current-over">
                    {inningsBalls
                      .filter((b) => b.over_number === g.over)
                      .map((b) => (
                        <Ball key={b.id} value={deliveryLabel(b)} />
                      ))}
                  </div>
                </div>
              ))}
              {!groups.length && <p>No deliveries in this innings.</p>}
            </div>
          </Panel>
          <Panel title="Runs by over">
            <div className="content-pad">
              <p>Last {completed.length} completed overs · Stored stats</p>
              {completed.length ? (
                <div
                  className="chart"
                  role="img"
                  aria-label={`Runs by completed over: ${completed.map((g) => `${g.over + 1}: ${g.runs}`).join(", ")}`}
                >
                  {completed.map((g) => (
                    <div
                      className="chart-col"
                      key={g.over}
                      style={{ height: Math.max(4, g.runs * 7) }}
                    >
                      <span>{g.over + 1}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No completed overs yet.</p>
              )}
            </div>
          </Panel>
          <Panel title="Innings scorecards">
            <div className="content-pad">
              {data.scorecards.map((s) => (
                <p key={s.innings}>
                  Innings {s.innings} · {s.batting_team}:{" "}
                  <strong>
                    {s.total_runs}/{s.wickets}
                  </strong>{" "}
                  ({s.overs} overs) · RR {Number(s.run_rate ?? 0).toFixed(2)}
                </p>
              ))}
            </div>
          </Panel>
          <Panel title="AI commentary" icon={<Sparkles size={16} />}>
            <div className="empty-state">
              <Sparkles size={26} />
              <h3>The insights come next.</h3>
              <p>AI commentary is not connected yet. No generated commentary is being shown.</p>
              <Link className="button section-space" to="/ask-ai">
                Explore Match AI
              </Link>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
