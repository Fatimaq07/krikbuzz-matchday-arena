import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { redirect } from "@tanstack/react-router";
import { verifyAdminAccess } from "@/lib/account.functions";
import { Play, Square, RotateCcw, Shield, Activity } from "lucide-react";
import { Badge, ConnectionNotice, metadata, PageHeading, Panel } from "@/components/cricket";
export const Route = createFileRoute("/_authenticated/admin")({
  head: () =>
    metadata(
      "Admin design preview",
      "Protected administration area. Simulator controls remain unconnected.",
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
  return (
    <div className="page-content">
      <PageHeading
        title="Behind the matchday."
        text="A visual preview of future match administration."
        eyebrow="ADMIN DESIGN PREVIEW"
      />
      <ConnectionNotice>
        Admin access is verified. All simulator controls are disabled; simulation will be added
        later.
      </ConnectionNotice>
      <div className="stat-grid">
        <div className="stat-item">
          <span>DEMO MATCH ID</span>
          <strong>demo</strong>
        </div>
        <div className="stat-item">
          <span>MATCH STATUS</span>
          <strong>Sample</strong>
        </div>
        <div className="stat-item">
          <span>SIMULATOR</span>
          <strong>Offline</strong>
        </div>
        <div className="stat-item">
          <span>CURRENT OVER</span>
          <strong>18.2</strong>
          <small>Fixed sample state</small>
        </div>
      </div>
      <div className="two-columns">
        <div className="stack">
          <Panel
            title="Simulator controls"
            icon={<Activity size={18} />}
            action={<Badge kind="neutral">VISUAL PLACEHOLDERS</Badge>}
          >
            <div className="content-pad">
              <p>India vs Australia · ICC Men’s T20 World Cup</p>
              <div className="admin-controls">
                <button className="button primary" disabled>
                  <Play size={15} /> Start simulator
                </button>
                <button className="button" disabled>
                  <Square size={15} /> Stop simulator
                </button>
                <button className="button" disabled>
                  <RotateCcw size={15} /> Restart match
                </button>
              </div>
              <span className="sample-label">No simulator process is running.</span>
            </div>
          </Panel>
          <Panel title="Recent delivery history" action={<Badge kind="neutral">SAMPLE DATA</Badge>}>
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
                  <tr>
                    <td>18.2</td>
                    <td>Mitchell Starc</td>
                    <td>Hardik Pandya</td>
                    <td>1 run</td>
                  </tr>
                  <tr>
                    <td>18.1</td>
                    <td>Mitchell Starc</td>
                    <td>Hardik Pandya</td>
                    <td>4 runs</td>
                  </tr>
                  <tr>
                    <td>17.6</td>
                    <td>Pat Cummins</td>
                    <td>Suryakumar Yadav</td>
                    <td>6 runs</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
        <Panel title="Access & integration" icon={<Shield size={17} />}>
          <div className="content-pad">
            <p>
              Your admin role is verified on the server. Future simulation operations must also
              verify permissions before changing a match.
            </p>
            <span className="sample-label">
              Authorization is active. Simulator and match API are not connected.
            </span>
          </div>
        </Panel>
      </div>
    </div>
  );
}
