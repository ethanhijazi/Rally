import { route, accuracy } from './cup.js'

// The sequence belongs to a match, never to the rendering or effects code.
export function sequence(seed) {
  let value = seed >>> 0
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    return value / 4294967296
  }
}
export function fixture(seed, id) {
  const key = (seed + Math.imul(id === 'glow' ? 6 : route.indexOf(id) + 1, 2654435761)) >>> 0
  return { fixed: true, seed: key % 9, draw: sequence(key) }
}
export function createMatch(names, event, seed) {
  const players = names.map((name) => ({ name: name.trim(), marks: [], score: 0 }))
  if (
    players.length < 2 ||
    players.length > 4 ||
    players.some((p) => !p.name) ||
    new Set(players.map((p) => p.name.toLowerCase())).size !== players.length
  )
    throw Error('Choose 2 to 4 different player names.')
  if (![...route, 'glow', 'cup'].includes(event)) throw Error('Choose a game.')
  return { players, event, seed, index: 0, round: 0, games: event === 'cup' ? route : [event] }
}
export function submit(match, game) {
  if (game.id !== match.games[match.round] || game.elapsed < 30) throw Error('Unexpected round')
  const player = match.players[match.index]
  const mark = accuracy(game)
  player.marks.push(mark)
  player.score += mark
  if (++match.index === match.players.length) {
    match.index = 0
    match.round++
  }
  return mark
}
export function standings(match) {
  const sorted = [...match.players].sort((a, b) => b.score - a.score)
  return sorted.map((player) => ({
    ...player,
    rank: 1 + sorted.findIndex((p) => p.score === player.score),
  }))
}
