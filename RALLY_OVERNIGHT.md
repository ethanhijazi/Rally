# Rally overnight
Both GitHub tips matched 4966d464f6d25d552412e1a97f6a07d0ee551b26. Branch dev/rally-overnight.
Use the last checkpoint below. Local only. Real camera, Mac, iPhone, physical paddle and Safari tests outstanding. Native Git credentials unavailable.
Phase 1 • Add scale-relative gestures and stabilize torso prediction. Tested with node tests.mjs. Next • Map music and implement Rhythm Rush.
Phase 2 • Add Rhythm Rush with original pulse and timed swipe windows. Tested with node tests.mjs. Next • Street Dash lane rules.
Phase 3 • Add Street Dash with variable lane sequences and low impact gates. Tested with node tests.mjs. Next • Printable marker and Rally Tennis.
Phase 4 • Prototype mirrored three-dot paddle and AI court returns. Tested with node tests.mjs. Next • Profiles and browser QA.

Local Chromium QA loaded all five cards through the real entry. A 390 × 844 iframe with simulated time, touch events, mock audio clock and missing camera pose verified all five scoring and results, pause, resume, replay, return, lost state, 20 daily hits and 2.5 completed minutes. No recorded camera data. Audio pulse measured at 50 centiseconds using waveform onset autocorrelation. Real audio playback and device delay unverified.
Benchmark on this machine took about 17–22 ms for 10,000 synthetic one-joint plus body updates. Stationary alternating ±0.002 jitter retained about 0.9% mean absolute error. Excludes model inference.
Phase 5 • Add responsive arcade shelf with local profiles and daily progress. Tested with node tests.mjs. Next • Test Gentle lane shifts and music timing on Mac with iPhone camera.

## Afterglow sprint
Baseline 488e455 on dev/rally-overnight. Local branch dev/afterglow. See RALLY_VISION.md. Real player tests outstanding.
Completed • Focus the match HUD and make lost tracking recoverable. Next • Rebuild cue rendering and difficulty.
Completed • Give each court distinctive movement and fair contact windows. Next • House Cup and responsive home screen.
Completed • Launch House Cup and add local browser regression coverage. Next • Comfort checks and camera recovery tests.
Completed • Enable seated one-hand play and validate the camera lifecycle. Next • Verify remote tree and run the physical morning playtest described in RALLY_VISION.md.

## Rally Night
Baseline 59a4bddeb124425ba983d84f1392aa9c36ebd278 on dev/rally-overnight. Local work on dev/night. Local-only sprint. Next • isolate match randomness, implement turn handoffs and test seeded parity.
Completed • Isolate seeded challenges from frame cadence and particle randomness. Next • Party setup, turn prompts and podium.
Completed • Add Rally Night handoffs, tied podiums and rotating rematches. Next • Daily course and focused practice segments.
Completed • Add daily courses and ten second practice replays. Next • Check delayed frames, motion range and TV readability.
Completed • Reject stale poses and expose camera and worker timing separately. Next • Test a slow precision event and inspect the final screen layouts.
Completed • Guide Lantern Drift with precision holds and verify Rally Night. Next • Test two differently sized players sharing a camera on Mac and iPhone, compare Compact and calibrated travel, measure response and verify audio sync.

## First Serve
Baseline aa99609362768a1db845bd47558faf27254dd668 on dev/rally-overnight. Working locally on dev/first-serve.
Completed • Separate marker islands and measure tennis aim in time. Next • Add guided reach check and private numeric download.
Completed • Guide mirrored reach and release camera resources on stop. Next • Run the high density and focus checks and verify final device instructions.
Completed • Keep setup visible on small screens and document device playtests. Next • Use the First Serve checklist in README.md on physical hardware before tuning more thresholds.
