import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, MessageCircle, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { matchesOptions } from "@/lib/cricket-data";
import { chatKey, chatOptions, initialsOf } from "@/lib/fan-data";
import { useAuth } from "@/hooks/use-auth";
import { useChatLive } from "@/hooks/use-chat-live";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Avatar, Badge, ConnectionNotice, metadata, PageHeading, Panel } from "@/components/cricket";
export const Route = createFileRoute("/fan-zone")({
  head: () => metadata("Fan zone", "Join the matchday conversation with other fans on Krikbuzz Live."),
  component: FanZone,
});
const MAX_LENGTH = 280;
const EMOJI = ["🏏", "🔥", "👏", "😮", "🎉", "💚"];
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
function FanZone() {
  const { user, loading, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [matchId, setMatchId] = useState("demo");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const matches = useQuery(matchesOptions());
  const chat = useQuery(chatOptions(matchId, user?.id));
  const connection = useChatLive(matchId, user?.id);
  const list = useRef<HTMLDivElement>(null);
  const messages = chat.data ?? [];
  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: chatKey(matchId) });
  const send = useMutation({
    mutationFn: async (body: string) => {
      const { error } = await supabase.rpc("send_chat_message", { _match_id: matchId, _body: body });
      if (error) throw new Error(error.message);
    },
    onMutate: () => setStatus(""),
    onSuccess: () => setMessage(""),
    onError: (error) => setStatus(error.message),
    onSettled: refresh,
  });
  const report = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("report_chat_message", { _message_id: id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => setStatus("Thanks. The message has been reported to the moderators."),
    onError: (error) => setStatus(error.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("moderate_chat_message", { _message_id: id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => setStatus("Message removed."),
    onError: (error) => setStatus(error.message),
    onSettled: refresh,
  });
  const room = matches.data?.matches.find((m) => m.id === matchId);
  return (
    <div className="page-content">
      <PageHeading
        title="Great cricket. Better company."
        text="The boundary is closer when you’re watching together."
        eyebrow="FAN ZONE"
      />
      <ConnectionNotice>
        {user
          ? "Messages are saved and appear for every signed-in fan in this match’s chat."
          : "Sign in to read and join the match chat."}
      </ConnectionNotice>
      <div className="two-columns">
        <Panel className="chat-panel">
          <div className="chat-header">
            <div>
              <h2>
                {room?.name ?? "Match chat"}{" "}
                <span className="text-muted-foreground">· Match chat</span>
              </h2>
              <p>Sample match · one chat room per match</p>
            </div>
            <Badge kind={user && connection === "live" ? "green" : "neutral"}>
              {!user ? "SIGNED OUT" : connection === "live" ? "LIVE" : "CONNECTING"}
            </Badge>
          </div>
          <div className="chat-messages scroll" ref={list} aria-live="polite">
            {!user && !loading ? (
              <div className="empty-state">
                <MessageCircle size={28} />
                <h3>Join the conversation.</h3>
                <p>The match chat is for signed-in fans.</p>
                <Link className="button primary section-space" to="/login">
                  Sign in
                </Link>
              </div>
            ) : chat.isError ? (
              <p role="alert">Messages could not be loaded. Please reload the page.</p>
            ) : chat.isPending ? (
              <p role="status">Loading messages…</p>
            ) : !messages.length ? (
              <div className="empty-state">
                <MessageCircle size={28} />
                <h3>No messages yet.</h3>
                <p>Be the first to say something about this match.</p>
              </div>
            ) : (
              messages.map((m) => (
                <div className={`chat-message${m.is_mine ? " own" : ""}`} key={m.id}>
                  <Avatar initials={initialsOf(m.author_name)} color={m.is_mine ? "green" : "violet"} />
                  <div>
                    <strong>{m.is_mine ? "You" : m.author_name}</strong>
                    <time dateTime={m.created_at}>{time(m.created_at)}</time>
                    <p className="message-bubble">{m.body}</p>
                    <div className="chat-actions">
                      {!m.is_mine && (
                        <button
                          className="chat-action"
                          disabled={report.isPending}
                          onClick={() => report.mutate(m.id)}
                        >
                          Report
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          className="chat-action"
                          disabled={remove.isPending}
                          onClick={() => remove.mutate(m.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="chat-compose">
            <div className="emoji-row">
              {EMOJI.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={`Add ${e}`}
                  disabled={!user}
                  onClick={() => setMessage((m) => (m + e).slice(0, MAX_LENGTH))}
                >
                  {e}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (message.trim()) send.mutate(message);
              }}
            >
              <input
                className="chat-input"
                aria-label="Match chat message"
                placeholder={user ? "Join the matchday conversation…" : "Sign in to send a message"}
                value={message}
                disabled={!user}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_LENGTH}
              />
              <button
                className="button primary"
                aria-label="Send message"
                disabled={!user || !message.trim() || send.isPending}
              >
                <ArrowUp size={17} />
              </button>
            </form>
            <small>
              {message.length}/{MAX_LENGTH} · Keep it friendly. Keep it cricket.
            </small>
            {status && (
              <p className="form-status" role="status">
                {status}
              </p>
            )}
          </div>
        </Panel>
        <aside className="stack">
          <Panel title="Chat room" icon={<MessageCircle size={17} />}>
            <div className="content-pad">
              <div className="field">
                <label id="room-label">Match</label>
                <Select value={matchId} onValueChange={setMatchId}>
                  <SelectTrigger aria-labelledby="room-label">
                    <SelectValue placeholder="Choose a match" />
                  </SelectTrigger>
                  <SelectContent>
                    {(matches.data?.matches ?? []).map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <span className="sample-label">
                Up to 5 messages every 10 seconds. The last 100 messages are shown.
              </span>
            </div>
          </Panel>
          <Panel title="The matchday spirit" icon={<ShieldCheck size={18} />}>
            <div className="content-pad">
              <p>
                Respect every fan.
                <br />
                Celebrate the game, not arguments.
                <br />
                No spam or personal information.
                <br />
                Report anything that crosses the line.
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
