import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** SSR adapter to the same read-only API handler; never queries browser-accessible tables. */
export const readCricketData = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({
      kind: z.enum(["matches", "match", "balls"]),
      id: z.string().optional(),
      since: z.number().int().nonnegative().default(0),
    }),
  )
  .handler(async ({ data }) => {
    const { cricketApi } = await import("./cricket-api.server");
    const response = await cricketApi(
      data.kind,
      new Request(`https://internal.invalid/api?since=${data.since}`),
      data.id,
    );
    return { status: response.status, body: await response.json() };
  });
