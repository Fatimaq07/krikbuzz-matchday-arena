# M3 real-time match engine
- [x] Inspect existing APIs, match schema, delivery uniqueness, authorization and hosting guidance.
- [ ] Settle hosting approach with the user: native WebSocket hosting is not documented for Lovable Publish; a guaranteed three-second continuous simulator is not established by workflow documentation.
- [ ] Implement persisted simulator state, atomic/idempotent generation, cricket rotation and admin-only controls after the hosting choice.
- [ ] Connect authenticated match subscriptions, sequence replay and connection status without redesign.
- [ ] Verify real persisted delivery broadcasts across two clients, reconnect recovery, authorization and 50-client capacity; document actual results.

Blocked on the user’s hosting choice. No application code, match records, access rules or dependencies changed during the feasibility inspection.
