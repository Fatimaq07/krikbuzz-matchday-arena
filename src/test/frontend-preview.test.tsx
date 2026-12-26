import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";
describe("Frontend-only service boundaries", () => {
  it("all requested pages have a route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of [
      "/",
      "/live-matches",
      "/match/demo",
      "/predictions",
      "/leaderboard",
      "/fan-zone",
      "/ask-ai",
      "/login",
      "/signup",
      "/admin",
    ]) {
      expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe("__root__");
    }
  });
});
