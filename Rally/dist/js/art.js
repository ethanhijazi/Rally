// All drawing that isn't game rules: scenes, fruit, ball, player.
export const INK = '#0f2540', YELLOW = '#dcff54', WHITE = '#fff'

// Match a canvas to its on-screen size. Returns [width, height] in CSS px.
export function fit(el) {
  const d = Math.min(devicePixelRatio, 2), w = el.clientWidth, h = el.clientHeight
  if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
    el.width = Math.round(w * d); el.height = Math.round(h * d)
    el.getContext('2d').setTransform(d, 0, 0, d, 0, 0)
  }
  return [w, h]
}
const disc = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
const poly = (c, color, ...pts) => { c.fillStyle = color; c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.closePath(); c.fill() }
const stroke = (c, color, width, ...pts) => {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'
  c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.stroke()
}
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/* ---------- Scenes, painted once per size and reused ---------- */
const cache = new Map()
export function scene(c, name, w, h, poster = false) {
  const d = Math.min(devicePixelRatio, 2), key = name + c.canvas.id
  let s = cache.get(key)
  if (!s || s.w !== w || s.h !== h || s.d !== d) {
    const el = document.createElement('canvas')
    el.width = Math.max(1, w * d); el.height = Math.max(1, h * d)
    const k = el.getContext('2d')
    k.scale(d, d);
    (name === 'orchard' ? orchard : stadium)(k, w, h, poster)
    cache.set(key, s = { el, w, h, d })
  }
  c.drawImage(s.el, 0, 0, w, h)
}

