# M3 real-time match engine
- [x] Private per-match live channel for signed-in users; every stored delivery is announced after it is saved.
- [x] Ordered replay from the last sequence shown, on every announcement and reconnection.
- [x] Server simulator for `demo` with strike rotation, bowler changes, innings change and admin-only start/pause/resume/stop.
- [x] Verified with real stored deliveries: two browsers, a dropped connection, 50 simultaneous clients, 3-second spacing, fan/visitor refusals.
- [x] Start button confirmed with a real background run (13 deliveries, 3.0 s apart).
- [ ] Publish before using the simulator on the live site (waits on the user).

# M4–M6 (master brief)
- [x] M4: prediction submission, locking, settlement from stored deliveries, history.
- [x] Leaderboard from settled predictions (overall and demo match), own rank.
- [x] M5: Fan Zone match chat with history, live delivery, reports, admin removal, 5 messages per 10 seconds.
- [x] M6: Ask AI grounded in stored match data.
- [ ] An administrator account (waits on the user naming the account).
- [ ] Publish (waits on the user).
