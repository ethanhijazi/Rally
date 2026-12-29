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

## Review notes
The second visual pass covered all five games, laptop and phone lobby layouts. At 320 px, labels overlapped poster art, so the compact layout now allows taller tiles and a shorter wordmark. Calm visuals limits decorative motion without hiding play cues. On the real local Chromium entry, an unmuted MP3 playback sample read 1.926 seconds alongside 1.914 seconds in the game. A single snapshot shows clock coupling only. It says nothing about speaker, camera or player latency.

Remaining playtest • Start with Gentle on a Mac. Try one House Cup with a camera, compare left/right beat contacts and the first late shot, leave and return to frame, then play one seated Dash. Only after testing wrist play, check the paper marker on a soft paddle in good light. Test Continuity Camera separately. No physical devices, player footage, Safari or real sound output were used in automated QA.
## Enable seated one-hand play and validate the camera lifecycle
Support directional wrist controls and a short one-hand setup. Fit the entire camera image in calibration. Discard stale marker frames and keep swipe paths across repeated audio timestamps. Synthetic stream and landmark tests confirmed setup, loss, reacquisition, manual fallback and stream release.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.

# Rally Night
The Afterglow screen review at 1280 × 760 showed a strong six-tile lobby with no sign of whose turn comes next. Keep that grid. Give shared matches an explicit ready screen and a dedicated results board. No simultaneous tracking. The old fruit and keeper scheduler consumed the same random stream as particles and drifted with frame time. Adaptive rush note density would give different players different charts. Fix both before comparing people.
## Isolate seeded challenges from frame cadence and particle randomness
Use equal-weight accuracy and tie-aware ranks. Simulated 2, 3 and 4 player rotations, rejected duplicate names and compared charts across streaks.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
## Add Rally Night handoffs, tied podiums and rotating rematches
Keep names and standings in memory. A click confirms each new player so reaching during a change cannot start the timer. Browser tested ten Cup turns and four Rush turns including ties and rematch. No change to solo browser storage.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
## Add daily courses and ten second practice replays
Five daily games rotate with a day seed and accuracy goal. A missed cue opens its surrounding section without changing records. Browser passed five repeatable finales, daily miss replay, party and solo checks. Keep minutes limited to completed solo rounds and label manual play.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
## Reject stale poses and expose camera and worker timing separately
Keep one job in flight with a latest-frame slot. Drop captures and results aged 250 ms or more. Stats distinguishes callback age from capture age and worker cost. Injected 360 ms worker delay triggered Camera delayed and recovered, followed by occlusion and manual stop. Added compact hand travel and TV view with clear-space guidance.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
## Guide Lantern Drift with precision holds and verify Rally Night
A calm precision event rewards steady aim with a light over a lake. Keep the five-game Cup unchanged. Inspected desktop and phone lobby, handoff and lake. Chromium passed the local suite including simulated wrist, keyboard, pointer and touch, party turns and daily retries after fixing a missing impact filter value. Blank-frame CPU model median 39.6 ms here is not player latency.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.

# First Serve
## Separate marker islands and measure tennis aim in time
The old four-frame window covered 133 ms at 30 Hz and 33 ms at 120 Hz. A 67 ms interpolated interval now gives equal aim in synthetic strokes through 120 Hz. The three-dot sheet keeps wrist fallback and rejects ambiguous matches. Synthetic rotations, sizes, missing dots, wrong handedness and a red distractor passed. Chromium recognized the actual SVG at 24 to 140 pixels and rendered one A4 or Letter page with a 140 mm target and 50 mm check line. Physical print and grip remain untested.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
## Guide mirrored reach and release camera resources on stop
A skippable hold exercise checks both sides, with actual wrist visibility and frame age. Explicit local export allows only timing, counts and scores. Stop clears preview pixels and releases the worker. Browser exercised camera restart, assisted calibration, local download, printed SVG in a synthetic stream, loss to wrist mode and all existing rounds. Visual review found a backing pixel mismatch in the exercise. Switched to CSS units with a new 2x pixel check pending full rerun.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
## Keep setup visible on small screens and document device playtests
Inspected all six active courts, lobby and portrait calibration. Chromium passed a 2x ring pixel assertion, keyboard focus, 568 by 320 landscape preview, denial, camera cleanup, wrist fallback, JSON download, full Cup, solo and party replay, daily practice, storage isolation and external request checks. Full CPU blank-frame median 40.3 ms locally. Printed size, physical movement, actual sound sync, Mac Safari, iOS and Continuity Camera need real devices.
Verified with node tests.mjs and module syntax checks. Physical device response remains unverified.
