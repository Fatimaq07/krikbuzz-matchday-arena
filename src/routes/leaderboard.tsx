import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import { z } from "zod";
import { initialsOf, leaderboardOptions } from "@/lib/fan-data";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, Badge, ConnectionNotice, metadata, PageHeading, Panel } from "@/components/cricket";
const COLORS = ["green", "violet", "orange", "blue"];
export const Route = createFileRoute("/leaderboard")({
  head: () =>
    metadata("Leaderboard", "Cricket prediction rankings from scored predictions on Krikbuzz Live."),
  validateSearch: z.object({ scope: z.string().optional() }),
  component: Leaderboard,
});
function Leaderboard() {
  const { user } = useAuth();
  const { scope } = Route.useSearch();
  const matchId = scope === "demo" ? "demo" : null;
  const board = useQuery(leaderboardOptions(matchId, user?.id));
  const rows = board.data ?? [];
  const top = rows[0];
  const me = rows.find((r) => r.is_me);
  return (
    <div className="page-content">
      <PageHeading
        title="Cricket IQ. On the record."
        text="The sharpest instincts rise to the top."
        eyebrow="THE LEADERBOARD"
      />
      <ConnectionNotice>
        Rankings come from scored predictions on the sample match. Ties share a rank. Names are
        shortened to a first name and initial.
      </ConnectionNotice>
      <div className="tabs-row">
        <Link to="/leaderboard" className={matchId ? "" : "active"}>
          Overall
        </Link>
        <Link to="/leaderboard" search={{ scope: "demo" }} className={matchId ? "active" : ""}>
          Demo match
        </Link>
      </div>
      <div className="stat-grid">
        <div className="stat-item">
          <span>LEADER</span>
          <strong>{top?.display_name ?? "—"}</strong>
        </div>
        <div className="stat-item">
          <span>TOP SCORE</span>
          <strong>
            {top ? top.points.toLocaleString() : "—"} <small>pts</small>
          </strong>
        </div>
        <div className="stat-item">
          <span>RANKED PLAYERS</span>
          <strong>{rows.length}</strong>
        </div>
        <div className="stat-item">
          <span>YOUR RANK</span>
          <strong data-testid="my-rank">{me ? `#${me.place}` : "—"}</strong>
          <small>
            {me
              ? `${me.points} pts · ${me.correct}/${me.total} correct`
              : user
                ? "No scored predictions yet"
                : "Sign in to see your rank"}
          </small>
        </div>
      </div>
      <Panel
        title={matchId ? "Demo match rankings" : "Overall rankings"}
        icon={<Trophy className="text-warning" size={18} />}
        action={<Badge kind="neutral">SCORED PREDICTIONS</Badge>}
      >
        {board.isPending ? (
          <p className="content-pad" role="status">
            Loading rankings…
          </p>
        ) : board.isError ? (
          <p className="content-pad" role="alert">
            Rankings could not be loaded. Please reload the page.
          </p>
        ) : rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>RANK</th>
                  <th>PLAYER</th>
                  <th>CORRECT</th>
                  <th>PREDICTIONS</th>
                  <th>ACCURACY</th>
                  <th>TOTAL POINTS</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l, i) => (
                  <tr key={`${l.place}-${l.display_name}-${i}`}>
                    <td>
                      <span className={l.place === 1 ? "text-warning" : ""}>
                        {l.place === 1 ? "♛ " : ""}
                        {l.place}
                      </span>
                    </td>
                    <td>
                      <div className="table-user">
                        <Avatar
                          initials={initialsOf(l.display_name)}
                          color={COLORS[i % COLORS.length] ?? "green"}
                        />
                        <strong>{l.display_name}</strong>
                        {l.is_me && <Badge>YOU</Badge>}
                      </div>
                    </td>
                    <td>{l.correct}</td>
                    <td>{l.total}</td>
                    <td>{Number(l.accuracy).toFixed(1)}%</td>
                    <td>
                      <strong className="text-primary">{l.points.toLocaleString()}</strong>{" "}
                      <span className="text-muted-foreground">pts</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Trophy size={28} />
            <h3>No rankings yet.</h3>
            <p>Rankings appear once a predicted over has finished and been scored.</p>
          </div>
        )}
      </Panel>
      <Panel className="section-space">
        <div
          className="content-pad"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2>Your place is waiting.</h2>
            <p className="text-muted-foreground">
              Predict the next over. A correct call earns 10 points.
            </p>
          </div>
          <Link className="button primary" to="/predictions">
            Make a prediction
          </Link>
        </div>
      </Panel>
    </div>
  );
}
