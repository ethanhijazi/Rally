import { clearPaddle } from './paddle.js'
import { stamp, ageMs, tooOld, scalePoint } from './timing.js'
// Camera + body tracking. Everything here is mirrored, so x=0 is the player's left as they see it on screen.
import { JointFilter, TUNING } from './filter.js'

export const LEFT = 15,
  RIGHT = 16
const FULL_FRAME = { l: 0.08, r: 0.92, t: 0.08, b: 0.85 }
const JOINTS = [0, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28]
const SAVED = 'rally-camera'

export const feed = document.getElementById('feed')
export const tracker = {
  on: false,
  ready: false,
  aspect: 4 / 3,
  box: { ...FULL_FRAME },
  pose: [], // smoothed and predicted to this instant
  stats: { setup: '', camera: 0, tracking: 0, delay: 0 },
}

let stream,
  wake,
  worker,
  loading,
  serial = 0
let filters = {},
  busy = null, // the picture being worked on, if any
  shot = null,
  sent = null,
  lastResult = 0,
  lost = () => {}

export class CameraError extends Error {}

/* ---------- Choosing a camera ---------- */
// Names are only available once the browser has camera permission.
export async function listCameras() {
  const all = (await navigator.mediaDevices?.enumerateDevices?.().catch(() => [])) || []
  // Desk View is the iPhone's picture of the table, never of the player.
  return all
    .filter((d) => d.kind === 'videoinput' && d.deviceId && !/desk view/i.test(d.label))
    .map((d, i) => ({
      id: d.deviceId,
      name: d.label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '') || `Camera ${i + 1}`,
    }))
}
export const currentCamera = () => stream?.getVideoTracks()[0]?.getSettings().deviceId
export function chooseCamera(id, name) {
  try {
    localStorage.setItem(SAVED, JSON.stringify({ id, name }))
  } catch {
    /* private mode */
  }
}
function savedCamera() {
  try {
    return JSON.parse(localStorage.getItem(SAVED))
  } catch {
    return null
  }
}

async function openCamera() {
  // 720p uses the camera's full width. 60 pictures a second halves the delay where the camera can do it.
  const want = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } }
  const open = (extra) =>
    navigator.mediaDevices.getUserMedia({ video: { ...want, ...extra }, audio: false })
  // Null if that camera is unplugged or busy, so another one can step in
  const exactly = (id) =>
    open({ deviceId: { exact: id } }).catch((e) => {
      if (e.name === 'NotAllowedError') throw e
      return null
    })
  const saved = savedCamera()
  const first = (saved && (await exactly(saved.id))) || (await open({ facingMode: 'user' }))
  if (!saved || first.getVideoTracks()[0].getSettings().deviceId === saved.id) return first
  // Some browsers hand out new ids on every visit, so fall back to the camera's name.
  const match = (await listCameras()).find((c) => c.name === saved.name)
  if (!match || match.id === first.getVideoTracks()[0].getSettings().deviceId) return first
  first.getTracks().forEach((t) => t.stop())
  return (await exactly(match.id)) || open({ facingMode: 'user' })
}

/* ---------- Starting and stopping ---------- */
// Resolves true when tracking is live, false if it was cancelled while starting.
export async function startCamera(onStatus, onLost) {
  if (!navigator.mediaDevices?.getUserMedia)
    throw new CameraError('The camera needs HTTPS or localhost. You can still play with a mouse.')
  const id = ++serial
  lost = onLost
  tracker.on = true
  tracker.box = { ...FULL_FRAME }
  try {
    onStatus('Allow the camera when your browser asks')
    const s = await openCamera()
    if (id !== serial) {
      s.getTracks().forEach((t) => t.stop())
      return false
    }
    stream = s
    feed.srcObject = s
    s.getVideoTracks()[0].onended = () => {
      if (id === serial) {
        stopCamera()
        onLost('The camera was disconnected')
      }
    }
    await feed.play()
    if (id !== serial) return false
    onStatus('Loading the body tracker')
    await startWorker()
    if (id !== serial) return false
    tracker.aspect = feed.videoWidth / feed.videoHeight || 4 / 3
    tracker.ready = true
    lastResult = 0
    Object.assign(tracker.stats, {
      visibility: 0,
      camera: 0,
      tracking: 0,
      delay: 0,
      cost: 0,
      frame: null,
      heard: null,
      arrived: null,
      skipped: 0,
      late: 0,
      source: 'callback',
    })
    tracker.started = performance.now()
    watchFrames(id)
    keepAwake()
    return true
  } catch (e) {
    if (id !== serial) return false
    stopCamera()
    throw new CameraError(
      e.name === 'NotAllowedError'
        ? 'The camera is blocked. Allow it in your browser settings and try again.'
        : e.name === 'NotFoundError'
          ? 'No camera found. You can still play with a mouse.'
          : 'The camera or body tracker did not start. You can still play with a mouse.',
    )
  }
}

