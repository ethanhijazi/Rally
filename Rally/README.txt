RALLY
Browser games you play by moving, using your laptop camera.

RUN IT
Open Terminal on a Mac with Python 3. Type cd followed by a space, drag this Rally folder into Terminal and press Return. Run
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
Open http://localhost:8000 in Chrome or Safari. Control-C stops the server.

OPTIONAL MAC CONTINUITY CAMERA (UNVERIFIED ON HARDWARE)
Needs an iPhone XR or later on iOS 16 or later, and macOS Ventura or later.
1. Sign in to the same Apple Account on both, with Wi-Fi and Bluetooth on for both. On the iPhone, check Settings > General > AirPlay & Continuity > Continuity Camera is on.
2. Lock the iPhone and stand it sideways next to the screen, back cameras facing you. If available, try a trusted USB connection.
3. In Rally, turn on the camera and pick the iPhone from the camera list. Rally remembers it.
4. In the green video menu at the top of the Mac screen, turn off Center Stage. It moves the picture and throws off the setup.

PLAY
1. Turn on the camera and allow video. Step back in good light until your head, hips and both hands fit.
2. Open your arms comfortably and lift your hands, then guide the mint dot left and right into the rings. For seated play choose Setup and one-hand assist before turning on the camera. Use Skip setup at any time.
3. Raise a hand and hold it over a game or button until the ring closes. That is a click. Arms at your sides never click.
Juice Jump: swipe either hand through the fruit. Box Hero: cover the ball with a hand or your chest as the ring closes. Each hit is 10 points.
If the camera loses you, the clock stops and restarts with a countdown when you are back.
Without the camera, use a mouse, touch or the arrow keys. Escape pauses. T shows live tracking numbers.
No microphone, recording, video uploads or analytics.

CODE (no build step)
dist/index.html, dist/style.css   screens and look
dist/js/app.js                    screen flow
dist/js/tracking.js               camera choice, body tracking, hands
dist/js/pose-worker.js            runs the body model in the background, picks the best setup for the machine
dist/js/filter.js                 smoothing and lag prediction (the numbers to tune are at the top)
dist/js/calibration.js            the three setup steps
dist/js/hold.js                   hands-free buttons: add data-hold to any button to make it work by hand
dist/js/games.js                  shared rules, fruit and goalkeeper games
dist/js/art.js                    shared drawing

If tracking acts strangely, add ?tracker=cpu to the address to skip the graphics chip.

Includes Google MediaPipe Tasks Vision 0.10.22-rc.20250304 and Pose Landmarker Full and Lite float16 v1 (dist/LICENSE.txt, https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js) and the Archivo typeface (dist/fonts/LICENSE.txt).
