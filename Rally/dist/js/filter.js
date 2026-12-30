// Turns jumpy, slightly late camera readings of one joint into a steady position for "right now".
// Units are camera frames (0..1) and seconds.
// 0 while a joint is basically still, 1 once it is clearly moving. Keeps sensor noise out of the prediction.
const moving = speed => Math.max(0, Math.min(1, (speed - .12) / .35))
const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt))

export const TUNING = {
  steady: 1.6,    // lower = calmer when still, but slower to start moving
  follow: 14,     // higher = follows fast moves more tightly
  velocity: 7,    // how quickly the speed estimate reacts
  lead: .5,       // share of the camera delay to predict away
  maxLead: .1,    // never predict further than this, or stops overshoot
  maxSpeed: 9,    // frames per second; quicker than an arm can move means a misread
  memory: .25,    // seconds to keep a joint the camera briefly loses
}

export class JointFilter {
  constructor(tuning = TUNING) { this.k = tuning; this.seen = -Infinity }

  // A camera reading p, taken at time t. sure: how sure the model is (0..1).
  // heard: when that reading reached us. A slow camera delivers old readings on a steady schedule.
  add(p, t, sure, heard = t) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return
    const k = this.k, dt = t - this.seen
    // Harder to appear than to stay, so a hand doesn't flicker at the limit.
    const known = dt < k.memory
    if (!(sure >= (known ? .35 : .55)) || dt <= 0) return
    if (!known) {
      Object.assign(this, { x: p.x, y: p.y, vx: 0, vy: 0, rawX: p.x, rawY: p.y, seen: t, heard, odd: 0, shown: null })
      return
    }
    // One impossible jump is a misread. Two in a row means the hand really is there.
    if (Math.hypot(p.x - this.rawX, p.y - this.rawY) / dt > k.maxSpeed && !this.odd) { this.odd = 1; return }
    this.odd = 0
    const av = alpha(k.velocity, dt)
    this.vx += ((p.x - this.rawX) / dt - this.vx) * av
    this.vy += ((p.y - this.rawY) / dt - this.vy) * av
    const speed = Math.hypot(this.vx, this.vy)
    const a = alpha(k.steady + k.follow * speed * moving(speed), dt)
    // Move by the known speed first, then correct, so smoothing itself adds little delay.
    const m = moving(speed)
    const px = this.x + this.vx * dt * m, py = this.y + this.vy * dt * m
    this.x = px + (p.x - px) * a
    this.y = py + (p.y - py) * a
    this.rawX = p.x
    this.rawY = p.y
    this.seen = t
    this.heard = heard
  }

  // Best guess for time t, or null if the joint is gone. dt: time since the last call.
  at(t, dt) {
    const k = this.k, age = t - this.seen
    if (!(t - this.heard < k.memory)) { this.shown = null; return null }
    const speed = Math.hypot(this.vx, this.vy)
    const lead = Math.min(k.maxLead, Math.max(0, age)) * k.lead * moving(speed)
    const x = this.x + this.vx * lead, y = this.y + this.vy * lead
    // Spread each correction over a couple of screen refreshes instead of jumping.
    const e = this.shown ? 1 - Math.exp(-dt * (12 + moving(speed) * 60)) : 1
    const s = this.shown ||= { x, y }
    s.x += (x - s.x) * e
    s.y += (y - s.y) * e
    return { x: s.x, y: s.y }
  }
}
