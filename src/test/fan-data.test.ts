import { describe, expect, it } from "vitest";
import { bucketForRuns, initialsOf, POINTS_PER_CORRECT } from "@/lib/fan-data";
describe("Prediction run ranges", () => {
  it.each([
    [0, "0-5"],
    [5, "0-5"],
    [6, "6-10"],
    [10, "6-10"],
    [11, "11+"],
    [36, "11+"],
  ])("an over of %i runs settles as %s", (runs, bucket) => {
    expect(bucketForRuns(runs)).toBe(bucket);
  });
  it("a correct prediction is worth 10 points", () => {
    expect(POINTS_PER_CORRECT).toBe(10);
  });
  it("builds initials from a shortened display name", () => {
    expect(initialsOf("Fatima Q.")).toBe("FQ");
    expect(initialsOf("Fan")).toBe("F");
  });
});
