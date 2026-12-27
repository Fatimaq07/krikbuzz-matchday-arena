# M3 real-time match engine
- [x] Inspect existing APIs, match schema, delivery uniqueness, authorization and hosting guidance.
- [x] User chose strict native WebSockets and a three-second simulator; assess a separately hosted real-time service.
- [ ] Confirm the external hosting provider and paid always-on service before provisioning or deploying.
- [ ] Implement persisted simulator state, atomic/idempotent generation, cricket rotation and admin-only controls after the hosting choice.
- [ ] Connect authenticated match subscriptions, sequence replay and connection status without redesign.
- [ ] Verify real persisted delivery broadcasts across two clients, reconnect recovery, authorization and 50-client capacity; document actual results.

Blocked on approval of the external hosting provider and its recurring costs. No application code, match records, access rules or dependencies changed during the feasibility inspection.
