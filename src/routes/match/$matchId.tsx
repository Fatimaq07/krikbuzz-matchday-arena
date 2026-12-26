import { createFileRoute, Link, notFound } from "@tanstack/react-router";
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
const deliveries = [
  {
    over: "18.2",
    result: "1",
    title: "Starc to Hardik Pandya, 1 run",
    text: "A full delivery outside off. Hardik drives it to long-off and rotates the strike.",
  },
  {
    over: "18.1",
    result: "4",
    title: "Starc to Hardik Pandya, FOUR!",
    text: "In the slot and punished! A clean drive through extra cover races away to the boundary.",
  },
  {
    over: "17.6",
    result: "6",
    title: "Cummins to Suryakumar Yadav, SIX!",
    text: "What a finish to the over. Suryakumar picks up the short ball and sends it over fine leg.",
  },
  {
    over: "17.5",
    result: "1",
    title: "Cummins to Hardik Pandya, 1 run",
    text: "Worked into the leg side for a comfortable single.",
  },
  {
    over: "17.4",
    result: "W",
    title: "Cummins to Rishabh Pant, OUT!",
    text: "A slower ball does the trick. Pant looks to clear long-on but finds the fielder.",
  },
  {
    over: "17.3",
    result: "4",
    title: "Cummins to Rishabh Pant, FOUR!",
    text: "A clever late cut finds the gap behind point. Beautiful placement.",
  },
];
export const Route = createFileRoute("/match/$matchId")({
  head: () =>
    metadata(
      "India vs Australia · Match centre",
      "Explore the demo match scoreboard, ball-by-ball commentary and cricket statistics.",
    ),
  loader: ({ params }) => {
    if (params.matchId !== "demo") throw notFound();
  },
  notFoundComponent: () => (
    <div className="page-content">
      <h1>Match not found</h1>
      <p>Only the sample match is available.</p>
      <Link className="button section-space" to="/live-matches">
        Explore matches
      </Link>
    </div>
  ),
  errorComponent: () => (
    <div className="page-content">
      <h1>Match unavailable</h1>
      <Link to="/live-matches">Back to matches</Link>
    </div>
  ),
  component: MatchCentre,
});
function MatchCentre() {
  return (
    <div className="page-content">
      <Link className="match-back" to="/live-matches">
        <ArrowLeft size={14} /> Back to matches
      </Link>
      <ConnectionNotice>
        Demo match · Fixed sample data. No live simulator or WebSocket is connected.
      </ConnectionNotice>
      <div className="two-columns">
        <div className="stack">
          <div className="match-big">
            <MatchCard />
          </div>
          <div className="stat-grid">
            <div className="stat-item">
              <span>CURRENT RUN RATE</span>
              <strong>10.15</strong>
            </div>
            <div className="stat-item">
              <span>PROJECTED SCORE</span>
              <strong>203</strong>
              <small>At current run rate</small>
            </div>
            <div className="stat-item">
              <span>BOUNDARIES</span>
              <strong>
                18 <small>4s</small> · 9 <small>6s</small>
              </strong>
            </div>
            <div className="stat-item">
              <span>INNINGS</span>
              <strong>1st</strong>
              <small>India batting</small>
            </div>
          </div>
          <Panel title="At the crease" icon={<Activity size={16} />}>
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
                  <tr>
                    <td>
                      <strong>Suryakumar Yadav *</strong>
                    </td>
                    <td>64</td>
                    <td>35</td>
                    <td>5</td>
                    <td>4</td>
                    <td>182.86</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Hardik Pandya</strong>
                    </td>
                    <td>22</td>
                    <td>12</td>
                    <td>2</td>
                    <td>1</td>
                    <td>183.33</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="content-pad">
              <p>
                Bowling: <strong>Mitchell Starc</strong> · 3.2 overs · 36 runs · 1 wicket · Economy
                10.80
              </p>
            </div>
          </Panel>
          <Panel
            title="Ball-by-ball commentary"
            icon={<Radio size={16} />}
            action={<Badge kind="neutral">SAMPLE FEED</Badge>}
          >
            {deliveries.map((d) => (
              <div className="commentary-item" key={d.over}>
                <span className="delivery-no">{d.over}</span>
                <Ball value={d.result} />
                <div>
                  <strong>{d.title}</strong>
                  <p>{d.text}</p>
                </div>
              </div>
            ))}
          </Panel>
        </div>
        <aside className="stack">
          <PredictionPromo />
          <Panel title="Recent balls">
            <div className="content-pad">
              <p>Over 18 · 12 runs</p>
              <div className="current-over">
                {["1", "0", "4", "W", "1", "6"].map((v, i) => (
                  <Ball key={i} value={v} />
                ))}
              </div>
              <p>Over 19 in progress · 5 runs</p>
              <div className="current-over">
                <Ball value="4" />
                <Ball value="1" />
              </div>
            </div>
          </Panel>
          <Panel title="Runs by over">
            <div className="content-pad">
              <p>Last 6 completed overs · Sample stats</p>
              <div
                className="chart"
                role="img"
                aria-label="Runs in overs 13 to 18: 8, 14, 6, 11, 9, 12"
              >
                {[8, 14, 6, 11, 9, 12].map((r, i) => (
                  <div className="chart-col" key={i} style={{ height: r * 7 }}>
                    <span>{i + 13}</span>
                  </div>
                ))}
              </div>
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
