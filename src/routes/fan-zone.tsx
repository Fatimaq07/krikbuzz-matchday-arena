import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUp, MessageCircle, ShieldCheck } from "lucide-react";
import {
  Avatar,
  Badge,
  ConnectionNotice,
  metadata,
  PageHeading,
  Panel,
} from "@/components/cricket";
export const Route = createFileRoute("/fan-zone")({
  head: () =>
    metadata("Fan zone", "Explore the sample matchday fan conversation on Krikbuzz Live."),
  component: FanZone,
});
const messages = [
  {
    name: "CoverDrive",
    initials: "CD",
    color: "orange",
    time: "8:42 PM",
    text: "That shot from SKY! Pure timing. This is why we love T20 cricket. 🏏",
  },
  {
    name: "YorkerMaster",
    initials: "YM",
    color: "violet",
    time: "8:43 PM",
    text: "Starc needs a couple of yorkers here. India are looking good for 200.",
  },
  {
    name: "CricketKing",
    initials: "CK",
    color: "green",
    time: "8:43 PM",
    text: "The next over is going to be a big one. My call: 11+ runs!",
  },
];
function FanZone() {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  return (
    <div className="page-content">
      <PageHeading
        title="Great cricket. Better company."
        text="The boundary is closer when you’re watching together."
        eyebrow="FAN ZONE"
      />
      <ConnectionNotice>
        Sample conversation only. No real-time chat is connected, and messages are not sent.
      </ConnectionNotice>
      <div className="two-columns">
        <Panel className="chat-panel">
          <div className="chat-header">
            <div>
              <h2>
                India vs Australia <span className="text-muted-foreground">· Match chat</span>
              </h2>
              <p>ICC Men’s T20 World Cup · Super 8</p>
            </div>
            <Badge kind="neutral">SAMPLE CHAT</Badge>
          </div>
          <div className="chat-messages">
            <p className="sample-label" style={{ textAlign: "center", marginBottom: 25 }}>
              Illustrative fan messages · not a live conversation
            </p>
            {messages.map((m) => (
              <div className="chat-message" key={m.name}>
                <Avatar initials={m.initials} color={m.color} />
                <div>
                  <strong>{m.name}</strong>
                  <time>{m.time}</time>
                  <p className="message-bubble">{m.text}</p>
                </div>
              </div>
            ))}
            <div className="chat-message own">
              <Avatar initials="YOU" />
              <div>
                <strong>You · example</strong>
                <time>8:44 PM</time>
                <p className="message-bubble">What a finish to that over! 🔥</p>
                <span className="sample-label">
                  Example of your message style — not sent by you
                </span>
              </div>
            </div>
          </div>
          <div className="chat-compose">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStatus("Chat is not connected yet. Your message has not been sent.");
              }}
            >
              <input
                className="chat-input"
                aria-label="Match chat message"
                placeholder="Join the matchday conversation…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={500}
              />
              <button
                className="button primary"
                aria-label="Send message"
                disabled={!message.trim()}
              >
                <ArrowUp size={17} />
              </button>
            </form>
            <small>Preview only · Keep it friendly. Keep it cricket.</small>
            {status && (
              <p className="form-status" role="status">
                {status}
              </p>
            )}
          </div>
        </Panel>
        <aside className="stack">
          <Panel title="The matchday spirit" icon={<ShieldCheck size={18} />}>
            <div className="content-pad">
              <p>
                Respect every fan.
                <br />
                Celebrate the game, not arguments.
                <br />
                No spam or personal information.
                <br />
                Keep the conversation on cricket.
              </p>
            </div>
          </Panel>
          <Panel title="Chat connection" icon={<MessageCircle size={17} />}>
            <div className="empty-state">
              <MessageCircle size={28} />
              <h3>Not connected yet</h3>
              <p>
                Online presence, message delivery and message-rate-limit notices will use the chat
                service when integrated.
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
