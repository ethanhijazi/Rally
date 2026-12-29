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
## Give each court distinctive movement and fair contact windows
Rush uses an eight-sided tunnel, L and R arcs, and 225 ms beginner windows. Six waveform sections confirmed peaks at 460 to 470 ms per half second. Dash gates pass through center and the skyline marks three districts. Tennis uses horizontal swing travel and estimates opponent reach after a reaction delay. Calm freezes scenery and reduces sparks. 30, 60 and 120 Hz traces matched at 1935, 795 and 535 points. 18,900 ticks took 26 ms in one Node run excluding paint and inference.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
## Launch House Cup and add local browser regression coverage
Five 30-second rounds contribute up to 100 each based on accuracy. Confirm between rounds to rest. Setup folds away, and the same four profiles retain Cup bests. Chromium scored all five, exercised denial, loss and manual recovery, replay, profile switching and reload. Reviewed screenshots at laptop and phone sizes. Full CPU worker on 12 blank frames after 8 warm-ups had median 41.9 ms, detector only.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
