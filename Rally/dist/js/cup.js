// Warm up, find the beat, change pace, then finish on a precision shot.
export const route = ['juice', 'rush', 'dash', 'box', 'tennis']
export const accuracy = ({ hits, shots }) =>
  shots ? Math.min(100, Math.round((hits * 100) / shots)) : 0
export function stage(scores, round) {
  if (route[scores.length] !== round.id) throw Error('Round out of order')
  const marks = [...scores, accuracy(round)]
  const total = marks.reduce((sum, n) => sum + n, 0)
  return {
    marks,
    total,
    next: route[marks.length],
    rank: total >= 425 ? 'Gold' : total >= 325 ? 'Silver' : total >= 200 ? 'Bronze' : 'Finisher',
  }
}
