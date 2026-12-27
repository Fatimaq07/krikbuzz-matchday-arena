import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Run ranges a fan can predict for an over, with the label shown and the stored value. */
export const BUCKETS = [
  { value: "0-5", label: "0–5" },
  { value: "6-10", label: "6–10" },
  { value: "11+", label: "11+" },
] as const;
export type BucketValue = (typeof BUCKETS)[number]["value"];
export const POINTS_PER_CORRECT = 10;
/** Mirrors the database rule that settles predictions. */
export function bucketForRuns(runs: number): BucketValue {
  return runs <= 5 ? "0-5" : runs <= 10 ? "6-10" : "11+";
}
export const bucketLabel = (value: string) =>
  BUCKETS.find((b) => b.value === value)?.label ?? value;
export function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .map((part) => part[0] ?? "")
      .join("")
      .replace(".", "")
      .slice(0, 2)
      .toUpperCase() || "F"
  );
}

export const predictionsKey = (matchId: string) => ["predictions", matchId] as const;
/** The signed-in fan's own predictions and the next over that is still open. */
export const predictionStateOptions = (matchId: string, userId: string | undefined) =>
  queryOptions({
    queryKey: [...predictionsKey(matchId), userId],
    enabled: !!userId,
    queryFn: async () => {
      const [target, mine] = await Promise.all([
        supabase.rpc("prediction_target", { _match_id: matchId }),
        supabase
          .from("predictions")
          .select("id,innings,over_number,bucket,status,actual_runs,points,created_at")
          .eq("match_id", matchId)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if (target.error || mine.error) throw new Error("Predictions could not be loaded.");
      return { target: target.data[0] ?? null, predictions: mine.data };
    },
  });

export const leaderboardKey = ["leaderboard"] as const;
/** Rankings from settled predictions; pass a match ID for one match, or null for overall. */
export const leaderboardOptions = (matchId: string | null, userId: string | undefined) =>
  queryOptions({
    queryKey: [...leaderboardKey, matchId, userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc(
        "get_leaderboard",
        matchId ? { _match_id: matchId } : {},
      );
      if (error) throw new Error("Rankings could not be loaded.");
      return data;
    },
  });

export const chatKey = (matchId: string) => ["chat", matchId] as const;
export const chatOptions = (matchId: string, userId: string | undefined) =>
  queryOptions({
    queryKey: [...chatKey(matchId), userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_chat_messages", { _match_id: matchId });
      if (error) throw new Error("Messages could not be loaded.");
      return data;
    },
  });
export const chatReportsKey = ["chat-reports"] as const;
