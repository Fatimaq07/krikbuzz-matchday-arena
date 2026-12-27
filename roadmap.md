# M3 real-time match engine
- [x] Private per-match live channel for signed-in users; every stored delivery is announced after it is saved.
- [x] Ordered replay from the last sequence shown, on every announcement and reconnection.
- [x] Server simulator for `demo` with strike rotation, bowler changes, innings change and admin-only start/pause/resume/stop.
- [x] Verified with real stored deliveries: two browsers, a dropped connection, 50 simultaneous clients, 3-second spacing, fan/visitor refusals.
- [ ] Press Start on the admin page once the preview has picked up this save, to confirm the background run itself (waits on the next message; it cannot be started in the same turn that created it).
- [ ] Publish before using the simulator on the live site (waits on the user).
