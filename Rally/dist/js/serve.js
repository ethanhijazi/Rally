// A small calibration exercise in game coordinates. No speed or score requirement.
export function reachCheck(canvas, hands, state, dt) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    c = canvas.getContext('2d')
  const x = state.side ? 0.74 : 0.26,
    y = 0.5
  const radius = Math.min(w * 0.115, h * 0.18)
  const pts = Object.values(hands)
  const near = pts.some((p) => Math.hypot((p.x - x) * w, (p.y - y) * h) <= radius)
  state.held = near ? state.held + dt : 0
  c.save()
  c.fillStyle = '#081232e5'
  c.fillRect(0, 0, w, h)
  function disk(x, y, r, color) {
    c.beginPath()
    c.arc(x * w, y * h, r, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  disk(x, y, radius, '#dcff5433')
  c.strokeStyle = '#dcff54'
  c.lineWidth = 4
  c.stroke()
  c.beginPath()
  c.arc(x * w, y * h, radius * 0.88, -Math.PI / 2, Math.PI * (4 * state.held - 0.5))
  c.lineWidth = 9
  c.stroke()
  for (const p of pts) disk(p.x, p.y, radius * 0.19, '#66fff4')
  c.restore()
  if (state.held >= 0.5) {
    state.side++
    state.held = 0
  }
  return state.side >= 2
}

// Strict numeric allowlist. No spread from a game, camera or profile into the file.
export function snapshot(r, round) {
  const sample = {}
  for (const key of ['camera', 'tracking', 'age', 'cost', 'late', 'skipped', 'delay', 'visibility']) {
    if (Number.isFinite(r[key])) sample[key] = Math.round(r[key])
  }
  if (round)
    for (const key of ['points', 'shots', 'hits'])
      if (Number.isFinite(round[key])) sample[key] = round[key]
  return sample
}
export function download(sample) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' }),
  )
  a.href = url
  a.download = 'rally-check.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
