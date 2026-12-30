// Use torso lengths so camera distance doesn't dictate how far a player must move.
export class Body {
  reset() {
    this.base = null
    this.last = {}
    this.samples = []
  }
  constructor() {
    this.reset()
  }
  // centering: true during a countdown. Wherever the player stands when it ends becomes the center.
  sample(p, gentle = true, centering = false) {
    const valid = [11, 12, 23, 24].every((i) => p[i])
    const state = { valid, lane: 0, duck: false, reach: false, events: [] }
    if (!valid) {
      this.last = {}
      this.samples = []
      return state
    }
    const x = (p[23].x + p[24].x) / 2,
      y = (p[23].y + p[24].y) / 2
    const top = (p[11].y + p[12].y) / 2,
      scale = Math.max(0.09, y - top)
    if (!this.base || centering) {
      this.samples.push({ x, y, scale })
      if (this.samples.length < 12) return { ...state, valid: false }
      if (this.samples.length > 20) this.samples.shift()
      const median = (k) => this.samples.map((a) => a[k]).sort((a, b) => a - b)[this.samples.length >> 1]
      this.base = { x: median('x'), y: median('y'), scale: median('scale') }
    }
    const b = this.base,
      dx = (x - b.x) / b.scale,
      dy = (y - b.y) / b.scale
    const factor = gentle ? 0.6 : 1
    state.lane = Math.abs(dx) > factor * (this.last.lane ? 0.26 : 0.42) ? Math.sign(dx) : 0
    state.duck = dy > factor * (this.last.duck ? 0.16 : 0.29)
    state.reach = [15, 16].some(
      (i) => p[i] && top - p[i].y > factor * scale * (this.last.reach ? 0.2 : 0.36),
    )
    for (const key of ['lane', 'duck', 'reach'])
      if (state[key] !== this.last[key] && state[key])
        state.events.push({ type: key, value: state[key] })
    this.last = state
    return state
  }
}
export const body = new Body()

// Pick a single wrist for seated play. Keep it until lost, even when hands cross.
export function assist(hands, last) {
  const side = hands[last] ? last : Object.keys(hands)[0]
  const p = hands[side]
  if (!p) return { valid: false, events: [] }
  return {
    side,
    valid: true,
    events: [],
    lane: p.x < 0.35 ? -1 : p.x > 0.65 ? 1 : 0,
    reach: p.y < 0.3,
    duck: p.y > 0.71,
  }
}