function tree(c, x, y, r, rnd, far) {
  const [dark, mid, light] = far ? ['#3f7f58', '#4b8d60', '#5b9d69'] : ['#1f5a43', '#2a6d4b', '#3b8254']
  c.fillStyle = far ? '#6b5a45' : '#5a4130'
  c.fillRect(x - r * .09, y - r * .3, r * .18, r * 1.05)
  const lobes = [[-.55, -.75, .52], [.55, -.75, .52], [0, -1.15, .62], [-.25, -.6, .55], [.3, -.6, .55]]
  lobes.forEach(([a, b, s]) => disc(c, x + a * r, y + b * r, s * r, dark))
  lobes.forEach(([a, b, s]) => disc(c, x + (a - .06) * r, y + (b - .1) * r, s * r * .86, mid))
  lobes.slice(0, 3).forEach(([a, b, s]) => disc(c, x + (a - .14) * r, y + (b - .2) * r, s * r * .5, light))
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 7, q = Math.sqrt(rnd()) * .8
    disc(c, x + Math.cos(a) * q * r, y - r * .85 + Math.sin(a) * q * r * .7, r * .065, i % 3 ? '#e2483d' : '#f3953a')
  }
}
function orchard(c, w, h, poster) {
  const rnd = random(77), hz = h * .56, u = Math.min(w, h * 1.6)
  c.fillStyle = '#fbe6bd'; c.fillRect(0, 0, w, h)
  disc(c, w * .76, h * .3, u * .085, '#fff6de')
  const hill = (y, amp, color, ph) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, h)
    for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, y - Math.sin(x / w * 5 + ph) * amp - Math.sin(x / w * 11 + ph) * amp * .3)
    c.lineTo(w, h); c.fill()
  }
  hill(hz - h * .07, h * .05, '#d6d69a', 1)
  hill(hz - h * .02, h * .035, '#a9c283', 3.2)
  c.fillStyle = '#6da35c'; c.fillRect(0, hz, w, h)
  // Mown rows running to the horizon
  for (let i = -9; i < 9; i += 2) poly(c, '#7bb065', [w / 2 + i * w * .03, hz], [w / 2 + (i + 1) * w * .03, hz], [w / 2 + (i + 1) * w * .2, h], [w / 2 + i * w * .2, h])
  for (const [d, far] of [[.12, 1], [.24, 1], [.42, 0], [.72, 0]])
    for (const side of [-1, 1]) tree(c, w / 2 + side * (w * .12 + w * .5 * d), hz + h * .3 * d, u * (.045 + .2 * d), rnd, far)
  // Shaded grass in front, a calm base for lettering and where the fruit comes from
  const edge = poster ? .7 : .83
  c.fillStyle = '#1f5a43'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * edge)
  for (let x = 0; x <= w + 10; x += 10) c.lineTo(x, h * edge + Math.sin(x / w * 4) * h * .018 - (x / 10 % 2) * h * .012)
  c.lineTo(w, h); c.fill()
}
function stadium(c, w, h, poster) {
  const rnd = random(42), hz = h * .46
  c.fillStyle = '#1b3355'; c.fillRect(0, 0, w, h)
  // Floodlights
  for (const x of [.3, .7]) {
    stroke(c, '#0f2540', w * .008, [w * x, h * .1], [w * x, hz])
    for (let i = 0; i < 8; i++) disc(c, w * x + (i % 4 - 1.5) * w * .022, h * .08 + (i >> 2) * w * .022, w * .0085, '#fff3cf')
  }
  // Stands
  poly(c, '#122846', [0, h * .2], [w * .3, h * .25], [w * .7, h * .25], [w, h * .2], [w, hz], [0, hz])
  const crowd = ['#2f4d78', '#3d5f8f', '#a8483f', '#c9d3e0', '#2f4d78', '#c99a3c'], gap = Math.max(7, w * .0115)
  for (let y = h * .265, row = 0; y < hz - h * .045; y += gap * 1.05, row++)
    for (let x = row % 2 * gap / 2; x < w; x += gap)
      if (rnd() > .12) disc(c, x + rnd() * 2, y + rnd() * 2, gap * .36, crowd[rnd() * 6 | 0])
  c.fillStyle = '#e9eef4'; c.fillRect(0, hz - h * .04, w, h * .04)
  c.fillStyle = '#a8483f'
  for (let i = 0; i < 6; i += 2) c.fillRect(i * w / 6, hz - h * .04, w / 6, h * .04)
  // Pitch, mown in bands that widen toward you
  c.fillStyle = '#2c8055'; c.fillRect(0, hz, w, h)
  for (let i = 0; i < 8; i += 2) {
    const a = (i / 8) ** 2, b = ((i + 1) / 8) ** 2
    c.fillStyle = '#33895c'; c.fillRect(0, hz + (h - hz) * a, w, (h - hz) * (b - a))
  }
  // Penalty box seen from the goal line
  const y1 = hz + (h - hz) * .22, line = '#e8f2ea', end = h * (poster ? .72 : .98)
  stroke(c, line, Math.max(2, h * .006), [-w * .05, end], [w * .24, y1], [w * .76, y1], [w * 1.05, end])
  c.beginPath(); c.ellipse(w / 2, y1, w * .1, h * .05, 0, Math.PI, 0); c.stroke()
  c.fillStyle = line; c.beginPath(); c.ellipse(w / 2, hz + (h - hz) * .36, w * .008, h * .006, 0, 0, 7); c.fill()
}
// The goal you are standing in
export function goal(c, w, h) {
  const t = Math.max(8, Math.min(w, h) * .022), x = w * .035, y = Math.max(h * .15, w > 760 ? 152 : 100)
  c.strokeStyle = '#ffffff24'; c.lineWidth = 1.5; c.beginPath()
  const g = t * 2
  for (let i = g; i < x + g * 3; i += g) { c.moveTo(i, y); c.lineTo(i, h); c.moveTo(w - i, y); c.lineTo(w - i, h) }
  for (let i = y + g; i < h; i += g) { c.moveTo(0, i); c.lineTo(x + g * 2, i); c.moveTo(w, i); c.lineTo(w - x - g * 2, i) }
  c.stroke()
  stroke(c, '#b8c4d0', t, [x + t * .25, h * 1.1], [x + t * .25, y + t * .25], [w - x + t * .25, y + t * .25], [w - x + t * .25, h * 1.1])
  stroke(c, WHITE, t * .75, [x, h * 1.1], [x, y], [w - x, y], [w - x, h * 1.1])
}

/* ---------- Fruit and ball: unit size, light from the top left ---------- */
export const FRUIT = {
  apple: { skin: '#dd3b38', shade: '#b32733', flesh: '#fdf0cf', juice: '#f7d98c' },
  orange: { skin: '#f58b22', shade: '#d76a12', flesh: '#ffb24a', juice: '#ffb24a' },
  melon: { skin: '#5aa84f', shade: '#3c8543', flesh: '#ee4f55', juice: '#ee4f55' },
  pear: { skin: '#c8cf45', shade: '#a2ab2d', flesh: '#fbf6d8', juice: '#e8ec9a' },
}
export const KINDS = Object.keys(FRUIT)

