# Rally • Local motion arcade

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1 --directory Rally/dist`. Open http://localhost:8000 and press Control-C in Terminal to stop. No build or internet connection is needed. See Rally/README.txt for camera setup.

Pick a profile and a game. A round takes 30 seconds. With camera off, drag or move the pointer or use arrow keys. Escape pauses. Replay or select All games. The sound button in the lobby mutes the original Rhythm Rush track. If hands-free selection cannot start sound, start a round by clicking a card.

With camera on, clear arm space and stand centered through the countdown with hips and shoulders visible. Use Gentle for smaller movements. T toggles camera rate, tracking rate, estimated delay and body state. The clock stops on input loss. Keep the room well lit.

- Rhythm Rush • Sweep through rings as they meet. Mint is your left and rose is your right when both hands are visible. Bend slightly or move the pointer to the bottom quarter for DUCK. Music was generated with Sound for this game. Beat spacing is 500 ms with the first target at 1.47 s.
- Street Dash • Shift your hips or move horizontally into the marked lane. Reach overhead or move to the top quarter for stars. Bend for bars. No jumping.
- Rally Tennis • Use small horizontal strokes through the landing ring. Aim opposite the rival for a bonus. Either wrist works.
- Juice Jump and Box Hero • Swipe through fruit or cover shots as rings close.

## First Serve • Device playtest

1. On the Mac, use the loopback server above. Enter full screen from the browser View menu. Try Practice → Rally Tennis with the pointer first. Press Escape to pause. Leave enough space for a small relaxed movement in either direction.
2. In Setup, choose Gentle and optionally one-hand assist for seated play. Choose Turn on camera and allow video only. Pick a camera in the setup screen if the browser lists more than one. Return with Camera setup to switch again. The chosen device ID and label may be remembered in this browser.
3. Start empty-handed. Open your arms and lift your hands only as far as comfortable, or show one wrist in assist mode. Follow the two rings from left to right. Hold the mint dot inside each for half a second. Your left should be screen left. If the rings feel far apart, skip setup, select Short or Compact and try again. Check for stable wrist visibility and increasing frame rate. Visibility is a model estimate, not a measure of positional accuracy.
4. Try a slow left and right stroke through the landing ring. Compare wrist and optional printed marker input. Cover one dot and check for Wrist mode, then uncover and look for Marker locked. Step out of view without the prop to check pause and countdown recovery. Try Rhythm Rush for sound timing and a two-person Night for handoffs. End with Turn off camera and confirm the browser camera indicator clears.
5. Optional local troubleshooting via Setup → Playtest data → Save numbers. The JSON contains available camera and worker rates per second, frame age, processing cost and delay in ms, skipped and stale frame counts, strongest wrist visibility percent and last completed round totals. Camera numbers require a live camera. T shows whether age starts at capture or callback. These values exclude display lag. The file stays on your device.

### iPhone and iPad

Mac localhost only serves the Mac. For standalone Safari testing, use a trusted local server on the phone or tablet that serves the copied Rally/dist folder on that device’s own localhost with JavaScript modules and WASM support. Open its loopback URL in Safari, try touch first, then grant camera permission and check both orientations. A plain HTTP address on the Mac’s LAN is unsuitable for camera access. No mobile server or certificate is included.

For an optional Mac camera source, try Continuity Camera with a compatible locked, mounted iPhone near the display. Enable Wi-Fi, Bluetooth and Continuity Camera and use the same Apple Account with two-factor authentication. Select it only if it appears in the browser camera list. Disable Center Stage if available. This path runs the game on the Mac. Physical device and Safari compatibility remain unverified.

## Optional paddle experiment

Open Setup → Print marker or open Rally/dist/print.html. Print in color at actual size and check that the bar measures 50 mm. Attach flat to a soft paddle. Keep clear of people and furniture. Enable Paddle lab and face all dots toward the camera, red up. Check for Locked and near −90° in the lobby. Move closer if dots are too small. Use camera setup again to adjust reach. The three color centers estimate position and in-plane angle only. Angle rotates the graphic, stroke direction controls aim. Missing dots revert to wrist input. Similar colors, low light, blur and edge-on rotation can break detection. No markerless paddle support.

Scores, completed round minutes and daily hits are browser-local per profile. Minutes include manual play and do not measure exercise. No frames or poses are saved. Use the same localhost port to retain scores.

## Checks

Run `node tests.mjs` with Node 24. Synthetic inputs cover joint noise, loss, body gestures, paired slices, scoring windows, lane gates, marker occlusion, returns and record rollover. Physical camera and acoustic timing need a real playtest.

## House Cup

Choose a player and press House Cup to start a five-game run. Each round is 30 seconds with a rest between games. Press Next or hold a raised hand over it. Each game contributes its rounded hit percentage, so every game is worth 100 even when point scales differ. Aim for 200 for bronze, 325 for silver, or 425 for gold. Replay the whole Cup from the results. All games leaves the run, keeping completed round scores. Single games remain available from the lobby.

## Comfort and access

Open Setup before starting the camera. Gentle accepts smaller movements and slows difficulty changes. Player, movement, hand travel, view, comfort and sound choices are remembered in this browser. One-hand assist uses one visible wrist for the entire arcade, including seated play. Move it left or right to change lanes, high to collect stars and low for bars. When changing assist settings with the camera running, use Camera setup to recalibrate. Calm visuals reduces background movement and particles. System reduced-motion settings also apply. Press M to toggle audio or T for tracking stats.

Stand centered with clear space. Stop and rest as needed. A lost player can return to view or stop the camera and finish manually. A disconnected camera pauses the game. Paddle lab is optional and experimental. Use a soft prop only.

## Browser regression

Optional developer check with Python Playwright and its Chromium browser installed: run `python3 smoke.py` from the root. This uses a temporary loopback server, synthetic camera input, a separate blank-frame model test and a deterministic mock clock. No real camera or saved browser profile is used. Screenshots are disabled by default. Set RALLY_SHOTS=1 to capture lobby layouts locally. See RALLY_VISION.md for benchmark scope.

## Rally Night

Choose Rally Night for two to four people sharing a screen. Enter different nicknames and choose one game or House Cup. Keep one person in camera view. Rest between turns and press Ready, or hold a raised hand over it, when the next player is in place. Leaving a match that has started asks first. Everyone plays the same course for 30 seconds per game. Accuracy is worth up to 100 per game. Rematch rotates the starting player. Party names and standings stay in the tab and disappear on reload. Holding a hand over a dropdown moves to its next choice.

Try Lantern Drift for a slower round. Guide either wrist, the pointer, touch or arrow keys into the light and hold until it fills. Play it alone, in Practice or as a single Rally Night event. The five-game Cup stays the same.

Practice gives ten-second sections with movement tips. Today offers a repeatable course and an accuracy goal based on the local date. After missing a target there, choose Practice last miss to revisit that section. Practice and party turns do not change solo records.

For a smaller reach, open Setup and try Short or Compact hand travel. TV view enlarges cues on the current display. Connect a larger display separately if desired. Keep the camera centered and clear space around the player. If the video stalls, let tracking recover or stop the camera to continue manually.
