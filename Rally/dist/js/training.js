import { route, accuracy } from './cup.js'
export function daily(date = new Date()) {
  const seed = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
  return { seed, id: route[seed % route.length], goal: 60 + (Math.floor(seed / 5) % 3) * 5 }
}
export function segment(miss) {
  const start = Math.max(0, Math.min(20, Math.floor(miss - 4)))
  return { start, end: start + 10 }
}
export const tips = {
  glow: 'Follow the large gold light with either hand or the pointer. Stay inside until the outline fills. Watch for a preview dot before the next light.',
  juice: 'Sweep sideways through fruit near the top of its arc. A still hand will not slice.',
  box: 'Cover the ball and hold until the ring closes. Use either hand or your chest.',
  rush: 'Slice when the arcs close. Left hand for L, right for R. Bend gently for a bar, or move the pointer low.',
  dash: 'Follow the gold lane. Lift a hand for a star, bend for a bar. With a pointer or one wrist, steer high or low.',
  tennis:
    'Sweep through the landing circle just as the ball arrives. A short sideways stroke aims for that corner.',
}
export function award(g) {
  if (!g.shots) return ''
  if (accuracy(g) === 100) return 'Perfect round'
  if (g.id === 'tennis' && g.winners >= 3) return 'Open court'
  if (g.id === 'rush' && g.perfect >= 10) return 'On beat'
  if (g.hits >= 5 && accuracy(g) >= 75) return 'Steady hands'
  return ''
}
export function training(games, start) {
  const $ = (id) => document.getElementById(id)
  const dialog = $('lesson'),
    select = $('drill-game')
  for (const id of [...route, 'glow']) select.add(new Option(games[id].name, id))
  select.onchange = () => {
    $('lesson-tip').textContent = tips[select.value]
  }
  $('practice').onclick = () => {
    select.onchange()
    dialog.showModal()
  }
  $('practice-start').onclick = () => {
    dialog.close()
    start({ id: select.value, seed: daily().seed, ...segment(Number($('part').value)), practice: true })
  }
  $('today').onclick = () => start(daily())
}