function outline(c, kind) {
  c.beginPath()
  if (kind === 'apple') {
    c.moveTo(0, -.72)
    c.bezierCurveTo(.35, -1.02, 1.05, -.85, 1, -.1); c.bezierCurveTo(.96, .55, .55, 1.08, .16, .95)
    c.quadraticCurveTo(0, .88, -.16, .95)
    c.bezierCurveTo(-.55, 1.08, -.96, .55, -1, -.1); c.bezierCurveTo(-1.05, -.85, -.35, -1.02, 0, -.72)
  } else if (kind === 'pear') {
    c.moveTo(0, -1.15)
    c.bezierCurveTo(.5, -1.15, .42, -.55, .62, -.2); c.bezierCurveTo(1.1, .5, .65, 1, 0, 1)
    c.bezierCurveTo(-.65, 1, -1.1, .5, -.62, -.2); c.bezierCurveTo(-.42, -.55, -.5, -1.15, 0, -1.15)
  } else c.arc(0, 0, 1, 0, 7)
  c.closePath()
}
export function fruit(c, kind, x, y, r, angle = 0) {
  const f = FRUIT[kind]
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(r, r)
  c.save()
  outline(c, kind); c.clip()
  c.fillStyle = f.shade; c.fillRect(-2, -2, 4, 4)
  c.save(); c.translate(-.13, -.13); outline(c, kind); c.fillStyle = f.skin; c.fill(); c.restore()
  if (kind === 'melon') for (let i = -2; i < 3; i++) {
    c.strokeStyle = '#2b6b3b'; c.lineWidth = .15; c.lineJoin = 'round'; c.beginPath()
    for (let j = -6; j <= 6; j++) c.lineTo(i * .46 * Math.cos(j / 6 * 1.35) + (j % 2 ? .05 : -.05), j / 6 * 1.05)
    c.stroke()
  }
  c.restore()
  c.fillStyle = '#ffffff80'; c.beginPath(); c.ellipse(-.45, -.36, .2, .12, -.8, 0, 7); c.fill()
  const top = kind === 'pear' ? -1.12 : kind === 'apple' ? -.7 : -.95
  if (kind !== 'melon') {
    stroke(c, '#5a4130', .11, [0, top], [.08, top - .34])
    c.fillStyle = '#3b8254'; c.beginPath(); c.moveTo(.06, top - .12)
    c.quadraticCurveTo(.3, top - .55, .8, top - .36); c.quadraticCurveTo(.5, top + .02, .06, top - .12); c.fill()
  }
  c.restore()
}
// One half of a cut fruit, showing the inside. side is 1 or -1.
export function half(c, kind, x, y, r, cut, side) {
  const f = FRUIT[kind]
  c.save(); c.translate(x, y); c.rotate(cut); c.scale(r, r)
  c.beginPath(); c.rect(-2, side > 0 ? 0 : -2, 4, 2); c.clip()
  outline(c, kind); c.fillStyle = f.skin; c.fill()
  c.scale(.86, .86); outline(c, kind)
  c.fillStyle = kind === 'melon' || kind === 'orange' ? '#f6f0cf' : f.flesh; c.fill()
  if (kind === 'orange') for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    poly(c, f.flesh, [Math.cos(a + .39) * .1, Math.sin(a + .39) * .1], [Math.cos(a + .08) * .88, Math.sin(a + .08) * .88], [Math.cos(a + .39) * .94, Math.sin(a + .39) * .94], [Math.cos(a + .7) * .88, Math.sin(a + .7) * .88])
  }
  if (kind === 'melon') disc(c, 0, 0, .9, f.flesh)
  const seeds = kind === 'melon' ? 9 : kind === 'orange' ? 0 : 4
  for (let i = 0; i < seeds; i++) {
    const a = i * 6.283 / seeds + .4, q = kind === 'melon' ? .55 : .24
    c.fillStyle = '#4a2f24'; c.beginPath(); c.ellipse(Math.cos(a) * q, Math.sin(a) * q, .1, .055, a, 0, 7); c.fill()
  }
  c.restore()
}
export function ball(c, x, y, r, angle = 0) {
  c.save(); c.translate(x, y); c.scale(r, r)
  c.beginPath(); c.arc(0, 0, 1, 0, 7); c.clip()
  c.fillStyle = '#f7f9fb'; c.fillRect(-1, -1, 2, 2)
  c.save(); c.rotate(angle)
  const pent = (px, py, s, a) => {
    c.beginPath()
    for (let i = 0; i < 5; i++) c.lineTo(px + s * Math.sin(i * 1.2566 + a), py - s * Math.cos(i * 1.2566 + a))
    c.closePath(); c.fillStyle = '#1b2c44'; c.fill()
  }
  pent(0, 0, .34, 0)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566, at = (q, o = 0) => [Math.sin(a + o) * q, -Math.cos(a + o) * q]
    stroke(c, '#1b2c44', .045, at(.34), at(.68))
    stroke(c, '#1b2c44', .045, at(.68), at(.86, .38)); stroke(c, '#1b2c44', .045, at(.68), at(.86, -.38))
    pent(...at(1, .628), .36, a + .628)
  }
  c.restore()
  // Shade on the lower right
  c.fillStyle = '#1b2c4433'; c.beginPath(); c.arc(0, 0, 1.2, 0, 7); c.arc(-.2, -.22, 1.06, 0, 7, true); c.fill()
  c.restore()
}

