import { snapshot, download } from './serve.js'
import { daily, segment, training, award } from './training.js'
import { fixture } from './night.js'
let challenge = null
import { party, confirmTwice } from './party.js'
import { route, stage, accuracy } from './cup.js'
let cup = null
import { unlock, impact } from './impact.js'
document.addEventListener('pointerdown', unlock)
document.addEventListener('keydown', unlock)
import { result } from './records.js'
import { feed, toScreen } from './tracking.js'
import { paddle } from './paddle.js'
import { body, assist } from './body.js'
// Screens and flow: lobby -> (camera setup) -> countdown -> game -> result.
import {
  tracker,
  startCamera,
  stopCamera,
  updatePose,
  readHands,
  readout,
  listCameras,
  currentCamera,
  chooseCamera,
} from './tracking.js'
import { beginCalibration, calibrationFrame, drawMirror, show } from './calibration.js'
import { updateHolds, clearHands, restHands, drawHandsIn } from './hold.js'
import { GAMES, game, newGame, forgetHands, gameFrame, poster } from './games.js'

const $ = (id) => document.getElementById(id)
const text = (el, s) => {
  if (el.textContent !== s) el.textContent = s
}

// lobby | calib | count | play | lost | paused | end
let screen = 'lobby',
  clock = 0,
  seen = 0,
  missing = 0
let mouse = { x: 0.5, y: 0.5 }
const keys = new Set()
let denied = false,
  stalled = 0
const music = new Audio()
music.volume = 0.48
// Load the whole track first. Simple servers, like Python's, can't jump to a point in a file.
fetch('./pulse.mp3')
  .then((r) => (r.ok ? r.blob() : Promise.reject()))
  .then((track) => (music.src = URL.createObjectURL(track)))
  .catch(() => (music.src = './pulse.mp3'))
$('mute').onclick = () => {
  music.muted = !music.muted
  $('mute').setAttribute('aria-pressed', String(!music.muted))
  $('mute').textContent = music.muted ? 'Sound off' : 'Sound on'
}

training(GAMES, (course) => {
  challenge = course
  play(course.id)
})
$('retry-part').onclick = () => {
  challenge = { ...challenge, ...segment(game.missed), practice: true }
  play(challenge.id)
}
const night = party(GAMES, play, () => go('lobby'))
function go(to) {
  screen = to
  $('retry-part').hidden = !(to === 'end' && challenge && !challenge.practice && game.missed !== null)
  if (to === 'lobby') {
    challenge = null
    cup = null
    night.clear()
  }
  if (to !== 'end') $('marks').hidden = true
  $('manual').hidden = to !== 'lost'
  if (game.id) {
    for (const id of ['brand', 'round-name', 'result-name'])
      text(
        $(id),
        (night.active
          ? night.player + ' · '
          : cup
            ? 'Cup ' + Math.min(5, cup.marks.length + (to === 'end' ? 0 : 1)) + '/5 · '
            : '') + GAMES[game.id].name,
      )
  }
  if (to === 'paused' || to === 'end' || to === 'lost') forgetHands()
  if (to !== 'play') music.pause()
  else if (game.id === 'rush') {
    denied = false
    stalled = 0
    music.currentTime = game.elapsed
    music.play().catch(() => {
      denied = true
    })
  }
  document.body.dataset.screen = to
  $('lobby').hidden = to !== 'lobby'
  $('calib').hidden = to !== 'calib'
  $('stage').hidden = to === 'lobby' || to === 'calib'
  $('panel').hidden = to !== 'paused' && to !== 'end'
  $('banner').classList.toggle('words', to === 'lost')
  $('banner').hidden = to !== 'count' && to !== 'lost'
  $('pause').hidden = to !== 'play'
  restHands()
  if (to === 'lobby') {
    posters()
    if (game.id === 'glow') $('glow').focus({ preventScroll: true })
    else if (game.id)
      document.querySelector('[data-game="' + game.id + '"]')?.focus({ preventScroll: true })
  }
  if (to === 'lost') $('manual').focus({ preventScroll: true })
  if (to === 'end' || to === 'paused') $('primary').focus({ preventScroll: true })
}
for (const [id, entry] of Object.entries(GAMES))
  if (entry.colors) {
    const el = document.createElement('button')
    el.dataset.game = id
    el.dataset.hold = ''
    el.innerHTML = `<canvas></canvas><span class="name">${entry.name}</span><span class="how">${entry.how}</span>`
    document.querySelector('.court').prepend(el)
  }
