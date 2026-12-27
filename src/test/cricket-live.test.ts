import { describe, expect, it } from "vitest";
import { mergeDeliveries, type Delivery } from "@/lib/cricket-data";
const ball = (seq: number) => ({ seq, id: `b${seq}` }) as Delivery;
describe("Live delivery replay", () => {
  it("appends only deliveries after the last sequence shown, in order", () => {
    const merged = mergeDeliveries([ball(13), ball(14)], [ball(17), ball(15), ball(16)]);
    expect(merged.map((b) => b.seq)).toEqual([13, 14, 15, 16, 17]);
  });
  it("ignores deliveries that were already shown or announced twice", () => {
    const merged = mergeDeliveries([ball(13), ball(14)], [ball(14), ball(15), ball(15), ball(12)]);
    expect(merged.map((b) => b.seq)).toEqual([13, 14, 15]);
  });
  it("leaves the list unchanged when nothing new arrived", () => {
    expect(mergeDeliveries([ball(1)], []).map((b) => b.seq)).toEqual([1]);
  });
});
