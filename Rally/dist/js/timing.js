// Capture time shares the document time origin on supported video callbacks.
// Otherwise the callback is a lower bound on age, not camera exposure time.
export function stamp(taken, now) {
  const known = Number.isFinite(taken) && taken > 0 && taken <= now
  return { time: known ? taken : now, source: known ? 'capture' : 'callback' }
}
export function ageMs(now, frame) {
  return frame == null ? Infinity : Math.max(0, now - frame)
}
export const tooOld = (now, frame) => ageMs(now, frame) >= 250
export function scalePoint(p, b, gain = 1) {
  return {
    x: 0.5 + gain * ((p.x - b.l) / (b.r - b.l) - 0.5),
    y: 0.5 + gain * ((p.y - b.t) / (b.b - b.t) - 0.5),
  }
}