document.querySelector('.court').prepend($('cup'))
$('options').onclick = () => {
  $('settings').hidden = !$('settings').hidden
  $('options').setAttribute('aria-expanded', String(!$('settings').hidden))
  posters()
}
$('calm').onchange = () => document.body.classList.toggle('calm', $('calm').checked)
$('glow').onclick = () => play('glow')
$('cup').onclick = () => {
  cup = { marks: [], total: 0, next: route[0] }
  play(cup.next)
}
function posters() {
  records()
  document
    .querySelectorAll('[data-game]')
    .forEach((b) => poster(b.querySelector('canvas'), b.dataset.game))
}
function status(message) {
  document.body.classList.toggle('camera', tracker.ready)
  text($('status'), message || (tracker.ready ? 'Raise a hand to choose' : 'Play with your whole body'))
}

/* ---------- Camera and setup ---------- */
$('camera').onclick = () => {
  if (!tracker.on) return connect()
  stopCamera()
  status()
}
async function connect() {
  setup()
  try {
    if (await startCamera(show, cameraGone)) {
      $('calib-skip').disabled = false
      status()
      fillCameras()
    }
  } catch (e) {
    go('lobby')
    status(e.message)
  }
}
function setup() {
  body.reset()
  go('calib')
  $('calib-skip').disabled = !tracker.ready
  $('calib').classList.remove('good')
  text($('calib-hint'), '')
  text($('calib-note'), '')
  text($('quality'), '')
  $('calib-cancel').focus({ preventScroll: true })
  beginCalibration(() => {
    go('lobby')
    status()
  })
}
$('recalibrate').onclick = setup
async function fillCameras() {
  const cameras = await listCameras(),
    now = currentCamera()
  if (!tracker.ready) return
  $('camera-list').replaceChildren(...cameras.map((c) => new Option(c.name, c.id, false, c.id === now)))
}
$('camera-list').onchange = (e) => {
  chooseCamera(e.target.value, e.target.selectedOptions[0].text)
  stopCamera(true)
  connect()
}
// An iPhone shows up a moment after it is mounted
navigator.mediaDevices?.addEventListener?.('devicechange', () => {
  if (tracker.ready) fillCameras()
})
$('calib-skip').onclick = () => {
  go('lobby')
  status()
}
$('calib-cancel').onclick = () => {
  stopCamera()
  go('lobby')
  status()
}
function cameraGone(message) {
  stopCamera()
  status(message)
  if (screen === 'calib') go('lobby')
  else if (['play', 'count', 'lost'].includes(screen)) pause()
}

