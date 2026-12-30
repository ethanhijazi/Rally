import assert from 'node:assert/strict'
import { Body } from './Rally/dist/js/body.js'
import { JointFilter } from './Rally/dist/js/filter.js'
const b = new Body(),
  p = []
for (let i of [11, 12, 23, 24, 15]) p[i] = { x: 0.5, y: i < 13 ? 0.3 : 0.6 }
for (let i = 0; i < 15; i++) b.sample(p)
for (let i of [23, 24]) p[i] = { x: 0.61, y: 0.68 }
p[15].y = 0.1
assert.deepEqual(
  b.sample(p).events.map((e) => e.type),
  ['lane', 'duck', 'reach'],
)
assert.equal(b.sample(p).events.length, 0)
assert(!b.sample([]).valid)
const f = new JointFilter()
let start = performance.now(),
  raw = 0,
  out = 0
for (let i = 0; i < 10000; i++) {
  let x = 0.5 + (i % 2 ? 0.002 : -0.002)
  f.add({ x, y: 0.6 }, i / 60, 1)
  raw += Math.abs(x - 0.5)
  out += Math.abs(f.at(i / 60, 1 / 60).x - 0.5)
  b.sample(p)
}
assert(out < raw * 0.25)
assert.equal(f.at(168, 0.02), null)
console.log(
  '10k joint + gesture updates ms',
  Math.round(performance.now() - start),
  'jitter ratio',
  out / raw,
)
import { init, chart, hits, advance } from './Rally/dist/js/arcade.js'
const game = (id) => {
  const g = { id, elapsed: 0, points: 0, hits: 0, shots: 0 }
  init(g)
  return g
}
let g = game('rush')
advance(g, 0.1, { mouse: { x: 0.1, y: 0.6 } }, {})
assert(!hits(g.queue[0], 1, { mouse: { x: 0.45, y: 0.6 } }, g.paths, {}))
advance(g, 1.37, { mouse: { x: 0.45, y: 0.6 } }, {})
assert.equal(g.points, 15)
advance(g, 0.01, { mouse: { x: 0.1, y: 0.6 } }, {})
assert.equal(g.hits, 1)
assert(hits({ kind: 'DUCK', at: 2 }, 2, {}, {}, { duck: true }))
assert(Math.abs(g.queue[0].at - 2.47) < 1e-6)
g = game('dash')
const gates = Array.from({ length: 15 }, () => chart(g))
assert(gates[14].at - gates[13].at < gates[1].at - gates[0].at)
for (const o of gates) {
  assert(hits(o, o.at, {}, {}, { lane: o.lane, duck: true, reach: true }))
  assert(!hits(o, o.at, {}, {}, { lane: 9, duck: false, reach: false }))
}
import { locate } from './Rally/dist/js/paddle.js'
const pixels = new Uint8Array(100 * 100 * 4)
function dot(x, y, i) {
  for (let j = -5; j <= 5; j++)
    for (let k = -5; k <= 5; k++) pixels[((y + j) * 100 + x + k) * 4 + i] = 255
}
dot(30, 20, 0)
dot(20, 38, 1)
assert(!locate(pixels, 100, 100))
dot(40, 38, 2)
const marker = locate(pixels, 100, 100)
assert.equal(marker.x, 0.7)
assert.equal(marker.angle, -Math.PI / 2)
g = game('tennis')
g.seed = 0
advance(g, 0.1, { mouse: { x: 0.12, y: 0.63 } }, {})
advance(g, 1.37, { mouse: { x: 0.35, y: 0.63 } }, {})
assert.equal(g.hits, 1)
assert(Math.abs(g.aim - 0.82) < 1e-9)
import { result } from './Rally/dist/js/records.js'
const record = result({}, g, 'day1')
assert.equal(result(record, g, 'day1').today, 2)
assert.equal(result(record, { ...g, points: 0 }, 'day2').best.tennis, g.points)
assert.equal(result(record, g, 'day2').today, 1)
for (const id of ['rush', 'dash', 'tennis']) {
  const round = game(id)
  for (let i = 0; i < 1900; i++) advance(round, 1 / 60, {}, {})
  assert.equal(round.elapsed, 30)
  assert(round.shots >= 12)
  assert.equal(round.hits, 0)
}
const pair = { 15: { x: 0.4, y: 0.5 }, 16: { x: 0.8, y: 0.5 } }
const paths = { 15: [{ x: 0.1, y: 0.5 }], 16: [{ x: 0.6, y: 0.5 }] }
for (const lane of [-1, 1])
  assert(hits({ kind: 'SLICE', at: 1, x: 0.5 + lane * 0.21, y: 0.5, lane }, 1, pair, paths, {}))

