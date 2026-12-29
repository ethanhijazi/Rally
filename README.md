# Rally • Local motion arcade

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1 --directory Rally/dist`. Open http://localhost:8000 and press Control-C in Terminal to stop. No build or internet connection is needed. See Rally/README.txt for camera setup.

Pick a profile and a game. A round takes 30 seconds. With camera off, drag or move the pointer or use arrow keys. Escape pauses. Replay or select All games. The sound button in the lobby mutes the original Rhythm Rush track. If hands-free selection cannot start sound, start a round by clicking a card.

With camera on, clear arm space and stand centered through the countdown with hips and shoulders visible. Use Gentle for smaller movements. T toggles camera rate, tracking rate, estimated delay and body state. The clock stops on input loss. Keep the room well lit.

- Rhythm Rush • Sweep through rings as they meet. Mint is your left and rose is your right when both hands are visible. Bend slightly or move the pointer to the bottom quarter for DUCK. Music was generated with Sound for this game. Beat spacing is 500 ms with the first target at 1.47 s.
- Street Dash • Shift your hips or move horizontally into the marked lane. Reach overhead or move to the top quarter for stars. Bend for bars. No jumping.
- Rally Tennis • Use small horizontal strokes through the landing ring. Aim opposite the rival for a bonus. Either wrist works.
- Juice Jump and Box Hero • Swipe through fruit or cover shots as rings close.

## Optional paddle experiment

Print Rally/dist/paddle.svg in color at actual size. Attach flat to a soft paddle. Keep clear of people and furniture. Enable Paddle lab and face all dots toward the camera, red up. Check for Locked and near −90° in the lobby. Move closer if dots are too small. Use camera setup again to adjust reach. The three color centers estimate position and in-plane angle only. Angle rotates the graphic, stroke direction controls aim. Missing dots revert to wrist input. Similar colors, low light, blur and edge-on rotation can break detection. No markerless paddle support.

Scores, completed round minutes and daily hits are browser-local per profile. Minutes include manual play and do not measure exercise. No frames or poses are saved. Use the same localhost port to retain scores.

## Checks

Run `node tests.mjs` with Node 24. Synthetic inputs cover joint noise, loss, body gestures, paired slices, scoring windows, lane gates, marker occlusion, returns and record rollover. Physical camera and acoustic timing need a real playtest.
