import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const DELIVERY_INTERVAL_MS = 3000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Asks the database for one delivery every three seconds for one batch.
 * The database decides, scores and stores each delivery; this only keeps time.
 * It stops as soon as the simulator is paused, stopped, finished or replaced by a newer run.
 */
export async function runSimulatorChunk(matchId: string, generation: number, maxMs = 240_000) {
  const started = Date.now();
  let delivered = 0;
  for (let tick = 1; ; tick++) {
    const { data, error } = await supabaseAdmin.rpc("run_cricket_simulator_tick", {
      _match_id: matchId,
      _generation: generation,
    });
    if (error) throw new Error(`Simulator delivery failed: ${error.message}`);
    if (data === "delivered") delivered++;
    else if (data !== "too_soon") return { delivered, state: data };
    // Schedule against the batch start so slow database calls do not stretch the interval.
    const wait = started + tick * DELIVERY_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    if (Date.now() - started >= maxMs) return { delivered, state: "continuing" };
  }
}
