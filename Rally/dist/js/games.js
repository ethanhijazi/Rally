import {lantern,launch,drift,lake} from './lantern.js'
import {titles,init,advance,paint,chart} from './arcade.js'
// The two games: rules, targets and scoring. Screens and menus live in app.js.
import * as art from './art.js'
import { tracker, toScreen } from './tracking.js'

export const LENGTH = 30
export const GAMES = {
  ...titles,glow:lantern,
  juice: { name: 'Juice Jump', scene: 'orchard', noun: 'sliced', how: 'Swipe your hands through the fruit' },
  box: { name: 'Box Hero', scene: 'stadium', noun: 'saved', how: 'Cover the ball as the ring closes' },
}

const canvas = document.getElementById('arena'), c = canvas.getContext('2d')
export const game = { id: null, elapsed: 0, points: 0, hits: 0, shots: 0 }
let targets = [], bits = [], pops = [], next = 0, prev = {}, trails = {}

export function newGame(id,plan={}) {
  Object.assign(game, { id, elapsed: 0, points: 0, hits: 0, shots: 0, chain:0, longest:0, returned:null })
  if(titles[id])init(game)
  Object.assign(game,{fixed:false,draw:Math.random,missed:null,start:0,end:LENGTH,queue:[]},plan)
  targets = []; bits = []; pops = []; next = 0
  game.elapsed=game.start
  if(id==='glow')launch(game)
  else if(game.start>0){
    if(titles[id]){
      while(game.next<game.start+.65)chart(game)
    }else{
      while(next<game.start){
        for(let n=0;n<4;n++)game.draw()
        next+=(id==='box'?1.52:.8)-next*.006
      }
    }
  }
  forgetHands()
}
// After a pause a hand may reappear anywhere. That jump must not count as a swipe.
export function forgetHands() { game.paths={}; prev = {}; trails = {} }

function chest(p) {
  if (![11, 12, 23, 24].every(i => p[i])) return null
  return toScreen({ x: (p[11].x + p[12].x) / 2, y: (p[11].y + p[12].y + p[23].y + p[24].y) / 4 })
}
// Distance from a point to the segment a-b
function distance(x, y, a, b) {
  const u = b[0] - a[0], v = b[1] - a[1]
  const s = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)))
  return Math.hypot(x - a[0] - s * u, y - a[1] - s * v)
}

