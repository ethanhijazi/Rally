// Three compact color clusters, rejected if another object contaminates the geometry.
export function locate(data, w, h) {
  const dots = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2]
    const k =
      r > 120 && r > g * 1.8 && r > b * 1.45
        ? 0
        : g > 95 && g > r * 1.6 && g > b * 1.4
          ? 1
          : b > 100 && b > r * 1.8 && b > g * 1.45
            ? 2
            : -1
    if (k < 0) continue
    const d = dots[k]
    d[0] += (i / 4) % w
    d[1] += Math.floor(i / 4 / w)
    d[2]++
  }
  for (const d of dots) {
    if (d[2] < 10) return null
    d[0] /= d[2]
    d[1] /= d[2]
  }
  const lengths = dots.map(([x, y], i) => Math.hypot(x - dots[(i + 1) % 3][0], y - dots[(i + 1) % 3][1]))
  const s = Math.max(...lengths)
  if (Math.min(...lengths) < s * 0.7 || dots.some((d) => d[2] < s * s * 0.09 || d[2] > s * s * 0.44))
    return null
  const [[a, b], [l, m], [r, n]] = dots
  if ((l - a) * (n - b) - (r - a) * (m - b) >= 0) return null
  const x = (a + l + r) / 3,
    y = (b + m + n) / 3
  return { x: 1 - x / w, y: y / h, angle: Math.atan2(b - y, x - a) }
}
let frameTime = -1,
  changed = 0,
  ctx,
  last = -Infinity,
  point = null
export function paddle(video, now) {
  if (!video.videoWidth || video.readyState < 2) {
    point = null
    return null
  }
  if (video.currentTime !== frameTime) {
    changed = now
    frameTime = video.currentTime
  }
  if (now - changed > 250) return null
  if (now - last < 55) return point
  last = now
  if (!ctx) ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const w = 320,
    h = Math.round((w * video.videoHeight) / video.videoWidth)
  if (ctx.canvas.width !== w || ctx.canvas.height !== h) {
    ctx.canvas.width = w
    ctx.canvas.height = h
  }
  ctx.drawImage(video, 0, 0, w, h)
  point = locate(ctx.getImageData(0, 0, w, h).data, w, h)
  return point
}
