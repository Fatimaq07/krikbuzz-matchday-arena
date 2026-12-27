<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project architecture
- Use TanStack Start file routes with shared cricket UI in `src/components` because every section must be navigable and server-rendered.
- Fixtures remain a clearly labelled sample; match scores and history use the read-only server APIs with an SSR adapter to the same handler; retain clear labels for persistent fictional samples.
- Allocate delivery sequences and apply cricket scoring atomically in PostgreSQL triggers under a per-match lock; expose read-only match APIs that read match, scorecard and player tables on the server (no direct browser access, so no always-true read rules), and keep delivery producers server-only to protect immutable history.
- Email/password accounts use Lovable Cloud Auth; private profile data stays in `profiles`, protected roles in `user_roles`, and every privileged server function validates the caller, preventing client-side role escalation.
- Live updates are data-free announcements on a private per-match Lovable Cloud channel sent by a database trigger; the browser then reads deliveries after its last sequence from the match API, so the API stays the single source of scores and replay.
- The simulator is an event-started App Workflow (`src/lib/workflows/match-simulator`) that only keeps time; the database function picks, validates and stores each delivery, and a per-start run number guarantees one active run per match. No database timers (the platform rejects sub-hourly ones) and no browser simulation.
- Simulator control goes through one admin-checked database function called with the caller's own session, so the role check cannot be bypassed from the browser.
- Predictions, leaderboard and chat are enforced in database functions the browser calls with the fan's own session (no direct table writes); settlement runs in a delivery trigger so points come only from stored deliveries and cannot be awarded twice.
- Chat uses the same announce-then-reload pattern as match updates; the per-fan message limit is a custom database check because Lovable Cloud has no rate limiter.
- Ask AI is a signed-in server function that sends only stored match records to the Lovable AI Gateway and stores nothing; never answer from sample or hard-coded text.