// Advances by dt seconds (0 = frozen) and draws. hands: { id: {x, y, angle} } in 0..1 screen units.
export function gameFrame(dt, hands) {
  const [w, h] = art.fit(canvas), box = game.id === 'box'
  if(game.id==='glow'){
    if(dt)drift(game,dt,hands)
    return lake(c,w,h,game,hands)
  }
  if(titles[game.id]){if(dt)advance(game,dt,hands,tracker.body);else game.paths={};return paint(c,w,h,game,tracker.body)}
  const r = Math.max(30, Math.min(84, Math.min(w, h) * .085))
  const at = {}
  for (const [id, p] of Object.entries(hands)) at[id] = [p.x * w, p.y * h]
  if (box && tracker.ready) {
    const p = chest(tracker.pose)
    if (p) at.chest = [p.x * w, p.y * h]
  }
  game.elapsed = Math.min(game.end, game.elapsed + dt)
  const now = game.elapsed
  if (dt && now >= next && next < game.end-(box?1.3:2.3)) {
    targets.push({
      x: .21 + game.draw() * .58, y: .27 + game.draw() * .46, start: next,
      dir: game.draw() < .5 ? -1 : 1, kind: art.KINDS[game.draw() * art.KINDS.length | 0],
    })
    game.shots++
    next += (box ? 1.52 : .8) - next * .006
  }

  art.scene(c, GAMES[game.id].scene, w, h)
  if (box) art.goal(c, w, h)
  if (tracker.ready) art.figure(c, tracker.pose, p => { const q = toScreen(p); return [q.x * w, q.y * h] }, w, h)

  targets = targets.filter(o => {
    const f = (now - o.start) / (box ? 1.24 : 2.25)
    const x = (o.x + (box ? 0 : o.dir * (f - .5) * .26)) * w, y = (box ? o.y : 1.14 - 3.65 * f * (1 - f)) * h
    if (box) {
      // Kicked from the penalty spot, landing where the ring is
      const g = Math.min(1, f), q = g * g * .6 + g * .4
      const bx = w * .5 + (x - w * .5) * q, by = h * .65 + (y - h * .65) * q - Math.sin(g * Math.PI) * h * .06
      c.lineWidth = Math.max(5, r * .11); c.strokeStyle = f >= .93 ? art.YELLOW : art.WHITE
      c.beginPath(); c.arc(x, y, r * (1.12 + 1.7 * Math.max(0, 1 - f)), 0, 7); c.stroke()
      art.ball(c, bx, by, r * (.16 + .84 * q), f * 5 * o.dir)
    } else art.fruit(c, o.kind, x, y, r, f * 2 * o.dir)

    if (dt) for (const [id, b] of Object.entries(at)) {
      const a = prev[id] || b
      const hit = box ? f >= .93 && Math.hypot(x - b[0], y - b[1]) < r * (id === 'chest' ? 2.1 : 1.65)
        : Math.hypot(b[0] - a[0], b[1] - a[1]) / dt > 150 && distance(x, y, a, b) < r * 1.2
      if (!hit) continue
      game.chain++
      const gain=10+Math.min(10,Math.floor(game.chain/3)*2)
      game.points+=gain; game.hits++
      pops.push({ x, y, t: now, text: (game.chain%3===0?(box?'Wall! ':'Juicy! '):'')+'+'+gain })
      const cut = box ? Math.random() * 6 : Math.atan2(b[1] - a[1], b[0] - a[0])
      if (box) bits.push({ type: 'ball', x, y, t: now, vx: (x - b[0]) * 5 + (Math.random() - .5) * w * .5, vy: -h * .5 })
      else for (const side of [1, -1]) bits.push({ type: 'half', kind: o.kind, side, cut, x, y, t: now, vx: -Math.sin(cut) * side * r * 3.2, vy: Math.cos(cut) * side * r * 3.2 - h * .16 })
      if (!box) for (let i = 0; i < 12; i++) bits.push({ type: 'drop', color: art.FRUIT[o.kind].juice, size: r * (.05 + Math.random() * .1), x, y, t: now, vx: (Math.random() - .5) * r * 12, vy: (Math.random() - .7) * r * 9 })
      return false
    }
    if (f < 1.04) return true
    game.missed=now
    game.chain=0
    if (box) pops.push({ x, y, t: now, text: 'Goal', miss: true })
    return false
  })

  bits = bits.filter(b => {
    const s = now - b.t, x = b.x + b.vx * s, y = b.y + b.vy * s + h * .9 * s * s
    if (b.type === 'half') art.half(c, b.kind, x, y, r, b.cut + b.side * s * 1.4, b.side)
    else if (b.type === 'ball') art.ball(c, x, y, r * Math.max(.3, 1 - s * .5), s * 8)
    else { c.fillStyle = b.color; c.beginPath(); c.arc(x, y, b.size, 0, 7); c.fill() }
    return y < h + r * 2 && s < 2
  })

  for (const [id, b] of Object.entries(at)) {
    if (id === 'chest') continue
    if (box) art.glove(c, ...b, r * .72, hands[id].angle ?? -Math.PI / 2, id === '16')
    else {
      if (!dt) trails = {}
      const path = trails[id] ||= []
      path.push([...b, now])
      while (path.length > 1 && now - path[0][2] > .14) path.shift()
      art.trail(c, path.map(p => [p[0], p[1]]), r * .34)
      c.fillStyle = art.INK; c.beginPath(); c.arc(...b, r * .34, 0, 7); c.fill()
      c.fillStyle = art.YELLOW; c.beginPath(); c.arc(...b, r * .25, 0, 7); c.fill()
    }
  }
  for (const id in trails) if (!at[id]) delete trails[id]

  c.textAlign = 'center'; c.lineJoin = 'round'
  pops = pops.filter(o => {
    const f = (now - o.t) / .7
    c.globalAlpha = Math.max(0, Math.min(1, 2.5 - f * 2.5))
    c.font = `600 ${r * .62}px Archivo, sans-serif`
    c.lineWidth = r * .14; c.strokeStyle = art.INK; c.fillStyle = o.miss ? '#ffb3a8' : art.WHITE
    c.strokeText(o.text, o.x, o.y - r * (.2 + f)); c.fillText(o.text, o.x, o.y - r * (.2 + f))
    c.globalAlpha = 1
    return f < 1
  })
  prev = at
}

// Card art for the lobby
export function poster(el, id) {
  const [w, h] = art.fit(el), k = el.getContext('2d')
  if (!w) return
  if(titles[id])return paint(k,w,h,{id,elapsed:0},{},true)
  art.scene(k, GAMES[id].scene, w, h, true)
  const r = Math.min(w * .17, h * .19)
  if (id === 'juice') {
    art.fruit(k, 'pear', w * .22, h * .48, r * .62, -.5)
    art.fruit(k, 'melon', w * .8, h * .5, r * .78, .5)
    const cut = -.5
    art.half(k, 'orange', w * .49 - r * .12, h * .33 - r * .18, r, cut, -1)
    art.half(k, 'orange', w * .49 + r * .12, h * .33 + r * .18, r, cut, 1)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, q = r * (1.25 + (i * 37 % 10) / 14)
      k.fillStyle = art.FRUIT.orange.juice; k.beginPath(); k.arc(w * .49 + Math.cos(a) * q, h * .33 + Math.sin(a) * q * .8, r * (.05 + (i % 3) * .03), 0, 7); k.fill()
    }
  } else {
    const x = w * .56, y = h * .36
    k.strokeStyle = art.YELLOW; k.lineWidth = r * .1; k.beginPath(); k.arc(x, y, r * 1.38, 0, 7); k.stroke()
    art.ball(k, x, y, r, .3)
    art.glove(k, x - r * 1.35, y + r * .85, r * .82, -1.05, false)
  }
}
