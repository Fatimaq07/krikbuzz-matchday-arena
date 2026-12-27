# Krikbuzz Live — Phase 2 match foundation

## Data model
- `matches`: stable text ID, teams, status, current innings and timestamps.
- `balls`: immutable individual deliveries, globally ordered within each match by `(match_id, seq)`. Includes innings, zero-based over number, one-based ball number, teams, players, runs, extras, legality, dismissal and sample commentary. Optional `dismissed_player` supports non-striker run-outs.
- `match_players`: roster and accumulated batting runs, balls faced, boundaries, dismissal status, bowling legal balls, runs conceded and bowler wickets.
- `match_scorecards`: one row per match/innings, runs, wickets and legal balls; generated overs and run rate.

All child records reference their match. Deliveries also reference their innings scorecard and the correct team/player combinations. Unique keys prevent duplicate player membership, scorecards and delivery sequence numbers. Indexes support match/innings sequence scans and player references. Constraints validate runs, extras, legality, team identity and dismissal types.

## Scoring and trusted writes
PostgreSQL triggers lock the match before allocating its next sequence, validating the delivery and updating its scorecard and player totals. Everything commits in the same transaction. Failed deliveries leave no history or partial score changes. Updates, deletes and truncation of delivery history are rejected.

- Team runs = batter runs + extras.
- Wides and no-balls are separate deliveries and do not advance legal balls.
- Byes and leg-byes advance legal balls but are not charged to the bowler.
- Overs = integer division of legal balls by six, followed by the remainder; 11 balls is `1.5`, not 1.83 overs.
- Run rate = runs × 6 / legal balls, rounded to two decimals; zero before a legal ball.
- Run-outs count toward team wickets but not bowler wickets. Retired hurt does not count toward wickets.
- No-ball and free-hit dismissal restrictions are validated, including a free hit carried across wides. A wide may allow stumping.
- The first innings closes at 120 legal balls or 10 wickets, swapping batting/bowling teams. The second closes on a successful chase, 120 legal balls or 10 wickets.

`src/lib/cricket-scoring.ts` contains pure producer-side rules and unit tests. Database triggers are authoritative. `src/lib/cricket-delivery.server.ts` provides an internal service-role delivery helper for a future trusted simulator. It is not exposed as a server function or HTTP write endpoint. No service-role credential is sent to the browser; match, scorecard and player records cannot be read directly from the browser; the read-only APIs fetch them on the server with fixed, validated queries.

## Initialization
The schema migration initializes `demo`, India and Australia, 11 sample players per team, and two innings scorecards using conflict-safe inserts. Initialization never runs on page loads or server restarts. Fourteen fictional opening deliveries were added once for API verification: 26/0 from 12 legal balls (2.0 overs), including a wide and no-ball. These are persistent sample data, not a feed from a real match.

The original batch seed incorrectly labelled every ball `0.1`. The correction counts prior legal history instead of an AFTER-trigger-updated scorecard, so batch numbering is correct. A one-time, fingerprint-guarded repair changed only the 14 known generated seed labels (not IDs or scores); immutable-history protection was re-enabled in the same transaction. No records were deleted or reseeded.

`phase2-verification` is a separate, explicitly fictional persisted test match: first innings 13/1 after 120 legal balls (20.0 overs, RR 0.65); second innings 14/0 after 3 legal balls (0.3, RR 28.00), completed chase. It remains visible in the match list so results can be independently inspected. Neither fixture is a real cricket feed.

## APIs
| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/health` | `{"status":"ok"}` (application health, not a database probe) |
| GET | `/api/matches` | `{"matches":[...]}` (up to 100, ordered by ID) |
| GET | `/api/matches/demo` | `{"match":...,"scorecard":...,"scorecards":[...],"players":[...]}` |
| GET | `/api/matches/demo/balls?since=10` | `{"balls":[...]}`, only sequences greater than 10, ascending |

Delivery reads return up to 200 records per request (the database may impose a lower cap). Continue using the final returned sequence until an empty page; a short page is not proof of completion. Omitted `since` is zero. Invalid cursors return 400; missing matches return 404; database failures return 503 instead of fake data. Responses are not cached. Other HTTP methods are unsupported.

Open the paths on the app's preview URL or use:

```bash
curl "$APP_URL/api/health"
curl "$APP_URL/api/matches"
curl "$APP_URL/api/matches/demo"
curl "$APP_URL/api/matches/demo/balls?since=10"
```

Set `APP_URL` to the preview address, or the published address once published. The preview host may require your Lovable session when tested outside the browser. These exact `/api` URLs follow any published-site access gate; they are not external webhook endpoints.

## Security
RLS is enabled on all four tables. Match, scorecard and player records have no direct read access for visitors or signed-in fans: they are served only through the read-only APIs, which run fixed queries on the server. Delivery history stays directly readable. Nobody but trusted service processes can insert deliveries, and history cannot be overwritten. Existing private profiles, roles and authentication are unchanged.

## Frontend reads
Home and Live Matches load stored match lists and scorecards; Predictions displays the stored demo score while submission remains preview-only. Match Centre displays stored batting/bowling statistics, both innings scorecards, delivery history (including illegal delivery badges), recent overs and runs by completed over. Initial SSR reads use `src/lib/cricket-data.functions.ts` as an adapter to the same API handler; browser navigation uses HTTP APIs via `src/lib/cricket-data.ts`. No browser table queries bypass access restrictions. Delivery pagination continues until an empty page. No timer polling or fabricated updates.

Leaderboard has no match scores or delivery data and no corresponding rankings endpoint; its fictional rankings remain explicitly labelled. Fixtures, prediction scoring, chat and AI also remain previews.

## Verification and limitations
- `VERIFY_PERSISTED_CRICKET=1 bun run test --maxWorkers=2`: 47 tests passed, including 15 opt-in read-only HTTP/persisted-data tests in `src/test/cricket-persisted.test.ts`. Without the flag, the 15 integration tests are skipped; the other 32 run normally.
- The persisted fixture covers normal delivery, four, six, wide, no-ball, non-striker run-out, multiple/batch legal deliveries, over completion, 120-ball innings transition and completed chase. These results are committed records, not rolled-back transactions.
- Browser checks passed for Home, Live Matches, Predictions, both match centres, honest Leaderboard labels, missing match, API failure/retry, empty list and phone layout.
- Fresh signed-out and signed-in fan direct requests: match/scorecard/player reads denied; ball history readable; delivery INSERT/UPDATE/DELETE denied with permission error 42501. History update/delete/truncate triggers remain enabled. Authentication itself was unchanged; profile and signed-in fan match reads were exercised, not password login or confirmation email.
- The independent review raised a fresh-database replay concern for the fingerprint-specific repair and manually inserted fixtures. This project uses one Lovable Cloud database for preview and publishing; the migration is already applied there. Reconstructing the app against a new database would require conditional seed repair and explicit fixture seeding. Do not replay the fingerprint-specific repair against genuine or different seed history.
- No WebSocket, scheduler, automatic simulator, prediction submission/scoring or AI integration. Reload or navigate to read fresh stored scores.
- A trusted producer must supply batters, bowlers and dismissals. Automatic strike rotation, batting order, bowling selection and full tournament/rain/super-over rules are future work.
- Health checks application availability only, not database connectivity. Match list is capped at 100; the frontend currently loads full delivery history (suitable for the two-innings T20 foundation, not an unlimited tournament archive).