// keepTracker: true when only swapping cameras, so the body model doesn't have to load again.
export function stopCamera(keepTracker = false) {
  clearPaddle()
  for (const id of ['mini', 'mirror']) {
    const c = document.getElementById(id)
    c.getContext('2d').clearRect(0, 0, c.width, c.height)
  }
  document.getElementById('camera-list').replaceChildren()
  if (!keepTracker) {
    cancelWorker?.()
    cancelWorker = null
    worker = loading = null
    busy = null
  }
  serial++
  tracker.on = tracker.ready = false
  tracker.pose = []
  filters = {}
  shot = sent = null
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
  feed.srcObject = null
  wake?.release().catch(() => {})
  wake = null
}

let cancelWorker
function startWorker() {
  return (loading ||= new Promise((resolve, reject) => {
    const fail = (message) => {
      cancelWorker = null
      worker?.terminate()
      worker = loading = null
      busy = null
      reject(new Error(message))
      if (tracker.ready) {
        stopCamera()
        lost('Body tracking stopped')
      }
    }
    worker = new Worker(new URL('./pose-worker.js', import.meta.url))
    cancelWorker = () => {
      worker.onmessage = worker.onerror = null
      worker.terminate()
      resolve()
    }
    worker.onerror = (e) => fail(e.message)
    worker.onmessage = ({ data }) => {
      if (data.type === 'error') return fail(data.message)
      tracker.stats.setup = data.setup
      if (data.type === 'ready') return resolve()
      busy = null
      receive(data)
      if (shot && shot !== sent) send() // a newer picture arrived meanwhile
    }
    // Add ?tracker=cpu to the address if a graphics driver misbehaves.
    const from = new URLSearchParams(location.search).get('tracker') === 'cpu' ? 1 : 0
    worker.postMessage({ type: 'start', root: new URL('../', import.meta.url).href, from })
  }))
}

// Nobody touches the laptop during motion play, so stop the display from sleeping.
async function keepAwake() {
  const id = serial
  try {
    const lock = await navigator.wakeLock?.request('screen')
    if (id === serial) wake = lock
    else lock?.release()
  } catch {
    /* not supported or battery saver: harmless */
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && tracker.ready) keepAwake()
})

/* ---------- Camera pictures in, body positions out ---------- */
const average = (old, value) => (old ? old + (value - old) * 0.08 : value)

// Called the moment each camera picture arrives, instead of checking on a timer.
function watchFrames(id) {
  let previous = 0,
    seen = -1
  const next = () =>
    feed.requestVideoFrameCallback
      ? feed.requestVideoFrameCallback(arrived)
      : requestAnimationFrame(poll)
  const poll = (now) => {
    if (id !== serial) return
    if (feed.currentTime === seen) return requestAnimationFrame(poll)
    seen = feed.currentTime
    arrived(now)
  }
  const arrived = (_, info) => {
    if (id !== serial) return
    next()
    const now = performance.now(),
      taken = info?.captureTime
    if (previous && now - previous < 1000)
      tracker.stats.camera = average(tracker.stats.camera, now - previous)
    previous = now
    tracker.stats.arrived = now
    const when = stamp(taken, now)
    if (busy && shot !== sent) tracker.stats.skipped++
    shot = { ...when, arrived: now, id }
    if (!busy) send()
  }
  next()
}

