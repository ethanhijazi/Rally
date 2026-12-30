// Capture time shares the document time origin on supported video callbacks.
// Otherwise the callback is a lower bound on age, not camera exposure time.
// Some browsers report capture times from an unrelated clock, so distrust anything over a second.
export function stamp(taken, now) {
  const known = Number.isFinite(taken) && taken > 0 && taken <= now && now - taken < 1000
  return { time: known ? taken : now, source: known ? 'capture' : 'callback' }
}
export function ageMs(now, frame) {
  return frame == null ? Infinity : Math.max(0, now - frame)
}
// Compare with when a picture reached the page, not when it was taken. A wireless camera can run a
// steady quarter second behind and still be perfectly usable.
export const tooOld = (now, frame) => ageMs(now, frame) >= 250
export function scalePoint(p, b, gain = 1) {
  return {
    x: 0.5 + gain * ((p.x - b.l) / (b.r - b.l) - 0.5),
    y: 0.5 + gain * ((p.y - b.t) / (b.b - b.t) - 0.5),
  }
}
