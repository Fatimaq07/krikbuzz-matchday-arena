import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { leaderboardKey, predictionsKey } from "@/lib/fan-data";
import {
  ballsOptions,
  fetchAllBallsSince,
  matchOptions,
  mergeDeliveries,
} from "@/lib/cricket-data";

export type LiveStatus = "signed-out" | "connecting" | "live" | "reconnecting";
export const simulatorKey = (matchId: string) => ["simulator", matchId] as const;

/**
 * Listens to one match's private channel. Announcements carry no scores: each one, and every
 * (re)connection, reads the deliveries after the last sequence shown from the match API, so
 * nothing is skipped or shown twice after a dropped connection.
 */
export function useMatchLive(matchId: string): LiveStatus {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [connection, setConnection] = useState<"connecting" | "live" | "reconnecting">(
    "connecting",
  );
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    let busy = false;
    let again = false;
    const catchUp = async () => {
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      try {
        do {
          again = false;
          const key = ballsOptions(matchId).queryKey;
          const since = queryClient.getQueryData(key)?.at(-1)?.seq ?? 0;
          const fresh = await fetchAllBallsSince(matchId, since);
          if (!alive) return;
          if (fresh.length) queryClient.setQueryData(key, (old) => mergeDeliveries(old ?? [], fresh));
          await queryClient.invalidateQueries({
            queryKey: matchOptions(matchId).queryKey,
            exact: true,
          });
          await queryClient.invalidateQueries({ queryKey: simulatorKey(matchId) });
          // A finished over may have settled predictions.
          await queryClient.invalidateQueries({ queryKey: predictionsKey(matchId) });
          await queryClient.invalidateQueries({ queryKey: leaderboardKey });
        } while (again && alive);
      } catch {
        // The next announcement or reconnection reads from the same cursor again.
      } finally {
        busy = false;
      }
    };
    const refresh = () => void catchUp();
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    setConnection("connecting");
    const channel = supabase
      .channel(`match:${matchId}`, { config: { private: true } })
      .on("broadcast", { event: "delivery" }, refresh)
      .on("broadcast", { event: "simulator" }, refresh);
    void supabase.realtime.setAuth().then(() => {
      if (!alive) return;
      channel.subscribe((state) => {
        if (!alive) return;
        if (state === "SUBSCRIBED") {
          setConnection("live");
          refresh();
        } else setConnection("reconnecting");
      });
    });
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [userId, matchId, queryClient]);
  if (!userId) return loading ? "connecting" : "signed-out";
  return connection;
}
