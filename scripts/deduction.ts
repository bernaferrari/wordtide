// A pencil-and-paper view of an outline. Candidate lists belong to spaces,
// not words. Start with lengths, anchors and any compatible seated words.
// Use the known finishes only to decide when the player must reconsider
// the opening. Never use a finish to prune an individual pencil mark.
import { conflicts, samePlacement } from '../src/game/rules.ts'
import type { Level, Placement } from '../src/game/types.ts'

export function deductions(level: Level, finishes: Placement[][]) {
  const { words, solution, fixed, start } = level
  const seated = start.map((p, i) =>
    solution.findIndex((q, j) => words[i].length === words[j].length && samePlacement(p, q)),
  )
  const keep = finishes.some(goal => seated.every((s, i) => s < 0 || samePlacement(goal[i], start[i])))
  const held = (i: number) => fixed.includes(i) || (keep && seated[i] >= 0)
  const candidates = words.map((w, s) => {
    const resident = seated.findIndex((p, i) => p === s && held(i))
    return resident >= 0 ? [resident] : words.flatMap((v, i) => (w.length === v.length && !held(i) ? [i] : []))
  })
  const openings = candidates.map(list => list.length)
  let rounds = 0
  let crosses = 0
  let pairs = 0
  let singles = 0
  for (;;) {
    // Each pass sees the same snapshot. Reversing the order of the pieces
    // must never change how many steps of inference a puzzle takes.
    const next = candidates.map((list, s) =>
      list.filter(i => {
        for (const [t, other] of candidates.entries()) {
          if (t === s) continue
          if (other.length === 1 && other[0] === i) {
            singles++
            return false
          }
        }
        for (const [t, other] of candidates.entries()) {
          if (t === s) continue
          if (
            other.length === 2 &&
            other.includes(i) &&
            candidates.some((pair, u) => u !== t && u !== s && pair.length === 2 && pair.every(n => other.includes(n)))
          ) {
            pairs++
            return false
          }
        }
        // Can every intersecting space still accept a different word
        // with the required letter? A blank crossing matters here too.
        if (
          candidates.some(
            (other, t) =>
              t !== s && !other.some(j => j !== i && !conflicts(words[i], solution[s], words[j], solution[t])),
          )
        ) {
          crosses++
          return false
        }
        return true
      }),
    )
    if (next.every((list, i) => list.length === candidates[i].length)) break
    rounds++
    candidates.splice(0, candidates.length, ...next)
  }
  const forced = candidates.filter((list, s) => list.length === 1 && openings[s] > 1).length
  return { candidates, rounds, crosses, pairs, singles, forced, keep }
}