/* ---------- Game flow ---------- */
function play(id) {
  body.reset()
  game.side = null
  game.assisted = $('assist').checked
  keys.clear()
  const plan = challenge
    ? { ...fixture(challenge.seed, id), start: challenge.start ?? 0, end: challenge.end ?? 30 }
    : night.plan(id)
  game.gentle = $('effort').selectedIndex === 0
  newGame(id, plan)
  game.calm = matchMedia('(prefers-reduced-motion: reduce)').matches || $('calm').checked
  if (id === 'rush') {
    music.play().catch(() => {})
    music.pause()
  }
  mouse = { x: 0.5, y: 0.5 }
  countdown()
}
$('manual').onclick = () => {
  stopCamera()
  status()
  countdown()
}
function countdown() {
  missing = seen = 0
  clock = 3
  forgetHands()
  go('count')
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['play', 'count', 'lost'].includes(screen)) pause()
})
function pause() {
  text($('panel-title'), 'Paused')
  text($('panel-note'), GAMES[game.id].how)
  text($('primary'), 'Resume')
  go('paused')
}
function records(round) {
  const key = 'rally-v1-' + $('profile').value,
    date = new Date().toDateString()
  let data = {}
  try {
    data = JSON.parse(localStorage.getItem(key)) || {}
  } catch {}
  let saved = true
  const oldBest = data.best?.[round?.id] || 0
  const lastCup = data.cup || 0
  const day = daily(),
    badge = round ? award(round) : ''
  const earned = badge && !data.medals?.includes(badge)
  if (round) {
    data = result(data, round, date)
    if (earned) data.medals = [...(data.medals || []), badge]
    if (challenge) {
      const previous = data.daily?.seed === challenge.seed ? data.daily.score : 0
      data.daily = { seed: challenge.seed, score: Math.max(previous, accuracy(round)) }
    }
    data.cup = cup && !cup.next ? Math.max(lastCup, cup.total) : lastCup
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch {
      saved = false
    }
  }
  const hits = date === data.date ? data.today : 0
  const dayScore = data.daily?.seed === day.seed ? data.daily.score : null
  text(
    $('today'),
    'Today · ' +
      GAMES[day.id].name +
      ' · Aim ' +
      day.goal +
      '%' +
      (dayScore == null ? '' : ' · Best ' + dayScore + '%' + (dayScore >= day.goal ? ' ✓' : '')),
  )
  text($('medals'), (data.medals || []).join(' · '))
  text(
    $('daily'),
    'Today  •  ' +
      hits +
      ' solo hits ' +
      '' +
      '   ·   ' +
      ((data.seconds || 0) / 60).toFixed(1) +
      ' total solo play minutes · Completed rounds, all controls · This browser only',
  )
  for (const b of document.querySelectorAll('[data-game]')) {
    let badge = b.querySelector('.best')
    if (!badge) {
      badge = document.createElement('span')
      badge.className = 'best'
      b.append(badge)
    }
    text(badge, 'Best ' + (data.best?.[b.dataset.game] || 0))
  }
  text($('glow-best'), data.best?.glow ? ' · ' + data.best.glow : '')
  text($('cup-best'), data.cup ? 'Best ' + data.cup + ' / 500' : '5 × 30 sec')
  return { saved, oldBest, lastCup, earned: earned ? badge : null }
}
$('profile').onchange = () => records()
let lastRound = null
$('export').onclick = () => download(snapshot(tracker.ready ? readout() : {}, lastRound))
function finish() {
  lastRound = snapshot({}, game)
  if (night.active) {
    go('end')
    $('panel').hidden = true
    night.finish(game)
    return
  }
  if (challenge?.practice) {
    text($('panel-title'), accuracy(game) + '%')
    text(
      $('panel-note'),
      'Practice · ' +
        game.hits +
        ' of ' +
        game.shots +
        ' · ' +
        challenge.start +
        '–' +
        challenge.end +
        ' s',
    )
    text($('primary'), 'Repeat section')
    go('end')
    return
  }
  if (cup) cup = stage(cup.marks, game)
  const { saved, oldBest, lastCup, earned } = records(game)
  const final = cup && !cup.next
  const high = saved && (final ? cup.total > lastCup : game.points > oldBest)
  const headline = final ? cup.total + ' / 500' : game.points + ' pts'
  const summary = final
    ? cup.rank + ' · House Cup'
    : accuracy(game) + '% · ' + game.hits + ' of ' + game.shots + ' ' + GAMES[game.id].noun
  text($('panel-title'), headline)
  const prior = final ? lastCup : oldBest
  const delta = (final ? cup.total : game.points) - prior
  const compare = prior ? ' · ' + (delta >= 0 ? '+' : '') + delta + ' vs best' : ''
  const target = challenge
    ? accuracy(game) >= challenge.goal
      ? ' · Goal met!'
      : ' · Aim ' + challenge.goal + '%'
    : ''
  text(
    $('panel-note'),
    summary +
      target +
      (saved
        ? compare + (high ? ' · New best!' : '') + (earned ? ' · ' + earned : '')
        : ' · Storage unavailable'),
  )
  $('marks').hidden = !cup
  if (cup) {
    $('marks').replaceChildren(
      ...route.map((id, i) => {
        const mark = document.createElement('span')
        mark.textContent = GAMES[id].name + ' ' + (cup.marks[i] ?? '–')
        return mark
      }),
    )
  }
  text($('primary'), cup ? (final ? 'Play cup again' : 'Next · ' + GAMES[cup.next].name) : 'Play again')
  go('end')
}
document.querySelectorAll('[data-game]').forEach((b) => (b.onclick = () => play(b.dataset.game)))
$('primary').onclick = () => {
  if (screen !== 'end') return countdown()
  if (cup && !cup.next) return $('cup').click()
  play(cup?.next || game.id)
}
$('quit').onclick = () =>
  night.active ? confirmTwice($('quit'), 'Quit match?', () => go('lobby')) : go('lobby')
$('pause').onclick = pause

