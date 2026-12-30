// Hands-free buttons. Hover a raised hand over anything marked data-hold until the ring closes, and it clicks.
import { fit, YELLOW, INK } from './art.js'

const canvas = document.getElementById('hands')
const c = canvas.getContext('2d')
let holds = {}, quietUntil = 0

const SLACK = 32 // px a hand may drift off a button before it lets go

// Call when the screen changes, so hands already in the air don't press the new buttons.
export function restHands(t = performance.now(), ms = 900) {
  Object.values(holds).forEach(h => paint(h.el, 0))
  holds = {}
  quietUntil = t + ms
}
function paint(el, p) {
  el.style.setProperty('--p', p)
  el.classList.toggle('holding', p > 0)
}
function under(x, y, current) {
  const hit = document.elementFromPoint(x, y)?.closest('[data-hold]')
  if (hit || !current?.isConnected) return hit
  const b = current.getBoundingClientRect()
  return b.width && x > b.left - SLACK && x < b.right + SLACK && y > b.top - SLACK && y < b.bottom + SLACK ? current : null
}

// Pop-up windows cover the whole page, so the hand markers have to be drawn inside the open one.
export function drawHandsIn(host) {
  if (canvas.parentNode !== host) host.append(canvas)
}

export function clearHands() {
  const [w, h] = fit(canvas)
  c.clearRect(0, 0, w, h)
}

// seconds: how long to hold. quiet: only draw a hand while it is on a button (used during a game).
export function updateHolds(hands, t, dt, { seconds = 1.1, quiet = false } = {}) {
  clearHands()
  const [w, h] = fit(canvas)
  let press = null
  const next = {}
  for (const [side, hand] of Object.entries(hands)) {
    if (!hand.raised) continue
    const x = Math.min(w - 1, hand.x * w), y = Math.min(h - 1, hand.y * h)
    const old = holds[side], el = t < quietUntil ? null : under(x, y, old?.el)
    let p = 0
    if (el) {
      p = old?.el === el ? old.p + dt / seconds : 0
      next[side] = { el, p }
      if (p >= 1) press = el
    }
    if (!quiet || p > 0) cursor(x, y, Math.min(1, p), !!el, Math.max(18, Math.min(w, h) * .032))
  }
  for (const h of Object.values(holds)) if (!Object.values(next).some(n => n.el === h.el)) paint(h.el, 0)
  holds = next
  const best = new Map()
  for (const h of Object.values(next)) best.set(h.el, Math.max(best.get(h.el) || 0, h.p))
  best.forEach((p, el) => paint(el, Math.min(1, p)))
  if (press) { restHands(t); activate(press) }
}

// A hand can't open a dropdown, so holding one moves to its next choice.
function activate(el) {
  if (el.tagName !== 'SELECT') return el.click()
  el.selectedIndex = (el.selectedIndex + 1) % el.length
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

function cursor(x, y, p, on, r) {
  c.lineWidth = r * .22
  c.fillStyle = INK
  c.beginPath(); c.arc(x, y, r * .82, 0, 7); c.fill()
  c.fillStyle = on ? YELLOW : '#fff'
  c.beginPath(); c.arc(x, y, r * .6, 0, 7); c.fill()
  if (!on) return
  // The ring closes in on the hand, same as the shots in Box Hero.
  const R = r * (2.7 - 1.75 * p)
  c.strokeStyle = INK; c.lineWidth = r * .42
  c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke()
  c.strokeStyle = YELLOW; c.lineWidth = r * .24
  c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke()
}
