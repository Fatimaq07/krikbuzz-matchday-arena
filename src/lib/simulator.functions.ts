import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SIMULATED_MATCH = "demo";
const fields =
  "match_id,status,generation,innings,striker,non_striker,bowler,deliveries_generated,last_delivery_at,last_error,updated_at";

/** Admin-only: the stored simulator state for the demo match. */
export const getSimulatorState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Admin access is required.");
    const { data, error } = await context.supabase
      .from("match_simulators")
      .select(fields)
      .eq("match_id", SIMULATED_MATCH)
      .maybeSingle();
    if (error || !data) throw new Error("Simulator state could not be loaded.");
    return data;
  });

/** Admin-only: start, pause, resume or stop the demo simulator. The database re-checks the role. */
export const controlSimulator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ action: z.enum(["start", "pause", "resume", "stop"]) }))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Admin access is required.");
    const { data: sim, error } = await context.supabase.rpc("control_cricket_simulator", {
      _match_id: SIMULATED_MATCH,
      _action: data.action,
    });
    if (error) return { ok: false as const, error: error.message };
    if (sim.status !== "running") return { ok: true as const, status: sim.status };
    const { startSimulatorRun } = await import("./simulator.server");
    const failure = await startSimulatorRun(sim.generation);
    if (!failure) return { ok: true as const, status: sim.status };
    // Nothing is producing deliveries, so do not leave the simulator marked as running.
    await context.supabase.rpc("control_cricket_simulator", {
      _match_id: SIMULATED_MATCH,
      _action: "pause",
    });
    return { ok: false as const, error: failure };
  });
