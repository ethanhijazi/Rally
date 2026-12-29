import { reachCheck } from './serve.js'
// Three-step setup: stand in view, arms wide, hands up. Produces the box your hands can reach,
// which is then stretched over the whole screen.
import { tracker, feed, palm, readout, LEFT, RIGHT } from './tracking.js'
import { fit, bones } from './art.js'

const STEPS = [
  { title: 'Stand where the camera can see you', hold: 1 },
  { title: 'Open your arms comfortably', hold: 0.8 },
  { title: 'Lift both hands comfortably', hold: 0.8 },
]
const EDGE = 0.08 // the screen edge sits a little inside full reach, so nobody has to strain

const $ = (id) => document.getElementById(id)
let test = null
let step = 0,
  held = 0,
  waited = 0,
  reach = {},
  done = null

export function beginCalibration(onDone) {
  test = null
  step = held = waited = 0
  $('calib-steps').hidden = $('assist').checked
  reach = {}
  done = onDone
  show('Starting the camera')
}
export function show(text) {
  set($('calib-title'), text)
}
const set = (el, text) => {
  if (el.textContent !== text) el.textContent = text
}

// Average over the hold, so one bad reading can't set your reach.
const settle = (side, v, dt) => {
  reach[side] = (reach[side] ?? v) + (v - (reach[side] ?? v)) * Math.min(1, dt * 6)
}

// Checks the current step. Returns { ok, hint }.
function check(dt) {
  const p = tracker.pose,
    a = tracker.aspect
  const [ls, rs, lh, rh] = [11, 12, 23, 24].map((i) => p[i])
  if (!ls || !rs) return { hint: 'Looking for you' }
  const width = Math.hypot(rs.x - ls.x, (rs.y - ls.y) / a)
  const unit = width * a // shoulder width measured in screen heights
  const mid = (ls.x + rs.x) / 2,
    top = (ls.y + rs.y) / 2
  const left = palm(p, LEFT),
    right = palm(p, RIGHT)

  if (step === 0) {
    if (width > 0.23 || unit > 0.32 || !lh || !rh) return { hint: 'Take a step back' }
    if (unit < 0.08) return { hint: 'Come a little closer' }
    if (mid < 0.36) return { hint: 'Step to your right' }
    if (mid > 0.64) return { hint: 'Step to your left' }
    if (top < unit * 1.2) return { hint: 'Tilt your screen back a little' }
    reach.b = (lh.y + rh.y) / 2
    return { ok: true, hint: 'Good spot, stay there' }
  }
  if (!left || !right)
    return { hint: waited > 4 ? 'Step back so both hands stay in the picture' : 'Show both hands' }
  if (step === 1) {
    const out = width * ($('effort').selectedIndex === 0 ? 0.7 : 1.05),
      level = unit * 1.1
    if (left.x > ls.x - out || right.x < rs.x + out) return { hint: 'Wider' }
    if (Math.abs(left.y - ls.y) > level || Math.abs(right.y - rs.y) > level)
      return { hint: 'Keep them at shoulder height' }
    settle('l', left.x, dt)
    settle('r', right.x, dt)
    return { ok: true, hint: 'Hold it' }
  }
  if (Math.max(left.y, right.y) > top - unit * ($('effort').selectedIndex === 0 ? 0.55 : 0.9))
    return { hint: 'Higher' }
  settle('t', Math.max(0, (left.y + right.y) / 2), dt)
  return { ok: true, hint: 'Hold it' }
}

export function calibrationFrame(dt, hands) {
  drawMirror()
  if (!tracker.ready || !done) return
  const quality = readout()
  set(
    $('quality'),
    tracker.lagging
      ? 'Camera delayed'
      : `Best wrist visibility ${quality.visibility}% · ${quality.tracking}/s · frame age ${quality.age} ms`,
  )
  if (test) {
    show(test.side ? 'Move slowly to your right' : 'Move slowly to your left')
    set($('calib-hint'), 'Hold a mint dot inside the ring')
    set(
      $('calib-note'),
      'Use either hand. Try Short or Compact hand travel in Setup if the ring feels far away.',
    )
    $('calib-steps').hidden = true
    if (reachCheck($('mirror'), hands, test, dt)) {
      const finish = done
      done = null
      finish()
    }
    return
  }
  if ($('assist').checked) {
    const visible = !!(tracker.pose[15] || tracker.pose[16])
    held = visible ? held + dt : 0
    show('Show one wrist')
    set($('calib-hint'), visible ? 'Hold steady' : 'Show one wrist in the frame')
    set($('calib-note'), 'Move high for stars and low to duck. No bending needed.')
    if (held >= 0.65) {
      tracker.box = { l: 0.18, r: 0.82, t: 0.16, b: 0.8 }
      test = { held: 0, side: 0 }
    }
    return
  }
  const { ok, hint } = check(dt)
  waited += dt
  held = Math.max(0, held + (ok ? dt : -dt * 2))
  show(STEPS[step].title)
  set($('calib-hint'), hint)
  const r = readout()
  set(
    $('calib-note'),
    r.camera && r.camera < 20
      ? `Your camera is only managing ${r.camera} pictures a second. Turn on more light for better tracking.`
      : r.tracking
        ? `Tracking ${r.tracking} times a second`
        : '',
  )
  $('calib').classList.toggle('good', !!ok)
  document.querySelectorAll('#calib-steps li').forEach((li, i) => {
    li.dataset.state = i < step ? 'done' : i === step ? 'now' : 'next'
    li.style.setProperty('--p', i < step ? 1 : i === step ? Math.min(1, held / STEPS[i].hold) : 0)
  })
  if (held < STEPS[step].hold) return
  held = waited = 0
  if (++step < STEPS.length) return
  const w = reach.r - reach.l,
    h = reach.b - reach.t
  tracker.box = { l: reach.l + w * EDGE, r: reach.r - w * EDGE, t: reach.t + h * EDGE, b: reach.b }
  test = { held: 0, side: 0 }
}

// Mirrored camera picture with the tracked body on top, letterboxed so players can see the full reach area.
export function drawMirror(canvas = $('mirror')) {
  const [w, h] = fit(canvas),
    c = canvas.getContext('2d')
  c.fillStyle = '#0f2540'
  c.fillRect(0, 0, w, h)
  if (!w || feed.readyState < 2) return
  const s = Math.min(w / feed.videoWidth, h / feed.videoHeight)
  const vw = feed.videoWidth * s,
    vh = feed.videoHeight * s,
    x = (w - vw) / 2,
    y = (h - vh) / 2
  c.save()
  c.translate(w, 0)
  c.scale(-1, 1)
  c.drawImage(feed, x, y, vw, vh)
  c.restore()
  bones(c, tracker.pose, (p) => [x + p.x * vw, y + p.y * vh], Math.max(2, w * 0.006))
}
