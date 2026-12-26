import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUp, ArrowUpRight, Sparkles, Database } from "lucide-react";
import { Badge, ConnectionNotice, metadata, PageHeading, Panel } from "@/components/cricket";
export const Route = createFileRoute("/ask-ai")({
  head: () =>
    metadata(
      "Ask the Match AI",
      "Explore the cricket match assistant interface in Krikbuzz Live. AI is not yet connected.",
    ),
  component: AskAI,
});
function AskAI() {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState("");
  return (
    <div className="page-content">
      <PageHeading
        title="Go beyond the scoreboard."
        text="Your cricket questions. Match-focused insights."
        eyebrow="ASK THE MATCH AI"
      />
      <ConnectionNotice>
        The AI service is not connected. No AI responses are generated or simulated in this preview.
      </ConnectionNotice>
      <div className="two-columns">
        <Panel className="chat-panel">
          <div className="chat-header">
            <div>
              <h2>
                <Sparkles size={16} className="inline text-primary" /> Match AI
              </h2>
              <p>India vs Australia · Demo match</p>
            </div>
            <Badge kind="neutral">NOT CONNECTED</Badge>
          </div>
          <div style={{ flex: 1 }}>
            <div className="ai-welcome">
              <div className="icon-tile">
                <Sparkles size={29} />
              </div>
              <h2>Every stat has a story.</h2>
              <p>
                Welcome to the Match AI interface. Once connected, your assistant will answer
                questions grounded in match statistics.
              </p>
            </div>
            <div className="suggestions">
              {[
                "Who is the top scorer?",
                "What is the current run rate?",
                "How many wickets have fallen?",
                "What happened in the last over?",
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setQuestion(q);
                    setStatus("");
                  }}
                >
                  {q}
                  <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
          </div>
          <div className="chat-compose">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStatus(
                  "The Match AI is not connected yet. Your question has not been sent and no AI answer is available.",
                );
              }}
            >
              <input
                className="chat-input"
                aria-label="Ask a match question"
                placeholder="Ask anything about this match…"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={1000}
              />
              <button
                className="button primary"
                disabled={!question.trim()}
                aria-label="Ask Match AI"
              >
                <ArrowUp size={17} />
              </button>
            </form>
            <small>Designed for answers based on match statistics, not guesswork.</small>
            {status && (
              <p className="form-status" role="status">
                {status}
              </p>
            )}
          </div>
        </Panel>
        <aside className="stack">
          <Panel title="Match context" icon={<Database size={17} />}>
            <div className="content-pad">
              <p>
                India vs Australia
                <br />
                India: 186/4 (18.2 overs)
                <br />
                Current run rate: 10.15
                <br />
                Top scorer: Suryakumar Yadav, 64
                <br />
                Current innings: India batting
              </p>
              <span className="sample-label">Fixed sample statistics · not a live source</span>
            </div>
          </Panel>
          <Panel title="Built for the game">
            <div className="content-pad">
              <p>
                Batting and bowling figures.
                <br />
                Over-by-over breakdowns.
                <br />
                Wickets and match milestones.
                <br />
                Clear, stats-grounded explanations.
              </p>
              <span className="sample-label">Available after AI integration.</span>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
