import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { chatKey, chatReportsKey } from "@/lib/fan-data";

/**
 * Listens to one match's private chat channel. Announcements carry no text: each one, and
 * every (re)connection, reloads the stored messages, so nothing is missed after a drop.
 */
export function useChatLive(matchId: string, userId: string | undefined) {
  const queryClient = useQueryClient();
  const [connection, setConnection] = useState<"connecting" | "live" | "reconnecting">(
    "connecting",
  );
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: chatKey(matchId) });
      void queryClient.invalidateQueries({ queryKey: chatReportsKey });
    };
    setConnection("connecting");
    const channel = supabase
      .channel(`chat:${matchId}`, { config: { private: true } })
      .on("broadcast", { event: "chat" }, refresh);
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
    return () => {
      alive = false;
      window.removeEventListener("online", refresh);
      void supabase.removeChannel(channel);
    };
  }, [userId, matchId, queryClient]);
  return connection;
}