// Compare identical player traces across refresh rates. Contacts close to the
// center of the window should score regardless of the rendering cadence.
function simulate(id, hz, delay, gentle = false) {
  const g = game(id)
  g.seed = 1
  g.gentle = gentle
  const fired = new Set()
  let hand = { x: 0.5, y: 0.5 }
  while (g.elapsed < 30) {
    const cue = g.queue[0],
      body = { lane: 9 }
    if (cue) {
      const delta = g.elapsed + 1 / hz - cue.at - delay
      if (delta < 0) hand = { x: cue.x - 0.16, y: cue.y }
      else if (!fired.has(cue)) {
        hand = { x: cue.x + 0.16, y: cue.y }
        Object.assign(body, { lane: cue.lane, duck: true, reach: true })
        fired.add(cue)
      }
    }
    advance(g, 1 / hz, { mouse: hand }, body)
  }
  return g
}
const tickStart = performance.now()
for (const id of ['rush', 'dash', 'tennis']) {
  const samples = [30, 60, 120].map((hz) => simulate(id, hz, 0))
  for (const sample of samples) assert.equal(sample.hits, sample.shots)
  assert.equal(new Set(samples.map((g) => g.points)).size, 1)
  console.log(
    id,
    samples.map((s) => s.points),
    samples[1].shots,
  )
}
console.log('18,900 game ticks, ms', Math.round(performance.now() - tickStart))
assert(simulate('rush', 60, 0).shots > simulate('rush', 60, 0, true).shots)
assert(simulate('rush', 60, 0.19, true).hits > 20)
assert.equal(simulate('rush', 60, 0.28).hits, 0)
g = game('dash')
let old = 0
for (let n = 0; n < 20; n++) {
  let cue = chart(g)
  assert(Math.abs(cue.lane - old) <= 1)
  old = cue.lane
}
import { stage, route, accuracy } from './Rally/dist/js/cup.js'
assert.equal(accuracy({ shots: 0, hits: 0 }), 0)
let cup = { marks: [] }
for (const id of route) cup = stage(cup.marks, { id, hits: 8, shots: 10 })
assert.equal(cup.total, 400)
assert.equal(cup.rank, 'Silver')
assert.equal(cup.next, undefined)
assert.throws(() => stage([], { id: 'dash' }))
import { assist } from './Rally/dist/js/body.js'
const seated = { 15: { x: 0.25, y: 0.12 }, 16: { x: 0.79, y: 0.8 } }
assert(assist(seated, '16').duck)
assert.equal(assist(seated, '15').lane, -1)
delete seated[16]
assert(assist(seated, '16').reach)
assert(!assist({}, '15').valid)
import { createMatch, submit, standings, fixture } from './Rally/dist/js/night.js'
assert.throws(() => createMatch(['Sky', ' sky '], 'dash', 7))
for (const n of [2, 3, 4]) {
  const match = createMatch(['Sky', 'Sol', 'Mint', 'Nova'].slice(0, n), 'cup', 12)
  for (const id of route)
    for (let i = 0; i < n; i++) {
      assert.equal(match.index, i)
      submit(match, { id, elapsed: 30, hits: 8, shots: 10 })
    }
  assert(standings(match).every((p) => p.rank === 1 && p.score === 400))
  assert.equal(match.round, 5)
}
for (const id of route) {
  const a = Object.assign(game(id), fixture(41, id)),
    b = Object.assign(game(id), fixture(41, id))
  for (let i = 0; i < 25; i++) {
    a.chain = i
    assert.equal(a.draw(), b.draw())
    assert.deepEqual(chart(a), chart(b))
  }
}
import { daily, segment, award } from './Rally/dist/js/training.js'
assert.deepEqual(daily(new Date(2026, 5, 2, 23)), daily(new Date(2026, 5, 2, 1)))
assert.equal(new Set(Array.from({ length: 5 }, (_, i) => daily(new Date(2026, 5, i + 1)).id)).size, 5)
assert.equal(segment(29).start, 20)
assert.equal(segment(0.1).end, 10)
assert.equal(award({ id: 'tennis', winners: 3, hits: 3, shots: 12 }), 'Open court')
assert.equal(award({ id: 'box', hits: 0, shots: 0 }), '')
import { stamp, tooOld, scalePoint } from './Rally/dist/js/timing.js'
assert(tooOld(1000, stamp(700, 1000).time))
assert(!tooOld(1000, stamp(751, 1000).time))
assert.equal(stamp(undefined, 1000).source, 'callback')
assert.equal(stamp(1200, 1000).time, 1000)
assert(tooOld(1000, null))
assert.equal(stamp(5, 900000).source, 'callback')
const box = { l: 0, r: 1, t: 0, b: 1 }
assert.equal(scalePoint({ x: 0.7, y: 0.5 }, box, 1.5).y, 0.5)
assert(Math.abs(scalePoint({ x: 0.7, y: 0.5 }, box, 1.5).x - 0.8) < 0.001)
import { light, launch, drift } from './Rally/dist/js/lantern.js'
for (const hz of [30, 60, 120]) {
  for (const follow of [true, false]) {
    const g = {
      start: 0,
      elapsed: 0,
      end: 30,
      hits: 0,
      shots: 0,
      points: 0,
      chain: 0,
      seed: 4,
      fixed: true,
    }
    launch(g)
    for (let i = 0; i < 30 * hz; i++) {
      drift(g, 1 / hz, follow ? { pointer: light(g.seed, g.current, g.elapsed - g.current * 3) } : {})
    }
    assert.equal(g.shots, 10)
    assert.equal(g.hits, follow ? 10 : 0)
  }
}
assert.equal(createMatch(['A', 'B'], 'glow', 1).games[0], 'glow')

