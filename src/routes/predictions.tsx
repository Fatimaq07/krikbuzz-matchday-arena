import { useSuspenseQuery } from "@tanstack/react-query";
import { matchOptions } from "@/lib/cricket-data";
import { StoredMatchCard, MatchPending, MatchError, MatchMissing } from "@/components/match-data";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Target, History, LockKeyhole, Trophy } from "lucide-react";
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
      "Explore over-run predictions and friendly cricket competition in the Krikbuzz Live frontend demo.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(matchOptions("demo")),
  pendingComponent: MatchPending,
  errorComponent: MatchError,
  notFoundComponent: MatchMissing,
  component: Predictions,
});
function Predictions() {
  const { data } = useSuspenseQuery(matchOptions("demo"));
  const [bucket, setBucket] = useState("");
  const [innings, setInnings] = useState("1");
  const [over, setOver] = useState(
    String(Math.min(20, Math.floor((data.scorecard?.legal_balls ?? 0) / 6) + 1)),
  );
  const [status, setStatus] = useState("");
  return (
    <div className="page-content">
      <PageHeading
        title="Back your cricket instinct."
        text="One over. Three choices. Make your call."
        eyebrow="OVER PREDICTIONS"
      />
      <ConnectionNotice>
        Preview only. Predictions are not submitted or scored; lock status will come from the match
        service.
      </ConnectionNotice>
      <div className="two-columns">
        <div className="stack">
          <Panel
            title="Predict the over"
            icon={<Target size={18} />}
            action={
              <Badge kind="orange">
                <LockKeyhole size={11} /> PREVIEW ONLY
              </Badge>
            }
          >
            <div className="content-pad">
              <div className="form-row">
                <div className="field">
                  <label id="innings-label">Innings</label>
                  <Select value={innings} onValueChange={setInnings}>
                    <SelectTrigger aria-labelledby="innings-label">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1st innings · India</SelectItem>
                      <SelectItem value="2">2nd innings · Australia</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="field">
                  <label id="over-label">Over</label>
                  <Select value={over} onValueChange={setOver}>
                    <SelectTrigger aria-labelledby="over-label">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 20 }, (_, i) => String(i + 1)).map((o) => (
                        <SelectItem key={o} value={o}>
                          Over {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <h2>How many runs will be scored?</h2>
              <p>
                Select your bucket for over {over} of innings {innings}.
              </p>
              <div className="prediction-buckets">
                {["0–5", "6–10", "11+"].map((b) => (
                  <button
                    key={b}
                    className="prediction-bucket"
                    aria-pressed={bucket === b}
                    onClick={() => {
                      setBucket(b);
                      setStatus("");
                    }}
                  >
                    <strong>{b}</strong>
                    <span>runs</span>
                  </button>
                ))}
              </div>
              <button
                className="button primary full"
                disabled={!bucket}
                onClick={() =>
                  setStatus(
                    `You selected ${bucket} runs for over ${over}. This is a preview only; your prediction has not been saved.`,
                  )
                }
              >
                Preview my prediction <Target size={16} />
              </button>
              {status && (
                <p className="form-status" role="status">
                  {status}
                </p>
              )}
            </div>
          </Panel>
          <Panel title="Your prediction history" icon={<History size={17} />}>
            <div className="empty-state">
              <History size={28} />
              <h3>A fresh innings.</h3>
              <p>No saved predictions. Your history will appear once predictions are connected.</p>
            </div>
          </Panel>
        </div>
        <aside className="stack">
          <StoredMatchCard id="demo" compact />
          <Panel title="How it works" icon={<Trophy size={17} />}>
            <div className="content-pad">
              <p>
                1. Choose the innings and over.
                <br />
                2. Pick 0–5, 6–10 or 11+ runs.
                <br />
                3. Submit before the over locks.
                <br />
                4. See results on the leaderboard.
              </p>
              <span className="sample-label">Scoring and submission coming with integration.</span>
            </div>
          </Panel>
          <Panel>
            <div className="content-pad">
              <p>YOUR POINTS</p>
              <h2 className="section-space">—</h2>
              <p>Prediction points are not connected.</p>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
