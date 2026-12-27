import { describe, expect, it } from "vitest";
import { scoreDelivery, inningsState, type DeliveryScore } from "@/lib/cricket-scoring";
const empty = { total_runs: 0, wickets: 0, legal_balls: 0 };
const ball: DeliveryScore = {
  batter_runs: 0,
  extra_runs: 0,
  extra_type: null,
  wicket: false,
  wicket_type: null,
};
describe("Cricket scoring", () => {
  it.each([1, 4, 6])("scores a normal/boundary delivery of %i runs", (runs) => {
    expect(scoreDelivery(empty, { ...ball, batter_runs: runs })).toMatchObject({
      total_runs: runs,
      legal_balls: 1,
      overs: "0.1",
      run_rate: runs * 6,
    });
  });
  it("adds batter runs and extras to team runs", () => {
    expect(
      scoreDelivery(empty, { ...ball, batter_runs: 4, extra_runs: 1, extra_type: "no_ball" })
        .total_runs,
    ).toBe(5);
  });
  it("advances only legal deliveries", () => {
    expect(scoreDelivery(empty, ball).legal_balls).toBe(1);
    for (const extra_type of ["wide", "no_ball"] as const) {
      expect(scoreDelivery(empty, { ...ball, extra_type, extra_runs: 1 }).legal_balls).toBe(0);
    }
  });
  it("counts byes and leg byes as legal extras", () => {
    for (const extra_type of ["bye", "leg_bye"] as const) {
      expect(scoreDelivery(empty, { ...ball, extra_type, extra_runs: 2 })).toMatchObject({
        total_runs: 2,
        legal_balls: 1,
      });
    }
  });
  it("calculates overs using six balls rather than decimals", () => {
    expect(scoreDelivery({ ...empty, legal_balls: 5 }, ball).overs).toBe("1.0");
    expect(scoreDelivery({ ...empty, legal_balls: 10 }, ball).overs).toBe("1.5");
  });
  it("calculates run rate from legal balls and handles zero balls", () => {
    expect(scoreDelivery(empty, { ...ball, extra_runs: 1, extra_type: "wide" }).run_rate).toBe(0);
    expect(
      scoreDelivery({ total_runs: 10, legal_balls: 5, wickets: 0 }, { ...ball, batter_runs: 2 })
        .run_rate,
    ).toBe(12);
  });
  it("counts run outs for team but not bowler, and excludes retired hurt", () => {
    expect(scoreDelivery(empty, { ...ball, wicket: true, wicket_type: "run_out" })).toMatchObject({
      wickets: 1,
      bowler_wicket: false,
    });
    expect(
      scoreDelivery(empty, { ...ball, wicket: true, wicket_type: "retired_hurt" }).wickets,
    ).toBe(0);
    expect(scoreDelivery(empty, { ...ball, wicket: true, wicket_type: "caught" })).toMatchObject({
      wickets: 1,
      bowler_wicket: true,
    });
  });
  it("rejects caught on no-ball and allows stumping on a wide", () => {
    expect(() =>
      scoreDelivery(empty, {
        ...ball,
        extra_runs: 1,
        extra_type: "no_ball",
        wicket: true,
        wicket_type: "caught",
      }),
    ).toThrow();
    expect(
      scoreDelivery(empty, {
        ...ball,
        extra_runs: 1,
        extra_type: "wide",
        wicket: true,
        wicket_type: "stumped",
      }),
    ).toMatchObject({ wickets: 1, legal_balls: 0 });
  });
  it("applies no-ball restrictions on the following free hit", () => {
    expect(() =>
      scoreDelivery(empty, { ...ball, wicket: true, wicket_type: "bowled" }, true),
    ).toThrow();
    expect(
      scoreDelivery(empty, { ...ball, wicket: true, wicket_type: "run_out" }, true).wickets,
    ).toBe(1);
  });
  it("supports innings changes and chase completion", () => {
    expect(inningsState(1, { ...empty, legal_balls: 120 })).toBe("second_innings");
    expect(inningsState(1, { ...empty, wickets: 10 })).toBe("second_innings");
    expect(inningsState(2, { ...empty, total_runs: 51 }, 50)).toBe("completed");
    expect(inningsState(2, { ...empty, total_runs: 50 }, 50)).toBe("live");
  });
  it("rejects inconsistent delivery data", () => {
    expect(() => scoreDelivery(empty, { ...ball, batter_runs: -1 })).toThrow();
    expect(() => scoreDelivery(empty, { ...ball, extra_runs: 1 })).toThrow();
    expect(() =>
      scoreDelivery(empty, { ...ball, extra_runs: 1, extra_type: "wide", batter_runs: 2 }),
    ).toThrow();
    expect(() => scoreDelivery(empty, { ...ball, wicket: true })).toThrow();
  });
});
