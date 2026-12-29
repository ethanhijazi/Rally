// Label separate color islands. Keep the search bounded even against noisy scenery.
let labels = new Uint8Array(),
  stack = new Int32Array()
export function locate(data, w, h) {
  const size = w * h
  if (labels.length !== size) {
    labels = new Uint8Array(size)
    stack = new Int32Array(size)
  }
  for (let j = 0; j < size; j++) {
    const i = j * 4,
      r = data[i],
      g = data[i + 1],
      b = data[i + 2]
    labels[j] =
      r > 120 && r > g * 1.8 && r > b * 1.45
        ? 1
        : g > 95 && g > r * 1.6 && g > b * 1.4
          ? 2
          : b > 100 && b > r * 1.8 && b > g * 1.45
            ? 3
            : 0
  }
  const groups = [[], [], []]
  function visit(j, k, n) {
    if (labels[j] === k) {
      labels[j] = 0
      stack[n++] = j
    }
    return n
  }
  for (let j = 0; j < size; j++) {
    const k = labels[j]
    if (!k) continue
    let n = visit(j, k, 0),
      area = 0,
      x = 0,
      y = 0,
      x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0
    while (n) {
      const i = stack[--n],
        u = i % w,
        v = (i / w) | 0
      x += u
      y += v
      area++
      x0 = Math.min(x0, u)
      x1 = Math.max(x1, u)
      y0 = Math.min(y0, v)
      y1 = Math.max(y1, v)
      if (u) n = visit(i - 1, k, n)
      if (u + 1 < w) n = visit(i + 1, k, n)
      if (v) n = visit(i - w, k, n)
      if (v + 1 < h) n = visit(i + w, k, n)
    }
    const a = x1 - x0 + 1,
      b = y1 - y0 + 1
    if (
      area < 10 ||
      area < a * b * 0.53 ||
      Math.min(a, b) < 0.62 * Math.max(a, b) ||
      !x0 ||
      !y0 ||
      x1 === w - 1 ||
      y1 === h - 1
    )
      continue
    const list = groups[k - 1]
    if (list.length >= 10) return null
    list.push([x / area, y / area, area])
  }
  let found = null
  for (const red of groups[0])
    for (const green of groups[1])
      for (const blue of groups[2]) {
        const match = triangle([red, green, blue], w, h)
        if (match) {
          if (found) return null // ambiguous, defer to wrists
          found = match
        }
      }
  return found
}
function triangle(dots, w, h) {
  const areas = dots.map((d) => d[2])
  if (Math.min(...areas) < 0.55 * Math.max(...areas)) return null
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
export function clearPaddle() {
  point = ctx = null
  labels = new Uint8Array()
  frameTime = -1
  last = -Infinity
}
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
