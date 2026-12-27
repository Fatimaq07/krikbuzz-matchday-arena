import { describe, expect, it, beforeAll } from "vitest";
import type { MatchData, Delivery } from "@/lib/cricket-data";
const enabled = process.env["VERIFY_PERSISTED_CRICKET"] === "1";
const origin = process.env["CRICKET_TEST_ORIGIN"] ?? "http://localhost:8080";
/** Opt-in read-only integration tests against the committed, labelled verification fixture. */
describe.skipIf(!enabled)("Persistent Phase 2 scoring and HTTP APIs", () => {
  let demo: MatchData, verification: MatchData, balls: Delivery[], demoBalls: Delivery[];
  async function get<T>(path: string): Promise<T> {
    const response = await fetch(origin + path);
    expect(response.status).toBe(200);
    return response.json() as Promise<T>;
  }
  beforeAll(async () => {
    demo = await get("/api/matches/demo");
    verification = await get("/api/matches/phase2-verification");
    balls = (await get<{ balls: Delivery[] }>("/api/matches/phase2-verification/balls?since=0"))
      .balls;
    demoBalls = (await get<{ balls: Delivery[] }>("/api/matches/demo/balls?since=0")).balls;
  });
  it("health endpoint returns the exact health response", async () => {
    expect(await get("/api/health")).toEqual({ status: "ok" });
  });
  it("lists persistent match records", async () => {
    const data = await get<{ matches: MatchData["match"][] }>("/api/matches");
    expect(data.matches).toContainEqual(demo.match);
    expect(data.matches).toContainEqual(verification.match);
  });
  it("normal delivery scores one legal run", () => {
    expect(balls[0]).toMatchObject({
      seq: 1,
      batter_runs: 1,
      total_runs: 1,
      is_legal: true,
      over_number: 0,
      ball_number: 1,
    });
  });
  it("boundary scores four runs", () => {
    expect(balls[1]).toMatchObject({
      batter_runs: 4,
      total_runs: 4,
      is_legal: true,
      ball_number: 2,
    });
  });
  it("six scores six runs", () => {
    expect(balls[2]).toMatchObject({
      batter_runs: 6,
      total_runs: 6,
      is_legal: true,
      ball_number: 3,
    });
  });
  it("wide preserves the next legal ball number", () => {
    expect(balls[3]).toMatchObject({
      extra_type: "wide",
      extra_runs: 1,
      is_legal: false,
      ball_number: 4,
    });
  });
  it("no-ball does not increment legal count", () => {
    expect(balls[4]).toMatchObject({
      extra_type: "no_ball",
      extra_runs: 1,
      is_legal: false,
      ball_number: 4,
    });
    expect(balls[5]?.ball_number).toBe(4);
  });
  it("run-out counts for the team but not the bowler", () => {
    expect(balls[5]).toMatchObject({
      wicket: true,
      wicket_type: "run_out",
      dismissed_player: "Virat Kohli",
    });
    expect(verification.scorecards[0]?.wickets).toBe(1);
    expect(verification.players.find((p) => p.name === "Mitchell Starc")?.bowling_wickets).toBe(0);
    expect(verification.players.find((p) => p.name === "Virat Kohli")?.dismissed).toBe(true);
  });
  it("multiple deliveries, including batch inserts, have increasing sequences and correct numbers", () => {
    expect(balls).toHaveLength(125);
    const legal = new Map<number, number>();
    balls.forEach((b, i) => {
      expect(b.seq).toBe(i + 1);
      const n = legal.get(b.innings) ?? 0;
      expect(b.over_number).toBe(Math.floor(n / 6));
      expect(b.ball_number).toBe((n % 6) + 1);
      legal.set(b.innings, n + Number(b.is_legal));
    });
  });
  it("completed overs use six legal balls", () => {
    expect(balls[7]).toMatchObject({ over_number: 0, ball_number: 6 });
    expect(balls[8]).toMatchObject({ over_number: 1, ball_number: 1 });
    expect(verification.scorecards[0]).toMatchObject({ legal_balls: 120, overs: "20.0" });
  });
  it("first innings transitions and second innings chase remain persisted", () => {
    expect(verification.match).toMatchObject({
      current_innings: 2,
      batting_team: "Australia",
      bowling_team: "India",
      status: "completed",
    });
    expect(verification.scorecards[1]).toMatchObject({
      total_runs: 14,
      legal_balls: 3,
      overs: "0.3",
    });
  });
  it("run rate derives from actual legal deliveries", () => {
    expect(Number(verification.scorecards[0]?.run_rate)).toBe(0.65);
    expect(Number(verification.scorecards[1]?.run_rate)).toBe(28);
  });
  it("demo numbering is corrected without changing its total", () => {
    // The simulator may have added later deliveries; the 14 seeded ones never change.
    const seed = demoBalls.slice(0, 14);
    expect(seed.map((b) => `${b.over_number}.${b.ball_number}`)).toEqual([
      "0.1",
      "0.2",
      "0.3",
      "0.3",
      "0.4",
      "0.4",
      "0.5",
      "0.6",
      "1.1",
      "1.2",
      "1.3",
      "1.4",
      "1.5",
      "1.6",
    ]);
    expect(seed.reduce((sum, b) => sum + (b.total_runs ?? 0), 0)).toBe(26);
    expect(seed.filter((b) => b.is_legal)).toHaveLength(12);
  });
  it("since=10 starts at seq 11, in order", async () => {
    const data = await get<{ balls: Delivery[] }>("/api/matches/demo/balls?since=10");
    expect(data.balls.slice(0, 4).map((b) => b.seq)).toEqual([11, 12, 13, 14]);
  });
  it("unsupported writes, missing matches and invalid cursors return correct errors", async () => {
    expect((await fetch(origin + "/api/matches/demo/balls?since=bad")).status).toBe(400);
    expect((await fetch(origin + "/api/matches/missing")).status).toBe(404);
    for (const method of ["POST", "PUT", "PATCH", "DELETE"])
      expect((await fetch(origin + "/api/matches/demo/balls", { method })).status).toBe(405);
  });
});