/* ---------- Player ---------- */
const LINKS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]]
// Thin tracked skeleton, for the camera view
export function bones(c, pose, at, width) {
  for (const [a, b] of LINKS) if (pose[a] && pose[b]) stroke(c, WHITE, width, at(pose[a]), at(pose[b]))
  for (const i of [11, 12, 13, 14, 23, 24]) if (pose[i]) disc(c, ...at(pose[i]), width * 1.5, WHITE)
  for (const i of [15, 16]) if (pose[i]) { disc(c, ...at(pose[i]), width * 4, INK); disc(c, ...at(pose[i]), width * 3, YELLOW) }
}
// Solid see-through figure, for inside a game
const layer = document.createElement('canvas')
export function figure(c, pose, at, w, h) {
  const p = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].reduce((o, i) => (pose[i] && (o[i] = at(pose[i])), o), {})
  if (!p[11] || !p[12]) return
  if (layer.width !== w || layer.height !== h) { layer.width = w; layer.height = h }
  const k = layer.getContext('2d'), s = Math.min(Math.abs(p[12][0] - p[11][0]), w * .2)
  k.clearRect(0, 0, w, h)
  for (const [a, b] of LINKS) if (p[a] && p[b]) stroke(k, WHITE, s * (a > 22 ? .3 : .22), p[a], p[b])
  if (p[23] && p[24]) poly(k, WHITE, p[11], p[12], p[24], p[23])
  if (p[0]) disc(k, ...p[0], s * .3, WHITE)
  c.globalAlpha = .28; c.drawImage(layer, 0, 0, w, h); c.globalAlpha = 1
}
export function glove(c, x, y, r, angle, flip) {
  c.save(); c.translate(x, y); c.rotate(angle + Math.PI / 2); c.scale(flip ? -r : r, r)
  for (const [color, grow] of [[INK, .22], [YELLOW, 0]]) {
    for (const [fx, len] of [[-.48, -1], [-.16, -1.18], [.16, -1.14], [.47, -.92]]) stroke(c, color, .3 + grow, [fx, 0], [fx * 1.12, len])
    stroke(c, color, .32 + grow, [.35, .4], [.92, -.12])
    c.fillStyle = color; c.beginPath(); c.roundRect(-.64 - grow / 2, -.35 - grow / 2, 1.28 + grow, 1.1 + grow, .28); c.fill()
  }
  c.fillStyle = WHITE; c.beginPath(); c.roundRect(-.56, .72, 1.12, .34, .1); c.fill()
  c.restore()
}
// Tapered swipe behind a hand. points: newest last.
export function trail(c, points, width) {
  for (let i = 1; i < points.length; i++) stroke(c, WHITE, width * i / points.length, points[i - 1], points[i])
}
