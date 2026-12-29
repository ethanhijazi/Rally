# Afterglow • A living-room night at the arcade

Start at 488e455cf2eb6a934a4ceff913ba90c0368d9d5c. Build locally on dev/afterglow and deliver as a fast-forward on dev/rally-overnight. No site deployment.

The original 1280 × 760 review showed a wall of controls above five similar cards, a large score block and a tiny lane command. Design for one glance at the playfield. Keep instructions next to actions and make the current goal brighter than scenery.

Acceptance checks
- A hit updates points, visible feedback and the optional impact sound request on the same simulation tick. Aim for under 1 ms of game logic per tick, excluding video, paint and output.
- A pending cue is readable for at least one second at entry difficulty. A lost player can switch to manual without losing their score.
- All five games work with one pointer. All-games play needs no equipment, no jumping and no navigation between rounds beyond a single confirmation.
- No horizontal overflow at phone and laptop sizes. Menus respect reduced motion. Separate synthetic benchmarks from physical latency.
## Focus the match HUD and make lost tracking recoverable
Shrank score chrome and added a time rail, big game cue, noise impacts, score pop and explicit manual recovery. Fruit and keeper reward clean streaks. Chromium fixture completed five scored rounds and lost state.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
