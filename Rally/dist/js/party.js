import { createMatch, fixture, standings, submit } from './night.js'
const $ = (id) => document.getElementById(id)
export function party(games, play, exit) {
  const dialog = $('night')
  let match
  for (const [value, { name }] of Object.entries(games)) $('event').add(new Option(name, value))
  const fields = Array.from($('profile').options, ({ value }, i) => {
    const label = document.createElement('label'),
      input = document.createElement('input')
    label.textContent = 'Player ' + (i + 1)
    input.value = value
    input.maxLength = 14
    input.autocomplete = 'off'
    label.append(input)
    $('players').append(label)
    return input
  })
  function setup() {
    fields.forEach((input, i) => (input.parentNode.hidden = i >= Number($('count').value)))
    $('rules').textContent =
      ($('event').value === 'cup' ? 'Five rounds per player. ' : 'One round per player. ') +
      '30 seconds each. Everyone gets the same targets. Accuracy earns up to 100 per round. Names stay in this tab.'
  }
  $('count').onchange = $('event').onchange = setup
  $('party').onclick = () => {
    setup()
    $('invalid').textContent = ''
    $('lineup').hidden = false
    $('handoff').hidden = true
    dialog.classList.remove('showcase')
    $('night-title').textContent = 'Who’s playing?'
    dialog.showModal()
  }
  function handoff(summary = '') {
    const id = match.games[match.round],
      current = match.players[match.index]
    $('lineup').hidden = true
    $('handoff').hidden = false
    dialog.classList.toggle('showcase', !id)
    const ranked = standings(match)
    $('night-title').textContent = id
      ? current.name + ' is up'
      : ranked[1].rank === 1
        ? 'Shared victory!'
        : ranked[0].name + ' wins!'
    $('turn-info').textContent = id
      ? games[id].name + '  ·  Round ' + (match.round + 1) + ' of ' + match.games.length
      : 'Final standings  ·  Out of ' + 100 * match.games.length
    $('ladder').replaceChildren(
      ...ranked.map((p) => {
        const row = document.createElement('li'),
          score = document.createElement('span')
        if (id && p.name === current.name) row.setAttribute('aria-current', 'true')
        row.textContent = (id ? '' : p.rank + '  ') + p.name
        score.textContent = p.score + ' / ' + (id ? p.marks.length * 100 : match.games.length * 100)
        if (!p.marks.length) score.textContent = p.name === current.name ? 'Up next' : 'Waiting'
        row.append(score)
        return row
      }),
    )
    $('turn-tip').textContent =
      summary +
      (id
        ? 'Only ' + current.name + ' in view. Rest as long as you need. ' + games[id].how
        : 'Same course on rematch. The first player rotates.')
    $('start-turn').textContent = id ? 'Ready • start turn' : 'Rematch'
    if (!dialog.open) dialog.showModal()
    $('start-turn').focus()
  }
  $('lineup').onsubmit = (e) => {
    e.preventDefault()
    try {
      match = createMatch(
        fields.slice(0, Number($('count').value)).map((el) => el.value),
        $('event').value,
        Math.floor(Math.random() * 4294967296),
      )
    } catch (error) {
      $('invalid').textContent = error.message
      return
    }
    handoff()
  }
  $('start-turn').onclick = () => {
    const id = match.games[match.round]
    if (!id) {
      const names = match.players.map((p) => p.name)
      names.push(names.shift())
      match = createMatch(names, match.event, match.seed)
      return handoff()
    }
    dialog.close()
    play(id)
  }
  function clear() {
    match = null
    fields.forEach((input, i) => (input.value = $('profile').options[i].value))
  }
  $('leave').onclick = () => {
    dialog.close()
    clear()
    exit()
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    $('leave').click()
  }
  return {
    clear,
    get active() {
      return !!match
    },
    get player() {
      return match?.players[match.index].name
    },
    plan(id) {
      return match ? fixture(match.seed, id) : undefined
    },
    finish(game) {
      const name = match.players[match.index].name,
        mark = submit(match, game)
      handoff(name + ' scored ' + mark + '/100. ')
    },
  }
}
