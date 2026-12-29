// Camera + pose tracking. Everything here is mirrored, so x=0 is the player's left as they see it on screen.
export const LEFT = 15, RIGHT = 16
const FULL_FRAME = { l: .08, r: .92, t: .08, b: .85 }

export const feed = document.getElementById('feed')
export const tracker = { on: false, ready: false, pose: [], box: { ...FULL_FRAME }, aspect: 4 / 3 }

let stream, model, wake, serial = 0
let lastFrame = -1, lastRead = 0, lastSeen = 0, cost = 0
let smooth = {}

export class CameraError extends Error {}

// Resolves true when tracking is live, false if it was cancelled while starting.
export async function startCamera(onStatus, onLost) {
  if (!navigator.mediaDevices?.getUserMedia)
    throw new CameraError('The camera needs HTTPS or localhost. You can still play with a mouse.')
  const id = ++serial
  tracker.on = true
  tracker.box = { ...FULL_FRAME }
  try {
    onStatus('Allow the camera when your browser asks')
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false })
    if (id !== serial) { s.getTracks().forEach(t => t.stop()); return false }
    stream = s
    feed.srcObject = s
    s.getVideoTracks()[0].onended = () => { if (id === serial) { stopCamera(); onLost() } }
    await feed.play()
    if (id !== serial) return false
    onStatus('Loading the body tracker')
    if (!model) {
      const { FilesetResolver, PoseLandmarker } = await import('../vision_bundle.mjs')
      const m = await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('./wasm'),
        { baseOptions: { modelAssetPath: './pose.task' }, runningMode: 'VIDEO' })
      if (model) m.close()
      else model = m
    }
    if (id !== serial) return false
    tracker.aspect = feed.videoWidth / feed.videoHeight || 4 / 3
    tracker.ready = true
    lastFrame = -1
    keepAwake()
    return true
  } catch (e) {
    if (id !== serial) return false
    stopCamera()
    throw new CameraError(e.name === 'NotAllowedError'
      ? 'The camera is blocked. Allow it in your browser settings and try again.'
      : 'The camera or body tracker did not start. You can still play with a mouse.')
  }
}

export function stopCamera() {
  serial++
  tracker.on = tracker.ready = false
  tracker.pose = []
  smooth = {}
  stream?.getTracks().forEach(t => t.stop())
  stream = null
  feed.srcObject = null
  wake?.release().catch(() => {})
  wake = null
}

// Nobody touches the laptop during motion play, so stop the display from sleeping.
async function keepAwake() {
  const id = serial
  try {
    const lock = await navigator.wakeLock?.request('screen')
    if (id === serial) wake = lock
    else lock?.release()
  } catch { /* not supported or battery saver: harmless */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && tracker.ready) keepAwake() })

// Runs the pose model when there is a new video frame. Returns false if tracking crashed.
export function readPose(t) {
  if (!tracker.ready) return true
  // Leave at least half the time for the game, so slow machines keep a smooth picture.
  if (t - lastRead > Math.max(30, cost * 2) && feed.readyState >= 2 && feed.currentTime !== lastFrame) {
    lastFrame = feed.currentTime
    lastRead = t
    try {
      const began = performance.now()
      const raw = model.detectForVideo(feed, t).landmarks[0] || []
      cost += (performance.now() - began - cost) * .2
      tracker.pose = raw.map(p => p.visibility >= .55 ? { x: 1 - p.x, y: p.y } : null)
      if (raw.length) lastSeen = t
    } catch { return false }
  }
  if (t - lastSeen > 500) tracker.pose = []
  return true
}

// The palm sits past the wrist, toward the index knuckle.
export function palm(pose, side) {
  const wrist = pose[side], finger = pose[side + 4]
  if (!wrist) return null
  return finger ? { x: wrist.x + (finger.x - wrist.x) * .6, y: wrist.y + (finger.y - wrist.y) * .6 } : wrist
}

// Camera position -> screen position (0..1), using the reach measured in calibration.
export function toScreen(p) {
  const b = tracker.box
  return { x: (p.x - b.l) / (b.r - b.l), y: (p.y - b.t) / (b.b - b.t) }
}
const clamp = v => Math.max(0, Math.min(1, v))

// Smoothed hands for this frame: { 15: {x, y, raised, angle}, 16: ... } in screen units.
export function readHands(t, dt) {
  const pose = tracker.pose, out = {}
  for (const side of [LEFT, RIGHT]) {
    const p = palm(pose, side)
    let s = smooth[side]
    if (p) {
      const target = toScreen(p), x = clamp(target.x), y = clamp(target.y)
      if (!s) s = smooth[side] = { x, y, angle: -Math.PI / 2 }
      // Steady when the hand is still, quick when it moves.
      const k = 1 - Math.exp(-dt * (9 + Math.hypot(x - s.x, y - s.y) * 220))
      s.x += (x - s.x) * k
      s.y += (y - s.y) * k
      s.seen = t
      const wrist = pose[side], elbow = pose[side - 2], hip = pose[side + 8], shoulder = pose[side - 4]
      if (elbow) s.angle = Math.atan2(p.y - elbow.y, (p.x - elbow.x) * tracker.aspect)
      // An arm hanging at your side should never press anything.
      s.raised = hip && shoulder ? wrist.y < hip.y - (hip.y - shoulder.y) * .15 : !elbow || wrist.y < elbow.y
    }
    // Fast swipes blur for a frame or two, so keep a hand briefly after it drops out.
    if (s && t - s.seen < 250) out[side] = s
    else delete smooth[side]
  }
  return out
}
