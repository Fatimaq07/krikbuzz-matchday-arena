import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { z } from "zod";
import { runSimulatorChunk } from "./run-chunk.server";

/** One run per admin start or resume; `generation` ties it to that click so older runs stop. */
export const matchSimulator = createWorkflow({
  id: "match-simulator",
  version: "v1",
  description:
    "Plays the demo match on the server, one stored delivery every three seconds, until an admin pauses or stops it or the match ends.",
  input: z.object({ matchId: z.literal("demo"), generation: z.number().int().positive() }),
}).handler(async (ctx) => {
  const batches = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
  for (const batch of batches) {
    await ctx.step(
      `simulate-batch-${batch}`,
      () => runSimulatorChunk(ctx.input.matchId, ctx.input.generation),
      {
        timeout: 300000,
        retry: { maxAttempts: 3, backoff: "fixed", baseMs: 1000 },
        meta: {
          title: "Simulate deliveries",
          description: `Adds one simulated delivery to the demo match every three seconds, for up to four minutes per batch.
- Each delivery is stored and scored before fans are told about it.
- Stops straight away when an admin pauses or stops the simulator, or starts it again.
- Stops when the match is complete.
- Does nothing in the remaining batches once it has stopped.`,
          group: { id: "delivery-batches", label: "Delivery batches" },
        },
      },
    );
  }
});
