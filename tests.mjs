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
assert.equal(g.aim, 0.82)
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
