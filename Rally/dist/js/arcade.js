const mint = '#56fff0',
  pink = '#ff699e',
  gold = '#ffe662'
const clamp = (x) => Math.max(0, Math.min(1, x))
export const titles = {
  tennis: {
    name: 'Rally Tennis',
    noun: 'returns',
    how: 'Short strokes through the ball • aim away from your rival',
    colors: ['#032c48', '#058775'],
  },
  dash: {
    name: 'Street Dash',
    noun: 'gates',
    how: 'Shift to lit lanes • bend for bars • reach for stars',
    colors: ['#171a43', '#ec6347'],
  },
  rush: {
    name: 'Rhythm Rush',
    noun: 'beats',
    how: 'Slice as rings meet • bend or move low for DUCK',
    colors: ['#180c3b', '#6831c9'],
  },
}
export function init(g) {
  Object.assign(g, {
    ai: 0.5,
    aim: 0.5,
    seed: Math.floor(Math.random() * 3),
    chain: 0,
    next: 1.47,
    seq: 0,
    queue: [],
    sparks: [],
    paths: {},
    flash: '',
    until: 0,
  })
}
export function chart(g) {
  const n = g.seq++,
    lane = n % 2 ? 1 : -1
  if (g.id === 'tennis') {
    const shot = {
      kind: 'RETURN',
      at: g.next,
      lane,
      x: 0.22 + (0.56 * ((n * 7 + g.seed) % 9)) / 8,
      y: 0.63 + 0.09 * (n % 2),
      from: g.ai,
    }
    g.next += Math.max(1.75, 2.45 - n * 0.055)
    return shot
  }
  if (g.id === 'dash') {
    const kind = ['STEP', 'STEP', 'STAR', 'DUCK', 'STEP', 'STAR'][n % 6]
    const side = kind === 'DUCK' ? 0 : [-1, 0, 1][(n * 5 + Math.floor(n / 3) + g.seed) % 3]
    const gate = { at: g.next, lane: side, x: 0.5 + side * 0.26, y: 0.79, kind }
    g.next += 1.75 - 0.025 * n
    return gate
  }
  const duck = n % 8 === 6
  const o = {
    at: g.next,
    lane,
    x: duck ? 0.5 : 0.5 + lane * 0.21,
    y: duck ? 0.7 : 0.42 + 0.18 * (n % 3 === 0),
    kind: duck ? 'DUCK' : 'SLICE',
  }
  g.next += g.chain >= 6 && !duck && n % 8 !== 5 ? 0.5 : 1
  return o
}
function crosses(a, b, o) {
  if (!a) return false
  const x = b.x - a.x,
    y = b.y - a.y,
    d = x * x + y * y
  if (d < 0.000015) return false
  const t = clamp(((o.x - a.x) * x + (o.y - a.y) * y) / d)
  return Math.hypot(a.x + t * x - o.x, a.y + t * y - o.y) < 0.13
}
export function hits(o, now, hands, paths, body) {
  if (Math.abs(now - o.at) > 0.19) return false
  if (o.kind === 'STEP' || o.kind === 'STAR')
    return body.lane === o.lane && (o.kind === 'STEP' || body.reach)
  if (o.kind === 'DUCK') return body.duck
  if (o.kind === 'SLICE' && hands[15] && hands[16]) {
    const side = o.lane < 0 ? 15 : 16
    return crosses(paths[side]?.at(-1), hands[side], o)
  }
  return Object.entries(hands).some(([id, p]) => crosses(paths[id]?.at(-1), p, o))
}
export function advance(g, dt, hands, body) {
  const now = (g.elapsed = Math.min(30, g.elapsed + dt))
  if (g.id === 'tennis')
    g.ai += Math.sign(g.aim - g.ai) * Math.min(Math.abs(g.aim - g.ai), dt * (0.33 + now * 0.007))
  while (g.next < 29.8 && g.next - now < 1.55) {
    const cue = chart(g)
    g.queue.push(cue)
    // Pair later beats only when both hands are tracked.
    if (cue.kind === 'SLICE' && g.seq % 8 === 4 && hands[15] && hands[16]) {
      g.queue.push({ ...cue, x: 1 - cue.x, lane: -cue.lane })
    }
  }
  g.queue = g.queue.filter((o) => {
    const ok = hits(o, now, hands, g.paths, body)
    if (!ok && now - o.at <= 0.19) return true
    g.shots++
    g.until = now + 0.38
    if (ok) {
      g.hits++
      g.chain++
      const gain = (Math.abs(now - o.at) < 0.09 ? 15 : 10) * Math.min(4, 1 + Math.floor(g.chain / 5))
      let bonus = 0
      if (o.kind === 'RETURN') {
        const [id, p] = Object.entries(hands).find(([k, v]) => crosses(g.paths[k]?.at(-1), v, o))
        g.aim = p.x > g.paths[id].at(-1).x ? 0.82 : 0.18
        g.returned = { ...o, start: now }
        bonus = Math.abs(g.aim - g.ai) > 0.36 ? 20 : 0
      }
      g.points += gain + bonus
      g.flash = (bonus ? 'Winner +' : '+') + (gain + bonus)
      g.sparks.push({ ...o, start: now })
    } else {
      g.chain = 0
      g.flash = 'Miss'
    }
    return false
  })
  g.sparks = g.sparks.filter((s) => now - s.start < 0.44)
  for (const id in g.paths) if (!hands[id]) delete g.paths[id]
  for (const [id, p] of Object.entries(hands)) g.paths[id] = [...(g.paths[id] || []).slice(-8), { ...p }]
}
export function paint(c, w, h, g, body = {}, poster = false) {
  const t = g.elapsed,
    r = Math.min(w, h) * 0.084
  const [dark, sky] = titles[g.id].colors
  function line(x, y, u, v, color, width = 2) {
    c.beginPath()
    c.moveTo(x * w, y * h)
    c.lineTo(u * w, v * h)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function disc(x, y, radius, color, stroke = 0) {
    c.beginPath()
    c.arc(x * w, y * h, radius, 0, 7)
    if (stroke) {
      c.strokeStyle = color
      c.lineWidth = stroke
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function label(str, x, y, size = 19, color = 'white') {
    c.font = '800 ' + size + 'px Archivo, sans-serif'
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(str, x * w, y * h)
  }
  c.save()
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, dark)
  grad.addColorStop(0.35, sky)
  grad.addColorStop(1, dark)
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  disc(0.5, 0.32, r * 1.25, '#ffffff26')
  for (let i = -5; i <= 5; i++) line(0.5, 0.32, 0.5 + i * 0.22, 1, '#ffffff42')
  for (let i = 0; i < 12; i++) {
    const z = (((i + t * 3) % 12) / 12) ** 2
    line(0, 0.32 + 0.68 * z, 1, 0.32 + 0.68 * z, '#ffffff36', 1 + z * 2)
  }
  if (g.id === 'dash') {
    for (let i = 0; i < 24; i++) {
      const x = i / 23,
        y = 0.13 + 0.17 * Math.abs(Math.sin(i * 31))
      c.fillStyle = '#191438'
      c.fillRect(x * w, y * h, w / 22, h * (0.33 - y))
      line(x, y + 0.02, x + 0.02, y + 0.02, gold)
    }
    for (let i of [-1, 1]) line(0.5, 0.32, 0.5 + i * 0.19, 1, 'white', 3)
    const px = 0.5 + (body.lane || 0) * 0.26,
      py = poster ? 0.39 : body.duck ? 0.81 : 0.72
    disc(px, py, r * 0.42, mint)
    line(px, py, px, py + 0.065, mint, 11)
    for (let j of [-1, 1]) {
      line(px, py + 0.04, px + j * 0.06, py + (body.reach ? -0.06 : 0.08), mint, 7)
      line(px, py + 0.065, px + j * 0.04, py + 0.112 + j * 0.014 * Math.sin(t * 15), mint, 7)
    }
    if (poster) {
      label('★', 0.7, 0.29, 40, gold)
      c.restore()
      return
    }
    const next = g.queue[0]
    if (next)
      label(
        next.kind +
          (next.kind === 'DUCK' ? '' : next.lane === 0 ? ' CENTER' : next.lane < 0 ? ' LEFT' : ' RIGHT'),
        0.5,
        0.22,
        22,
      )
  }
  if (g.id === 'tennis') {
    for (const side of [-1, 1]) line(0.5 + side * 0.31, 0.25, 0.5 + side * 0.49, 0.95, 'white', 3)
    line(0.1, 0.48, 0.9, 0.48, '#09203d', 19)
    line(0.1, 0.46, 0.9, 0.46, 'white', 4)
    disc(g.ai || 0.5, 0.205, r * 0.45, gold)
    line(g.ai || 0.5, 0.25, (g.ai || 0.5) + 0.08, 0.28, gold, 8)
    const back = g.returned
    if (back && t - back.start < 0.6) {
      const f = (t - back.start) / 0.6
      disc(
        back.x * (1 - f) + g.aim * f,
        back.y * (1 - f) + 0.25 * f - 0.21 * Math.sin(Math.PI * f),
        r * (0.55 - 0.35 * f),
        gold,
      )
    }
    if (poster) {
      disc(0.39, 0.37, r * 1.3, gold)
      disc(0.65, 0.34, r * 1.5, mint, 7)
      line(0.65, 0.46, 0.73, 0.63, mint, 8)
      c.restore()
      return
    }
    label(g.paths.tag ? 'Marker' : 'Short swing', 0.5, 0.4, 16)
  }
  if (poster) {
    for (let j of [-1, 1]) {
      disc(0.5 + j * 0.14, 0.35, r * 1.45, j < 0 ? mint : pink, 6)
      line(0.5 + j * 0.23, 0.22, 0.5 + j * 0.05, 0.48, 'white', 5)
    }
    c.restore()
    return
  }
  const beat = ((t + 0.03) * 2) % 1
  line(0.07, 0.87, 0.93, 0.87, '#ffffff60', 3)
  disc(0.5, 0.87, 5 + 8 * (1 - beat), gold)
  for (const o of [...g.queue].reverse()) {
    const left = o.at - t,
      z = clamp(1 - left / 1.55) ** 2,
      color = o.lane < 0 ? mint : pink
    const x = 0.5 + (o.x - 0.5) * z,
      y = 0.32 + (o.y - 0.32) * z
    if (o.kind === 'RETURN') {
      disc(o.x, o.y, r, '#ffffffaa', 3)
      disc(
        o.from * (1 - z) + o.x * z,
        0.27 * (1 - z) + o.y * z - 0.12 * Math.sin(z * 6.28),
        r * (0.27 + 0.31 * z),
        gold,
      )
    } else if (o.kind === 'STEP' || o.kind === 'STAR') {
      disc(x, y, r * (0.2 + z), gold, 5)
      label(o.kind === 'STAR' ? '★' : '◎', x, y + 0.02, 16 + 24 * z, gold)
    } else if (o.kind === 'DUCK') {
      line(0.05, 0.3 + 0.25 * z, 0.95, 0.3 + 0.25 * z, gold, 8 + 25 * z)
      label('DUCK', 0.5, 0.29 + 0.25 * z, 23, dark)
    } else {
      disc(o.x, o.y, r, '#ffffff88', 3)
      disc(x, y, r * (0.12 + 0.88 * z), color, 6)
      line(x - 0.035 * z, y + 0.045 * z, x + 0.035 * z, y - 0.045 * z, color, 6)
    }
  }
  if (g.id !== 'dash')
    for (const [id, path] of Object.entries(g.paths)) {
      const color = id === '16' ? pink : mint
      path.forEach((p, i) => {
        if (i) line(path[i - 1].x, path[i - 1].y, p.x, p.y, color, i * 1.6)
      })
      const p = path.at(-1)
      if (g.id === 'tennis') {
        disc(p.x, p.y, r * 0.9, color, 5)
        const a = p.angle ?? -1.2
        line(p.x, p.y, p.x - (Math.cos(a) * r * 1.6) / w, p.y - (Math.sin(a) * r * 1.6) / h, color, 7)
      }
      disc(p.x, p.y, 13, color)
      disc(p.x, p.y, 6, dark)
    }
  for (const s of g.sparks) {
    const age = (t - s.start) / 0.44
    for (let j = 0; j < 16; j++)
      disc(
        s.x + 0.14 * age * Math.sin(j * 4),
        s.y + 0.17 * age * Math.cos(j * 4),
        6 * (1 - age),
        j % 2 ? gold : mint,
      )
  }
  label(g.chain + ' streak  ·  ' + (t < g.until ? g.flash : body.duck ? 'LOW' : 'READY'), 0.5, 0.95, 18)
  c.restore()
}