// One picture at a time, always the newest, so a queue of old pictures can never build up.
async function send() {
  const s = (sent = shot)
  if (!s || !worker) return
  if (tooOld(performance.now(), s.arrived)) {
    tracker.stats.late++
    return
  }
  busy = s
  try {
    const picture = await createImageBitmap(feed)
    if (s.id !== serial) {
      picture.close()
      release(s)
      return
    }
    // MediaPipe needs times that only ever go up, across cameras too.
    s.time = Math.max(s.time, lastSent + 0.01)
    lastSent = s.time
    worker.postMessage({ type: 'picture', picture, time: s.time }, [picture])
  } catch {
    release(s)
  }
}
// Only the picture that holds the tracker may free it. A new worker may already be on another one.
function release(s) {
  if (busy !== s) return
  busy = null
  if (shot && shot !== s) send()
}
let lastSent = 0

function receive({ points, time, cost }) {
  if (!tracker.ready || sent?.id !== serial || sent.time !== time) return
  const now = performance.now(),
    stats = tracker.stats
  if (lastResult && now - lastResult < 1000) stats.tracking = average(stats.tracking, now - lastResult)
  lastResult = now
  stats.source = sent.source
  if (Number.isFinite(cost)) stats.cost = average(stats.cost, cost)
  stats.delay = average(stats.delay, now - time)
  if (tooOld(now, sent.arrived)) {
    stats.late++
    return
  }
  stats.frame = time
  stats.heard = now
  stats.visibility = Math.round(
    100 * Math.max(0, points?.[15]?.visibility || 0, points?.[16]?.visibility || 0),
  )
  if (points)
    for (const i of JOINTS)
      (filters[i] ||= new JointFilter(
        [11, 12, 23, 24].includes(i) ? { ...TUNING, steady: 1.25, lead: 0.24, maxSpeed: 4 } : TUNING,
      )).add({ x: 1 - points[i].x, y: points[i].y }, time / 1000, points[i].visibility, now / 1000)
}

// Call once per screen refresh.
export function updatePose(dt) {
  const now = performance.now() / 1000,
    pose = []
  tracker.lagging = tracker.ready && tooOld(now * 1000, tracker.stats.heard ?? tracker.started)
  if (tracker.ready && !tracker.lagging)
    for (const i of JOINTS) pose[i] = filters[i]?.at(now, dt) || null
  tracker.pose = pose
}

// Stats in plain numbers, for the setup screen and the T readout.
export function readout() {
  const s = tracker.stats,
    rate = (ms) => (ms ? Math.round(1000 / ms) : 0)
  const now = performance.now()
  return {
    visibility: tracker.lagging ? 0 : s.visibility,
    camera: ageMs(now, s.arrived) > 500 ? 0 : rate(s.camera),
    tracking: !lastResult || now - lastResult > 500 ? 0 : rate(s.tracking),
    age: s.frame == null ? '—' : Math.round(ageMs(now, s.frame)),
    source: s.source,
    cost: s.cost ? Math.round(s.cost) : '—',
    late: s.late,
    skipped: s.skipped,
    delay: Math.round(s.delay),
    setup: s.setup,
    size: `${feed.videoWidth}×${feed.videoHeight}`,
  }
}

/* ---------- Hands ---------- */
// The palm sits past the wrist, toward the index knuckle.
export function palm(pose, side) {
  const wrist = pose[side],
    finger = pose[side + 4]
  if (!wrist) return null
  return finger
    ? { x: wrist.x + (finger.x - wrist.x) * 0.6, y: wrist.y + (finger.y - wrist.y) * 0.6 }
    : wrist
}

// Camera position -> screen position (0..1), using the reach measured in calibration.
export function toScreen(p) {
  return scalePoint(p, tracker.box, tracker.gain)
}
const clamp = (v) => Math.max(0, Math.min(1, v))

// Hands for this screen refresh: { 15: {x, y, raised, angle}, 16: ... } in screen units.
export function readHands() {
  const pose = tracker.pose,
    out = {}
  for (const side of [LEFT, RIGHT]) {
    const p = palm(pose, side)
    if (!p) continue
    const s = toScreen(p),
      wrist = pose[side],
      elbow = pose[side - 2],
      hip = pose[side + 8],
      shoulder = pose[side - 4]
    out[side] = {
      x: clamp(s.x),
      y: clamp(s.y),
      angle: elbow ? Math.atan2(p.y - elbow.y, (p.x - elbow.x) * tracker.aspect) : -Math.PI / 2,
      // An arm hanging at your side should never press anything.
      raised:
        hip && shoulder ? wrist.y < hip.y - (hip.y - shoulder.y) * 0.15 : !elbow || wrist.y < elbow.y,
    }
  }
  return out
}
