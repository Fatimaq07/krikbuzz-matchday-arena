import { createFileRoute, Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import {
  Avatar,
  Badge,
  ConnectionNotice,
  leaders,
  metadata,
  PageHeading,
  Panel,
} from "@/components/cricket";
export const Route = createFileRoute("/leaderboard")({
  head: () =>
    metadata("Leaderboard", "Explore sample global cricket prediction rankings on Krikbuzz Live."),
  component: Leaderboard,
});
function Leaderboard() {
  return (
    <div className="page-content">
      <PageHeading
        title="Cricket IQ. On the record."
        text="The sharpest instincts rise to the top."
        eyebrow="THE LEADERBOARD"
      />
      <ConnectionNotice>
        These are fictional sample rankings, not real users or earned points.
      </ConnectionNotice>
      <div className="stat-grid">
        <div className="stat-item">
          <span>DEMO LEADER</span>
          <strong>CricketKing</strong>
        </div>
        <div className="stat-item">
          <span>TOP SAMPLE SCORE</span>
          <strong>
            2,450 <small>pts</small>
          </strong>
        </div>
        <div className="stat-item">
          <span>SAMPLE PLAYERS</span>
          <strong>5</strong>
        </div>
        <div className="stat-item">
          <span>YOUR RANK</span>
          <strong>—</strong>
          <small>Prediction scoring not connected</small>
        </div>
      </div>
      <Panel
        title="Global rankings"
        icon={<Trophy className="text-warning" size={18} />}
        action={<Badge kind="neutral">SAMPLE DATA</Badge>}
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>RANK</th>
                <th>PLAYER</th>
                <th>CORRECT PREDICTIONS</th>
                <th>TOTAL POINTS</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((l, i) => (
                <tr key={l.name}>
                  <td>
                    <span className={i === 0 ? "text-warning" : ""}>
                      {i === 0 ? "♛ " : ""}
                      {i + 1}
                    </span>
                  </td>
                  <td>
                    <div className="table-user">
                      <Avatar initials={l.initials} color={l.color} />
                      <strong>{l.name}</strong>
                      {i === 0 && <Badge>TOP PLAYER</Badge>}
                    </div>
                  </td>
                  <td>{l.correct}</td>
                  <td>
                    <strong className="text-primary">{l.points.toLocaleString()}</strong>{" "}
                    <span className="text-muted-foreground">pts</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
              Your own rank will appear once prediction scoring is connected.
            </p>
          </div>
          <Link className="button primary" to="/predictions">
            Explore predictions
          </Link>
        </div>
      </Panel>
    </div>
  );
}