// Real sheet geometry in camera space, plus an unrelated patch of red.
import { stroke } from './Rally/dist/js/arcade.js'
function sheet(scale, theta, missing = -1, flip = 1) {
  const buf = new Uint8Array(320 * 200 * 4)
  for (let y = 10; y < 40; y++) for (let x = 5; x < 35; x++) buf[(y * 320 + x) * 4] = 210
  ;[
    [0, -40],
    [-33, 21],
    [33, 21],
  ].forEach(([u, v], i) => {
    if (i === missing) return
    const x = 190 + scale * flip * (u * Math.cos(theta) - v * Math.sin(theta)),
      y = 100 + scale * (v * Math.cos(theta) + u * Math.sin(theta))
    for (let a = 0; a < 320; a++)
      for (let b = 0; b < 200; b++)
        if (Math.hypot(a - x, b - y) <= 19 * scale) buf[(b * 320 + a) * 4 + i] = 210
  })
  return locate(buf, 320, 200)
}
for (const size of [0.15, 0.35, 0.9])
  for (const angle of [-2, -0.5, 0, 0.65, 2.7]) {
    for (const i of [0, 1, 2]) assert.equal(sheet(size, angle, i), null)
    assert.equal(sheet(size, angle, -1, -1), null)
    const p = sheet(size, angle)
    assert(Math.abs(p.x - (1 - 190 / 320)) < 0.006 && Math.abs(p.y - 0.5) < 0.01)
    assert(Math.cos(p.angle + Math.PI / 2 + angle) > 0.99)
  }
for (const hz of [30, 60, 90, 120])
  for (const speed of [-0.8, 0, 0.8]) {
    const trail = Array.from({ length: 9 }, (_, i) => ({
      x: 0.5 + (speed * (i - 9)) / hz,
      t: 1 + (i - 9) / hz,
    }))
    assert(Math.abs(stroke(trail, { x: 0.5 }, 1) - speed / 15) < 1e-6)
  }
import {snapshot} from './Rally/dist/js/serve.js'
assert.deepEqual(snapshot({name:'ignore',url:'ignore',camera:31,age:'—',setup:'ignore',pose:[1]}, {player:1,hits:2,shots:3,points:10}),{camera:31,hits:2,shots:3,points:10})

// The same swipe must count the same at every refresh rate, including gentle ones.
for (const id of ['rush', 'tennis'])
  for (const speed of [0, 0.25, 0.4, 1.5]) {
    const scores = [30, 60, 120, 240].map((hz) => {
      const g = Object.assign(game(id), { gentle: true, fixed: true, seed: 0 })
      for (let i = 1; i <= 30 * hz; i++) {
        const o = g.queue[0]
        const hand = o ? { x: o.x + (i / hz - o.at) * speed, y: o.y } : { x: 0.5, y: 0.5 }
        advance(g, 1 / hz, { mouse: speed ? hand : { x: 0.71, y: 0.42 } }, { duck: true, lane: 0 })
      }
      return g.hits
    })
    assert.equal(new Set(scores).size, 1, id + ' ' + speed + ' ' + scores)
    if (speed) assert(scores[0] >= 14, id + ' ' + speed)
  }
// Every countdown finds the player's center again.
const mover = new Body()
const stand = (x) => {
  const q = []
  for (const i of [11, 12, 23, 24]) q[i] = { x, y: i < 13 ? 0.3 : 0.6 }
  return q
}
for (let i = 0; i < 40; i++) mover.sample(stand(0.4), true, true)
assert.equal(mover.sample(stand(0.4)).lane, 0)
assert.equal(mover.sample(stand(0.6)).lane, 1)
for (let i = 0; i < 40; i++) mover.sample(stand(0.6), true, true)
assert.equal(mover.sample(stand(0.6)).lane, 0)
assert.equal(mover.sample(stand(0.4)).lane, -1)
// A camera that is always 300 ms behind still tracks, and a real loss still ends.
const slow = new JointFilter()
for (let i = 0; i < 30; i++) slow.add({ x: 0.5, y: 0.5 }, i / 30, 1, i / 30 + 0.3)
assert(slow.at(1.3, 0.016))
assert.equal(slow.at(1.6, 0.016), null)
console.log('refresh rate, centering and slow camera checks passed')
