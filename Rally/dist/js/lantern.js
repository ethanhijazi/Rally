// Ten drifting lights over a lake. Contact is integrated in seconds, not frames.
export const lantern = {
  name: 'Lantern Drift',
  noun: 'lit',
  how: 'Follow the gold light • hold until the ring fills',
}
export function light(seed, n, age) {
  const phase = (seed + n * 5) * 2.39996
  return {
    x: 0.5 + Math.sin(phase) * 0.219 + 0.066 * Math.sin(age * 1.7 + phase),
    y: 0.5 + 0.145 * Math.cos(phase * 1.57) + 0.055 * Math.sin(age * 1.33),
  }
}
export function launch(g) {
  g.seed = g.fixed ? g.seed : Math.floor(Math.random() * 1000)
  g.lit = []
  g.charge = 0
  g.current = Math.ceil(g.start / 3)
  g.paths = {}
  g.complete = false
  g.inside = false
}
export function drift(g, dt, hands) {
  const now = (g.elapsed = Math.min(g.end, g.elapsed + dt))
  const n = g.current,
    start = n * 3,
    age = now - start
  if (age < 0 || start + 3 > g.end) return
  const spot = light(g.seed, n, age)
  if (!g.complete) {
    g.inside = Object.values(hands).some(
      (p) => Math.hypot(p.x - spot.x, p.y - spot.y) <= (g.gentle ? 0.127 : 0.102),
    )
    const required = (g.gentle ? 0.46 : 0.58) + n * 0.019
    g.charge = Math.max(0, g.charge + (Math.min(dt, age) * (g.inside ? 1 : -0.7)) / required)
    if (g.charge >= 1) {
      g.complete = true
      g.hits++
      g.chain++
      const gain = 10 + Math.min(5, g.chain) + Math.max(0, Math.floor(6 - age * 3))
      g.points += gain
      g.lit.push({ ...spot, start: now, gain })
    }
  }
  if (age >= 3 - 1e-8) {
    g.shots++
    if (!g.complete) {
      g.chain = 0
      g.missed = now
    }
    g.current++
    g.charge = 0
    g.complete = false
    g.inside = false
  }
}
export function lake(c, w, h, g, hands) {
  const t = g.elapsed,
    motion = g.calm ? 0 : t
  const sky = c.createLinearGradient(0, 0, 0, h)
  for (const [p, color] of [
    [0, '#090d35'],
    [0.44, '#613779'],
    [0.68, '#ff9772'],
    [0.69, '#583068'],
    [1, '#071632'],
  ])
    sky.addColorStop(p, color)
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  const unit = Math.min(w, h),
    gold = '#ffe683'
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x * w, y * h, r, 0, Math.PI * 2)
    c.fill()
  }
  function text(s, x, y, size, color = 'white') {
    c.fillStyle = color
    c.font = '800 ' + size + 'px Archivo, sans-serif'
    c.textAlign = 'center'
    c.fillText(s, x * w, y * h, w * 0.94)
  }
  c.save()
  dot(0.79, 0.32, unit * 0.065, '#ffefd8')
  for (let i = 0; i < 74; i++) {
    const x = (i * 0.618) % 1,
      y = 0.04 + ((i * 13) % 53) / 100
    dot(x, y, 1.4 + 0.65 * Math.sin(i + motion * 2), '#fff9')
  }
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = ['#643860', '#3d2959', '#18183e'][layer]
    c.beginPath()
    c.moveTo(0, 0.69 * h)
    for (let i = 0; i <= 80; i++) {
      const u = i / 80
      c.lineTo(
        w * u,
        h * (0.52 + 0.06 * layer + 0.04 * Math.sin(i * 0.24 + layer * 7) + 0.013 * Math.cos(i * 0.52)),
      )
    }
    c.lineTo(w, 0.69 * h)
    c.fill()
  }
  for (let i = 0; i < 65; i++) {
    const x = (i * 0.717 + 0.006 * Math.sin(motion + i)) % 1,
      y = 0.695 + i * 0.0047
    c.fillStyle = Math.abs(x - 0.79) < 0.075 ? '#ffd49699' : '#f6c2ff44'
    c.fillRect(x * w, y * h, w * 0.05, 2)
  }
  for (const [i, o] of g.lit.entries()) {
    const a = Math.min(1, (t - o.start) / 1.35)
    const x = o.x + ((i + 0.5) / 10 - o.x) * a,
      y = o.y + (0.182 - o.y) * a
    dot(x, y, unit * 0.023, '#ffbb5940')
    dot(x, y, unit * 0.012, gold)
    if (a < 0.65) text('+' + o.gain, o.x, o.y - 0.08 - a * 0.06, 24, gold)
  }
  const n = g.current,
    age = t - n * 3
  if (n * 3 + 3 <= g.end) {
    const p = light(g.seed, n, Math.max(0, age))
    const radius = g.gentle ? 0.127 : 0.102
    const aura = c.createRadialGradient(w * p.x, h * p.y, 0, w * p.x, h * p.y, unit * 0.23)
    aura.addColorStop(0, '#ffcd8277')
    aura.addColorStop(1, '#ffcd8200')
    dot(p.x, p.y, unit * 0.23, aura)
    function arc(f, color, width) {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      c.ellipse(p.x * w, p.y * h, radius * w, radius * h, 0, -Math.PI / 2, Math.PI * 2 * f - Math.PI / 2)
      c.stroke()
    }
    if (!g.complete) {
      arc(1, '#100e38aa', 10)
      arc(1, '#ffe68388', 3)
    }
    if (!g.complete && age >= 0) {
      arc(Math.min(1, g.charge), gold, 8)
      const size = unit * 0.042
      c.fillStyle = gold
      c.beginPath()
      c.roundRect(p.x * w - size * 0.76, p.y * h - size, size * 1.52, size * 2, size * 0.6)
      c.fill()
      c.fillStyle = '#b05b28'
      c.fillRect(p.x * w - size * 0.52, p.y * h - size, size * 1.04, size * 0.2)
      dot(p.x, p.y, size * 0.47, '#fffde7')
      text(g.inside ? 'HOLD' : 'FOLLOW', p.x, p.y - radius - 0.028, Math.min(27, w * 0.05))
    } else if (age < 0) text('Next', p.x, p.y, 20)
    if (g.complete && n * 3 + 6 <= g.end) {
      const next = light(g.seed, n + 1, 0)
      dot(next.x, next.y, 11, '#fff9')
      text('Move here', next.x, next.y + 0.06, 19)
    }
  }
  for (const p of Object.values(hands)) {
    dot(p.x, p.y, 15, '#141234')
    dot(p.x, p.y, 10, '#67fff2')
  }
  text(g.hits + ' LIT   /   ' + g.chain + ' STREAK', 0.5, 0.92, Math.min(32, w * 0.055))
  c.restore()
}
