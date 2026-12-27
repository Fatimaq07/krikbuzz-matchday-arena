import { createIsomorphicFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { readCricketData } from "./cricket-data.functions";
import type { Database } from "@/integrations/supabase/types";
export type Match = Database["public"]["Tables"]["matches"]["Row"];
export type Delivery = Database["public"]["Tables"]["balls"]["Row"];
export type Scorecard = Database["public"]["Tables"]["match_scorecards"]["Row"];
export type Player = Database["public"]["Tables"]["match_players"]["Row"];
export interface MatchData {
  match: Match;
  scorecard: Scorecard | null;
  scorecards: Scorecard[];
  players: Player[];
}
type ReadInput = { kind: "matches" | "match" | "balls"; id?: string; since: number };
const apiRead = createIsomorphicFn()
  .server((data: ReadInput) => readCricketData({ data }))
  .client(async (data: ReadInput) => {
    const path =
      data.kind === "matches"
        ? "/api/matches"
        : `/api/matches/${encodeURIComponent(data.id ?? "")}${data.kind === "balls" ? `/balls?since=${data.since}` : ""}`;
    const response = await fetch(path, { cache: "no-store" });
    return { status: response.status, body: await response.json() };
  });
async function read<T>(data: ReadInput): Promise<T> {
  const result = await apiRead(data);
  if (result.status === 404) throw notFound();
  if (result.status !== 200) throw new Error("Match service is temporarily unavailable");
  return result.body as T;
}
export const matchesOptions = () =>
  queryOptions({
    queryKey: ["cricket", "matches"],
    queryFn: () => read<{ matches: Match[] }>({ kind: "matches", since: 0 }),
    staleTime: 0,
    retry: false,
  });
export const matchOptions = (id: string) =>
  queryOptions({
    queryKey: ["cricket", id],
    queryFn: () => read<MatchData>({ kind: "match", id, since: 0 }),
    staleTime: 0,
    retry: false,
  });
/** One page of deliveries with sequence numbers greater than `since`, in order. */
export async function fetchBallsSince(id: string, since: number) {
  return (await read<{ balls: Delivery[] }>({ kind: "balls", id, since })).balls;
}
/** Every delivery after `since`; pages until an empty page, since a short page is not the end. */
export async function fetchAllBallsSince(id: string, since: number) {
  const balls: Delivery[] = [];
  for (;;) {
    const page = await fetchBallsSince(id, since);
    const last = page.at(-1);
    if (!last) return balls;
    if (last.seq <= since) throw new Error("Invalid delivery cursor");
    balls.push(...page);
    since = last.seq;
  }
}
/** Adds newer deliveries to the list in sequence order; repeats and older ones are ignored. */
export function mergeDeliveries(current: Delivery[], incoming: Delivery[]) {
  const merged = [...current];
  let last = merged.at(-1)?.seq ?? 0;
  for (const ball of [...incoming].sort((a, b) => a.seq - b.seq)) {
    if (ball.seq <= last) continue;
    merged.push(ball);
    last = ball.seq;
  }
  return merged;
}
export const ballsOptions = (id: string) =>
  queryOptions({
    queryKey: ["cricket", id, "balls"],
    queryFn: () => fetchAllBallsSince(id, 0),
    staleTime: 0,
    retry: false,
  });
export function deliveryLabel(ball: Delivery) {
  if (ball.wicket && ball.wicket_type !== "retired_hurt") return "W";
  if (ball.extra_type === "wide") return `${ball.extra_runs}wd`;
  if (ball.extra_type === "no_ball") return `${ball.total_runs ?? 0}nb`;
  return String(ball.total_runs ?? 0);
}
export function runsByOver(balls: Delivery[], innings: number) {
  const groups = new Map<number, { over: number; runs: number; legal: number }>();
  for (const ball of balls.filter((b) => b.innings === innings)) {
    const group = groups.get(ball.over_number) ?? { over: ball.over_number, runs: 0, legal: 0 };
    group.runs += ball.total_runs ?? 0;
    group.legal += Number(ball.is_legal);
    groups.set(ball.over_number, group);
  }
  return [...groups.values()];
}
