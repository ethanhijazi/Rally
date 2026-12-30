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
    returned: null,
    bestChain: 0,
    winners: 0,
    perfect: 0,
    run: 0,
    aiWait: 0,
    targetLane: 0,
    duty: 0,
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
    lane = (n + (g.fixed?g.seed:0)) % 2 ? 1 : -1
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
    // Pass through center before asking for a reversal.
    const side = [1, 0, -1, 0, 1, 0, -1, 0, 1, 0, -1, 0][n % 12] * (g.seed % 2 === 0 ? -1 : 1)
    const gate = { at: g.next, lane: side, x: 0.5 + side * 0.26, y: 0.79, kind }
    g.next += Math.max(g.gentle ? 1.34 : 1.12, 1.75 - 0.032 * n)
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
  g.next +=
    (g.fixed ? n>=8 : g.chain >= (g.gentle ? 9 : 5)) && !duck && n % 8 !== 3 && (!g.gentle || n % 4 === 1) && n % 8 !== 5
      ? 0.5
      : 1
  return o
}
// Compare the same interval at 30, 60 and 120 Hz. Interpolate the start of a short stroke.
export function stroke(trail,p,now){
  const start=now-1/15
  if(now-trail.at(-1).t>0.1)return p.x-trail.at(-1).x
  let a=trail[0]
  for(const b of trail.slice(1).concat(p)){
    const end=b.t??now
    if(end>=start){
      const f=end>a.t?clamp((start-a.t)/(end-a.t)):0
      return p.x-(a.x+(b.x-a.x)*f)
    }
    a=b
  }
  return 0
}
// Speed over the last 50 ms, in screens per second. Distance per frame would make the same
// swipe count at 60 Hz and miss at 120 Hz.
function speed(trail, p, now) {
  const from = trail.findLast((q) => q.t <= now - 0.05) ?? trail[0]
  return Math.hypot(p.x - from.x, p.y - from.y) / clampFrame(now - (from.t ?? now - 1 / 60))
}
// The app never advances more than 0.1 s at once
const clampFrame = (s) => Math.max(0.001, Math.min(0.1, s))
function crosses(trail, b, o, now) {
  const a = trail?.at(-1)
  if (!a || speed(trail, b, now) < 0.2) return false
  const x = b.x - a.x,
    y = b.y - a.y,
    d = x * x + y * y
  const t = d ? clamp(((o.x - a.x) * x + (o.y - a.y) * y) / d) : 0
  return Math.hypot(a.x + t * x - o.x, a.y + t * y - o.y) < 0.13
}
export function windowFor(o) {
  return o.kind === 'STEP' || o.kind === 'STAR' || o.kind === 'DUCK' ? 0.23 : (o.window ?? 0.19)
}
export function hits(o, now, hands, paths, body) {
  if (Math.abs(now - o.at) > windowFor(o)) return false
  if (o.kind === 'STEP' || o.kind === 'STAR')
    return body.lane === o.lane && (o.kind === 'STEP' || body.reach)
  if (o.kind === 'DUCK') return body.duck
  if (o.kind === 'SLICE' && hands[15] && hands[16]) {
    const side = o.lane < 0 ? 15 : 16
    return crosses(paths[side], hands[side], o, now)
  }
  return Object.entries(hands).some(([id, p]) => crosses(paths[id], p, o, now))
}
export function advance(g, dt, hands, body) {
  const now = (g.elapsed = Math.min(g.end??30, g.elapsed + dt))
  if (g.id === 'tennis') {
    const speed = 0.55 + now * 0.008
    if (now >= g.aiWait) g.ai += Math.sign(g.aim - g.ai) * Math.min(Math.abs(g.aim - g.ai), dt * speed)
    if (g.returned && now - g.returned.start > 0.8) g.aim = 0.5
  }
  if (g.id === 'dash') g.run += dt * (8 + 0.22 * now)
  while (g.next < (g.end??30)-.24 && g.next - now < 1.55) {
    const cue = chart(g)
    cue.window = g.gentle || (g.fixed?g.seq<4:g.chain < 3) ? 0.225 : 0.175
    if (g.id === 'tennis') cue.from = g.ai
    g.queue.push(cue)
    // Pair later beats only when both hands are tracked.
    if (!g.fixed && cue.kind === 'SLICE' && g.seq % 8 === 4 && g.chain >= 2 && hands[15] && hands[16]) {
      g.queue.push({ ...cue, x: 1 - cue.x, lane: -cue.lane })
    }
  }
  g.queue = g.queue.filter((o) => {
    const ok = hits(o, now, hands, g.paths, body)
    if (!ok && now - o.at <= windowFor(o)) return true
    g.shots++
    g.until = now + 0.46
    if (ok) {
      g.hits++
      g.chain++
      g.bestChain = Math.max(g.bestChain, g.chain)
      const perfect = ['STEP', 'STAR', 'DUCK'].includes(o.kind) || Math.abs(now - o.at) <= 0.095
      if (perfect) g.perfect++
      const gain = (perfect ? 15 : 10) * Math.min(4, 1 + Math.floor(g.chain / 5))
      let bonus = 0
      if (o.kind === 'RETURN') {
        const [id, p] = Object.entries(hands).find(([k, v]) => crosses(g.paths[k], v, o, now))
        // Aim from recent lateral travel, so a vertical block stays near center.
        const trail = g.paths[id],
          dx = stroke(trail,p,now)
        g.aim = 0.5 + Math.max(-0.32, Math.min(0.32, dx * 4))
        g.aiWait = now + 0.19
        g.returned = { ...o, start: now }
        const coverage = (0.55 + now * 0.008) * 0.41 + 0.052
        bonus = Math.abs(g.aim - g.ai) > coverage ? 20 : 0
        if (bonus) g.winners++
      }
      g.points += gain + bonus
      g.flash =
        (bonus
          ? 'WINNER'
          : o.kind === 'RETURN'
            ? 'RETURN'
            : o.kind === 'STAR'
              ? 'STAR'
              : o.kind === 'DUCK'
                ? 'CLEAR'
                : o.kind === 'STEP'
                  ? 'GATE'
                  : perfect
                    ? 'PERFECT'
                    : 'GOOD') +
        '  +' +
        (gain + bonus)
      g.sparks.push({ ...o, start: now })
    } else {
      g.missed=now
      g.chain = 0
      g.flash = o.kind === 'SLICE' ? 'LATE' : o.kind === 'RETURN' ? 'OUT' : 'MISSED'
    }
    return false
  })
  g.sparks = g.sparks.filter((s) => now - s.start < 0.44)
  for (const id in g.paths) if (!hands[id]) delete g.paths[id]
  for (const [id, p] of Object.entries(hands)) g.paths[id] = [...(g.paths[id] || []).slice(-8), { ...p,t:now }]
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
    c.fillText(str, x * w, y * h, w * 0.93)
  }
  c.save()
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, dark)
  grad.addColorStop(0.35, sky)
  grad.addColorStop(1, dark)
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  const pulse = 1 - (((t + 0.03) * 2) % 1),
    motion = g.calm ? 0 : t
  const big = Math.min(42, Math.max(22, w * 0.026))
  c.lineJoin = c.lineCap = 'round'
  if (g.id === 'rush') {
    const halo = c.createRadialGradient(w / 2, h * 0.32, 0, w / 2, h * 0.32, w * 0.52)
    halo.addColorStop(0, '#ffc0fc99')
    halo.addColorStop(1, '#492fff00')
    c.fillStyle = halo
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 7; j++) {
      const a = ((j + motion * 0.7) % 7) / 7
      c.globalAlpha = 0.1 + 0.32 * a
      c.strokeStyle = j % 2 ? mint : pink
      c.lineWidth = 2 + 5 * a
      c.beginPath()
      for (let k = 0; k < 8; k++) {
        const angle = (Math.PI * (k + 0.5)) / 4
        c.lineTo(w * (0.5 + Math.cos(angle) * a * a * 0.78), h * (0.32 + Math.sin(angle) * a * a * 0.8))
      }
      c.closePath()
      c.stroke()
    }
    c.globalAlpha = 1
  } else if (g.id === 'dash') {
    disc(0.5, 0.28, h * 0.156, '#ffcf69')
    for (let j = 0; j < 6; j++) line(0.36, 0.24 + j * 0.015, 0.64, 0.24 + j * 0.015, '#f47854', 2 + j)
  } else {
    c.fillStyle = '#122843'
    c.fillRect(0, 0, w, h * 0.26)
    for (let j = 0; j < 72; j++)
      disc((j + 0.5) / 72, 0.12 + ((j * 137) % 13) * 0.009, 2 + (j % 4), j % 3 ? '#417384' : '#9de5c5')
    for (let j = 0; j < 4; j++) line(0, 0.25 + j * 0.19, 1, 0.25 + j * 0.19, '#00164022', h * 0.095)
  }
  for (let i = -5; g.id !== 'tennis' && i <= 5; i++) line(0.5, 0.32, 0.5 + i * 0.22, 1, '#ffffff42')
  for (let i = 0; g.id !== 'tennis' && i < 12; i++) {
    const z = (((i + motion * (g.id === 'dash' ? 3 + t * 0.07 : 3)) % 12) / 12) ** 2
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
    if (!poster) {
      for (const side of [-1, 0, 1]) {
        const active = side === g.queue[0]?.lane && g.queue[0].kind !== 'DUCK'
        const here = side === body.lane
        c.fillStyle = active ? '#ffcb4547' : here ? '#70fff52e' : '#0c102655'
        c.beginPath()
        c.moveTo(0.5 * w, 0.32 * h)
        c.lineTo(w * (0.5 + 0.38 * side - 0.18), h)
        c.lineTo(w * (0.5 + 0.38 * side + 0.18), h)
        c.fill()
        line(
          0.5 + 0.26 * side - 0.09,
          0.85,
          0.5 + 0.26 * side + 0.09,
          0.85,
          active ? gold : here ? mint : '#ffffff56',
          here ? 10 : 5,
        )
      }
    }
    const px = 0.5 + (body.lane || 0) * 0.26,
      py = poster ? 0.36 : body.duck ? 0.753 : 0.67
    // A compact helmet and jacket over a moving stride.
    const unit = Math.min(w * 0.13, h * 0.18),
      cx = px * w,
      cy = py * h
    c.save()
    c.translate(cx, cy)
    c.scale(unit, unit)
    function limb(a, b, x, y, col, d) {
      c.strokeStyle = col
      c.lineWidth = d
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(x, y)
      c.stroke()
    }
    const stride = body.duck ? 0 : Math.sin(motion * 14) * 0.16
    for (const j of [-1, 1]) {
      const foot = body.duck ? 0.53 : 0.9 + j * stride
      limb(0.09 * j, 0.46, 0.2 * j, foot, '#0d183b', 0.16)
      limb(0.19 * j, foot, 0.29 * j, foot, mint, 0.09)
      limb(j * 0.17, 0.21, j * 0.37, body.reach ? -0.29 : 0.41 + j * stride, '#122148', 0.14)
      limb(
        j * 0.37,
        body.reach ? -0.29 : 0.41 + j * stride,
        j * 0.38,
        body.reach ? -0.31 : 0.43 + j * stride,
        gold,
        0.12,
      )
    }
    limb(0, 0.22, 0, 0.43, mint, 0.38)
    limb(-0.09, 0.32, 0.09, 0.32, '#0a304a', 0.065)
    limb(0, -0.03, 0, 0.02, '#102343', 0.47)
    limb(-0.14, -0.04, 0.14, -0.04, '#9ffff3', 0.105)
    c.restore()
    if (poster) {
      label('★', 0.7, 0.29, 40, gold)
      c.restore()
      return
    }
    const next = g.queue[0]
    if (next) {
      c.fillStyle = '#0a1229e8'
      c.beginPath()
      c.roundRect(w * 0.22, h * 0.137, w * 0.56, h * 0.11, 20)
      c.fill()
      label(
        (next.kind === 'STAR' ? 'REACH' : next.kind) +
          (next.kind === 'DUCK' ? '' : next.lane === 0 ? ' CENTER' : next.lane < 0 ? ' LEFT' : ' RIGHT'),
        0.5,
        0.205,
        Math.min(big, w * 0.06),
        gold,
      )
    }
    c.fillStyle = '#091637'
    c.fillRect(w * 0.5 - Math.min(w * 0.45, 152), h * 0.248, Math.min(w * 0.9, 304), h * 0.057)
    label(
      ['SUNSET', 'MIDTOWN', 'LAST BLOCK'][Math.min(2, Math.floor(t / 10))] +
        '  /  ' +
        Math.floor(g.run) +
        ' m',
      0.5,
      0.29,
      Math.min(20, w * 0.043),
    )
  }
  if (g.id === 'tennis') {
    for (const side of [-1, 1]) line(0.5 + side * 0.31, 0.25, 0.5 + side * 0.49, 0.95, 'white', 3)
    line(0.5, 0.25, 0.5, 0.95, '#ffffff99', 3)
    line(0.092, 0.62, 0.908, 0.62, 'white', 3)
    for (let j = 0; j <= 36; j++)
      line(0.1 + (j * 0.8) / 36, 0.46, 0.1 + (j * 0.8) / 36, 0.51, '#ffffff69', 1)
    line(0.1, 0.48, 0.9, 0.48, '#09203d', 19)
    line(0.1, 0.46, 0.9, 0.46, 'white', 4)
    const opponent = g.ai || 0.5
    line(opponent, 0.205, opponent, 0.27, pink, r * 0.57)
    disc(opponent, 0.177, r * 0.34, gold)
    disc(opponent + 0.08, 0.26, r * 0.39, mint, 4)
    if (g.returned && t - g.returned.start < 0.6) disc(g.aim, 0.25, r * 0.37, gold, 4)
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
    label(
      (g.paths.tag ? 'PADDLE' : 'SWING') + '   /   ' + g.winners + (g.winners === 1 ? ' WINNER' : ' WINNERS'),
      0.5,
      0.38,
      Math.min(24, w * 0.045),
    )
  }
  if (poster) {
    for (let j of [-1, 1]) {
      disc(0.5 + j * 0.14, 0.35, r * 1.45, j < 0 ? mint : pink, 6)
      line(0.5 + j * 0.23, 0.22, 0.5 + j * 0.05, 0.48, 'white', 5)
    }
    c.restore()
    return
  }
  if (g.id === 'rush') {
    const beat = 1 - pulse
    line(0.07, 0.87, 0.93, 0.87, '#ffffff60', 3)
    disc(0.5, 0.87, 5 + 8 * (1 - beat), gold)
    for (let side of [-1, 1]) {
      const color = side < 0 ? mint : pink
      disc(0.5 + side * 0.41 * (1 - pulse), 0.87, 8, color)
      label(side < 0 ? 'L' : 'R', 0.5 + side * 0.41, 0.83, 22, color)
    }
  }
  for (const o of [...g.queue].reverse()) {
    const left = o.at - t,
      z = clamp(1 - left / 1.55) ** 2,
      color = o.lane < 0 ? mint : pink
    const x = 0.5 + (o.x - 0.5) * z,
      y = 0.32 + (o.y - 0.32) * z
    if (o.kind === 'RETURN') {
      disc(o.x, o.y, r * (1 + Math.max(0, left) * 0.6), left < windowFor(o) ? gold : '#ffffffaa', 4)
      disc(o.from * (1 - z) + o.x * z, 0.27 * (1 - z) + o.y * z + 0.04, r * (0.12 + z * 0.2), '#0005')
      disc(
        o.from * (1 - z) + o.x * z,
        0.27 * (1 - z) + o.y * z - 0.12 * Math.sin(z * 6.28),
        r * (0.27 + 0.31 * z),
        gold,
      )
    } else if (o.kind === 'STEP' || o.kind === 'STAR') {
      if (o.kind === 'STEP') {
        for (const j of [-1, 1])
          line(x + 0.092 * z * j, y, x + 0.092 * z * j, y - 0.22 * z, gold, 8 * z + 1)
      }
      disc(x, y, r * (0.2 + z), gold, 5)
      label(o.kind === 'STAR' ? '★' : '◎', x, y + 0.02, 16 + 24 * z, gold)
    } else if (o.kind === 'DUCK') {
      line(0.05, 0.3 + 0.25 * z, 0.95, 0.3 + 0.25 * z, gold, 8 + 25 * z)
      label('DUCK', 0.5, 0.29 + 0.25 * z, 23, dark)
    } else {
      c.globalAlpha = left > 0.85 ? 0.55 : 1
      disc(o.x, o.y, r, '#190c36ab')
      disc(o.x, o.y, r, left < windowFor(o) ? 'white' : color, 4)
      label(o.lane < 0 ? 'L' : 'R', o.x, o.y + 0.012, big, color)
      c.beginPath()
      c.arc(o.x * w, o.y * h, r * 1.18, -Math.PI / 2, -Math.PI / 2 + 6.283 * clamp(1 - left / 1.55))
      c.lineWidth = 5
      c.strokeStyle = color
      c.stroke()
      c.globalAlpha = 1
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
  if (!g.calm)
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
  const flashing = t < g.until
  c.fillStyle = '#080d26e6'
  c.beginPath()
  c.roundRect(w * 0.5 - Math.min(w * 0.47, 245), h * 0.894, Math.min(w * 0.94, 490), h * 0.094, 22)
  c.fill()
  label(
    g.chain +
      ' STREAK   /   ' +
      (flashing ? g.flash : body.duck ? 'LOW' : '×' + Math.min(4, 1 + Math.floor(g.chain / 5))),
    0.5,
    0.953,
    Math.min(big * 0.81, w * 0.045, h * 0.047),
    flashing ? gold : 'white',
  )
  c.restore()
}