/* ---------- Mouse, touch and keyboard ---------- */
const arena = $('arena')
arena.onpointermove = arena.onpointerdown = (e) => {
  mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }
}
onkeydown = (e) => {
  if (document.querySelector('dialog[open]')) return
  if (e.key === 'Escape' && ['count', 'lost', 'play'].includes(screen)) pause()
  if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.repeat) $('mute').click()
  if (e.key === 't' && !e.metaKey && !e.ctrlKey) $('readout').hidden = !$('readout').hidden
  if (e.key.startsWith('Arrow') && !$('stage').hidden) {
    keys.add(e.key)
    e.preventDefault()
  }
}
onkeyup = (e) => keys.delete(e.key)
onblur = () => keys.clear()
onresize = () => {
  if (screen === 'lobby') posters()
}
onpagehide = () => {
  stopCamera()
  if (screen === 'calib') go('lobby')
  status()
}
function manualHand(dt) {
  for (const [key, axis, d] of [
    ['Left', 'x', -1],
    ['Right', 'x', 1],
    ['Up', 'y', -1],
    ['Down', 'y', 1],
  ])
    if (keys.has('Arrow' + key))
      mouse[axis] = Math.max(0, Math.min(1, mouse[axis] + dt * d * (game.id === 'rush' ? 1.35 : 0.85)))
  return { mouse }
}

