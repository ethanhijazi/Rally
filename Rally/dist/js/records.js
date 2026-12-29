// Only aggregate scores and active round seconds. Never persist landmarks.
export function result(old, game, date) {
  const best = { ...old.best, [game.id]: Math.max(old.best?.[game.id] || 0, game.points) }
  const today = (old.date === date ? old.today || 0 : 0) + game.hits
  return { ...old, best, date, today, seconds: (old.seconds || 0) + game.elapsed }
}
