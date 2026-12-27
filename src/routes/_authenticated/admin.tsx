import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { verifyAdminAccess } from "@/lib/account.functions";
import { controlSimulator, getSimulatorState } from "@/lib/simulator.functions";
import { ballsOptions, deliveryLabel, matchOptions } from "@/lib/cricket-data";
import { simulatorKey, useMatchLive } from "@/hooks/use-match-live";
import { chatReportsKey } from "@/lib/fan-data";
import { Play, Pause, Square, Shield, Activity } from "lucide-react";
import { Badge, ConnectionNotice, metadata, PageHeading, Panel } from "@/components/cricket";
const MATCH_ID = "demo";
type Action = "start" | "pause" | "resume" | "stop";
export const Route = createFileRoute("/_authenticated/admin")({
  head: () =>
    metadata(
      "Match administration",
      "Protected administration area for the demo match simulator on Krikbuzz Live.",
    ),
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/login" });
    const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (error || !data) throw redirect({ to: "/account" });
  },
  loader: () => verifyAdminAccess(),
  errorComponent: () => (
    <div className="page-content">
      <h1>Admin access unavailable</h1>
      <p>Your permissions could not be verified.</p>
    </div>
  ),
  notFoundComponent: () => <div className="page-content">Admin page not found.</div>,
  component: Admin,
});
function Admin() {
  const queryClient = useQueryClient();
  const live = useMatchLive(MATCH_ID);
  const loadState = useServerFn(getSimulatorState);
  const control = useServerFn(controlSimulator);
  const [message, setMessage] = useState("");
  const simulator = useQuery({ queryKey: simulatorKey(MATCH_ID), queryFn: () => loadState() });
  const match = useQuery(matchOptions(MATCH_ID));
  const balls = useQuery(ballsOptions(MATCH_ID));
  const change = useMutation({
    mutationFn: (action: Action) => control({ data: { action } }),
    onMutate: () => setMessage(""),
    onSuccess: (result) => {
      if (!result.ok) setMessage(result.error);
    },
    onError: () => setMessage("The simulator could not be changed. Please try again."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: simulatorKey(MATCH_ID) }),
  });
  const reports = useQuery({
    queryKey: chatReportsKey,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_chat_reports");
      if (error) throw new Error("Reports could not be loaded.");
      return data;
    },
  });
  const removeMessage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("moderate_chat_message", { _message_id: id });
      if (error) throw new Error(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: chatReportsKey }),
  });
  const status = simulator.data?.status;
  const score = match.data?.scorecard;
  const matchLive = match.data?.match.status === "live";
  const busy = change.isPending || !status;
  const recent = [...(balls.data ?? [])].reverse().slice(0, 6);
  return (
    <div className="page-content">
      <PageHeading
        title="Behind the matchday."
        text="Run the demo match and watch every stored delivery."
        eyebrow="MATCH ADMINISTRATION"
      />
      <ConnectionNotice>
        Admin access is verified. The simulator plays the sample demo match on the server, one
        stored delivery every three seconds. It is not a real fixture.
      </ConnectionNotice>
      <div className="stat-grid">
        <div className="stat-item">
          <span>DEMO MATCH ID</span>
          <strong>{MATCH_ID}</strong>
        </div>
        <div className="stat-item">
          <span>MATCH STATUS</span>
          <strong>{match.data ? (matchLive ? "In progress" : "Completed") : "—"}</strong>
        </div>
        <div className="stat-item">
          <span>SIMULATOR</span>
          <strong data-testid="simulator-status">
            {status ? status[0]?.toUpperCase() + status.slice(1) : "—"}
          </strong>
          <small>{simulator.data?.deliveries_generated ?? 0} deliveries generated</small>
        </div>
        <div className="stat-item">
          <span>CURRENT SCORE</span>
          <strong>{score ? `${score.total_runs}/${score.wickets}` : "—"}</strong>
          <small>{score ? `${score.overs} overs · Innings ${score.innings}` : "No scorecard"}</small>
        </div>
      </div>
      <div className="two-columns">
        <div className="stack">
          <Panel
            title="Simulator controls"
            icon={<Activity size={18} />}
            action={
              <Badge kind={live === "live" ? "green" : "neutral"}>
                {live === "live" ? "LIVE UPDATES ON" : "CONNECTING"}
              </Badge>
            }
          >
            <div className="content-pad">
              <p>{match.data?.match.name ?? "Demo match"}</p>
              <div className="admin-controls">
                {status === "paused" ? (
                  <button
                    className="button primary"
                    disabled={busy || !matchLive}
                    onClick={() => change.mutate("resume")}
                  >
                    <Play size={15} /> Resume simulator
                  </button>
                ) : (
                  <button
                    className="button primary"
                    disabled={busy || status !== "stopped" || !matchLive}
                    onClick={() => change.mutate("start")}
                  >
                    <Play size={15} /> Start simulator
                  </button>
                )}
                <button
                  className="button"
                  disabled={busy || status !== "running"}
                  onClick={() => change.mutate("pause")}
                >
                  <Pause size={15} /> Pause simulator
                </button>
                <button
                  className="button"
                  disabled={busy || (status !== "running" && status !== "paused")}
                  onClick={() => change.mutate("stop")}
                >
                  <Square size={15} /> Stop simulator
                </button>
              </div>
              {message && <p role="alert">{message}</p>}
              {simulator.isError && <p role="alert">Simulator state could not be loaded.</p>}
              {simulator.data?.last_error && (
                <p role="alert">Paused after an error: {simulator.data.last_error}</p>
              )}
              <span className="sample-label">
                {status === "running" &&
                  `On strike: ${simulator.data?.striker ?? "next batter"} · Bowling: ${simulator.data?.bowler ?? "next bowler"}. If deliveries stop while this shows Running, pause and resume to restart it.`}
                {status === "paused" && "Paused. No deliveries are being generated."}
                {status === "stopped" && "Stopped. No deliveries are being generated."}
                {status === "finished" &&
                  "The demo match is complete. Stored history is permanent, so it cannot be replayed."}
              </span>
            </div>
          </Panel>
          <Panel
            title="Recent delivery history"
            action={<Badge kind="neutral">STORED DELIVERIES</Badge>}
          >
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>DELIVERY</th>
                    <th>BOWLER</th>
                    <th>BATTER</th>
                    <th>RESULT</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((b) => (
                    <tr key={b.id}>
                      <td>
                        {b.over_number}.{b.ball_number} <small>#{b.seq}</small>
                      </td>
                      <td>{b.bowler}</td>
                      <td>{b.batter}</td>
                      <td>{deliveryLabel(b)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!recent.length && <p className="content-pad">No deliveries recorded yet.</p>}
          </Panel>
          <Panel
            title="Reported chat messages"
            action={<Badge kind="neutral">{reports.data?.length ?? 0} OPEN</Badge>}
          >
            {reports.data?.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>FAN</th>
                      <th>MESSAGE</th>
                      <th>REPORTS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.data.map((r) => (
                      <tr key={r.message_id}>
                        <td>{r.author_name}</td>
                        <td>{r.body}</td>
                        <td>{r.reports}</td>
                        <td>
                          <button
                            className="button"
                            disabled={removeMessage.isPending}
                            onClick={() => removeMessage.mutate(r.message_id)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="content-pad">
                {reports.isError
                  ? "Reports could not be loaded."
                  : reports.isPending
                    ? "Loading reports…"
                    : "No reported messages."}
              </p>
            )}
            {removeMessage.isError && (
              <p className="content-pad" role="alert">
                The message could not be removed.
              </p>
            )}
          </Panel>
        </div>
        <Panel title="Access & integration" icon={<Shield size={17} />}>
          <div className="content-pad">
            <p>
              Your admin role is checked on the server for every simulator action, and again by the
              database. Fans cannot start, pause or stop the simulator.
            </p>
            <span className="sample-label">
              Only one simulator can run for the match. Each delivery is stored before fans are
              told about it.
            </span>
          </div>
        </Panel>
      </div>
    </div>
  );
}