/* ---------- Every frame ---------- */
let last = 0
function frame(t) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, Math.max(0, (t - last) / 1000))
  last = t
  updatePose(dt)
  const dialog = document.querySelector('dialog[open]')
  drawHandsIn(dialog || document.body)
  if (dialog) {
    // Longer hold here: people are swapping places in front of the camera
    if (tracker.ready) updateHolds(readHands(), t, dt, { seconds: 1.6 })
    else clearHands()
    return
  }
  tracker.body = body.sample(tracker.pose, $('effort').selectedIndex === 0, screen === 'count')
  if (!$('readout').hidden) {
    const r = readout()
    text(
      $('readout'),
      tracker.ready
        ? `Camera ${r.size} at ${r.camera}/s. Worker ${r.tracking}/s · inference ${r.cost} ms · age ${r.age} ms from ${r.source} · skipped ${r.skipped} · stale ${r.late}. Lane ${tracker.body.lane} · ${tracker.body.duck ? 'duck' : tracker.body.reach ? 'reach' : 'neutral'} · ${r.setup}`
        : 'Camera off',
    )
  }
  let hands = tracker.ready ? readHands() : manualHand(dt)
  if (tracker.ready && game.assisted && ['count', 'play', 'lost'].includes(screen)) {
    tracker.body = assist(hands, game.side)
    game.side = tracker.body.side
    hands = game.side ? { [game.side]: hands[game.side] } : {}
  }
  if (
    !tracker.lagging &&
    $('tag').checked &&
    tracker.ready &&
    (screen === 'lobby' || game.id === 'tennis')
  ) {
    const marker = paddle(feed, t)
    text(
      $('signal'),
      marker
        ? 'Locked · ' + Math.round((marker.angle * 180) / Math.PI) + '°'
        : 'Face dots forward · wrist fallback',
    )
    if (marker && game.id === 'tennis' && screen !== 'lobby') {
      for (const k in hands) delete hands[k]
      hands.tag = { ...toScreen(marker), angle: marker.angle }
    }
  } else text($('signal'), '')
  $('input-source').hidden = !(
    tracker.ready &&
    $('tag').checked &&
    game.id === 'tennis' &&
    screen === 'play'
  )
  if (!$('input-source').hidden) text($('input-source'), hands.tag ? 'Marker locked' : 'Wrist mode')
  if (!tracker.ready)
    tracker.body = {
      valid: true,
      duck: mouse.y > 0.71,
      reach: mouse.y < 0.3,
      lane: mouse.x < 0.35 ? -1 : mouse.x > 0.65 ? 1 : 0,
    }
  const present =
    (game.id === 'dash' || (game.id === 'rush' && game.queue?.[0]?.kind === 'DUCK')) &&
    screen !== 'lobby'
      ? tracker.body.valid
      : Object.keys(hands).length > 0
  seen = present ? seen + dt : 0
  missing = present ? 0 : missing + dt

  if (screen === 'calib') calibrationFrame(dt, hands)
  if (screen === 'lobby' && tracker.ready) drawMirror($('mini'))
  if (screen === 'count' && tracker.ready) {
    const available = Object.keys(hands).length
    text(
      $('ready'),
      game.assisted
        ? 'One-hand assist • ' + (available ? 'Locked' : 'Show a wrist')
        : game.id === 'dash'
          ? tracker.body.valid
            ? 'Centered • small steps'
            : 'Stand centered • hips in view'
          : available + ' hands in view',
    )
  } else text($('ready'), '')

  if (screen === 'count') {
    clock -= dt
    if (missing > 0.7) go('lost')
    else if (clock <= 0) go('play')
    else {
      text($('banner-big'), String(Math.ceil(clock)))
      text(
        $('banner-small'),
        tracker.ready && !game.assisted
          ? GAMES[game.id].how
          : {
              rush: 'Swipe through rings • move low for bars',
              dash: 'Move sideways • high for stars, low for bars',
              tennis: 'Swipe across the ball toward an open corner',
            }[game.id] || GAMES[game.id].how,
      )
    }
  }
  if (screen === 'play' && missing > 0) forgetHands()
  if (screen === 'play' && missing > 0.7) go('lost')
  if (screen === 'lost') {
    text($('banner-big'), tracker.lagging ? 'Camera delayed' : 'Come back into view')
    text(
      $('banner-small'),
      tracker.lagging
        ? 'Paused • Waiting for a fresh frame'
        : !game.assisted && (game.id === 'dash' || game.queue?.[0]?.kind === 'DUCK')
          ? 'Clock paused • Show shoulders and hips'
          : 'Clock paused • Show a hand in the frame',
    )
    if (seen > 0.6) countdown()
  }
  if (!$('stage').hidden) {
    let step = screen === 'play' && present ? dt : 0
    if (game.id === 'rush' && !music.paused) {
      if (!step) music.pause()
      else {
        const delta = music.currentTime - game.elapsed
        stalled = delta > 0 ? 0 : stalled + dt
        if (stalled > 0.5) {
          music.pause()
          denied = true
        } else step = Math.max(0, delta)
      }
    }
    if (game.id === 'rush' && step && music.paused && game.elapsed < 29.9 && !denied && !music.error) {
      music.currentTime = game.elapsed
      music.play().catch(() => {
        denied = true
      })
    }
    const before = game.hits
    // Audio timestamps can repeat across display frames. Keep the last
    // valid swipe path until the clock actually advances.
    if (step || screen !== 'play' || !present) gameFrame(step, hands)
    if (game.hits > before) {
      if (!music.muted) impact(game.id)
      if (!game.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('points').animate?.(
          [{ transform: 'scale(1.2)', color: '#dcff54' }, { transform: 'scale(1)' }],
          { duration: 210 },
        )
    }
    $('progress').style.transform =
      'scaleX(' + Math.max(0, 1 - (game.elapsed - game.start) / (game.end - game.start)) + ')'
    $('time').classList.toggle('urgent', game.elapsed >= game.end - 5)
    text($('points'), String(game.points))
    text($('time'), String(Math.ceil(game.end - game.elapsed)))
    if (screen === 'play' && game.elapsed >= game.end) finish()
  }

  if (tracker.ready && ['lobby', 'play', 'paused', 'end'].includes(screen))
    updateHolds(hands, t, dt, screen === 'play' ? { seconds: 1.6, quiet: true } : {})
  else clearHands()
}
$('range').onchange = () => {
  tracker.gain = Number($('range').value)
  restHands()
}
$('tv').onchange = () => {
  document.body.classList.toggle('tv', $('tv').checked)
  $('tv-tip').hidden = !$('tv').checked
  posters()
}
$('stats').onclick = () => {
  $('readout').hidden = !$('readout').hidden
}

/* ---------- Remember settings ---------- */
const SETTINGS = 'rally-settings',
  remembered = ['profile', 'effort', 'range', 'tv', 'assist', 'calm']
function saveSettings() {
  const data = { muted: music.muted }
  for (const id of remembered) data[id] = $(id).type === 'checkbox' ? $(id).checked : $(id).value
  try {
    localStorage.setItem(SETTINGS, JSON.stringify(data))
  } catch {}
}
try {
  const data = JSON.parse(localStorage.getItem(SETTINGS)) || {}
  for (const id of remembered) {
    const el = $(id)
    if (el.type === 'checkbox') el.checked = data[id] === true
    else if ([...el.options].some((o) => o.value === data[id])) el.value = data[id]
    el.dispatchEvent(new Event('change'))
  }
  if (data.muted) $('mute').click()
} catch {}
for (const id of remembered) $(id).addEventListener('change', saveSettings)
$('mute').addEventListener('click', saveSettings)

go('lobby')
status()
document.fonts.ready.then(posters)
requestAnimationFrame(frame)
