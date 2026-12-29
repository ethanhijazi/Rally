RALLY
Browser games you play by moving, using your laptop camera.

RUN IT
Open Terminal on a Mac with Python 3. Type cd followed by a space, drag this Rally folder into Terminal and press Return. Run
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
Open http://localhost:8000 in Chrome or Safari. Control-C stops the server.

PLAY
1. Turn on the camera and allow video. Step back in good light until your head, hips and both hands fit.
2. Follow the setup: find your spot, arms wide, hands up. It measures your reach so your hands can get to every edge of the screen.
3. Raise a hand and hold it over a game or button until the ring closes. That is a click. Arms at your sides never click.
Juice Jump: swipe either hand through the fruit. Box Hero: cover the ball with a hand or your chest as the ring closes. Each hit is 10 points.
If the camera loses you, the clock stops and restarts with a countdown when you are back.
Without the camera, use a mouse, touch or the arrow keys. Escape pauses.
No microphone, recording, video uploads or analytics.

CODE (no build step)
dist/index.html, dist/style.css   screens and look
dist/js/app.js                    screen flow
dist/js/tracking.js               camera, body tracking, hand smoothing
dist/js/calibration.js            the three setup steps
dist/js/hold.js                   hands-free buttons: add data-hold to any button to make it work by hand
dist/js/games.js                  rules and scoring for both games
dist/js/art.js                    all drawing

Includes Google MediaPipe Tasks Vision 0.10.22-rc.20250304 and Pose Landmarker Lite float16 v1 (dist/LICENSE.txt, https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js) and the Archivo typeface (dist/fonts/LICENSE.txt).
