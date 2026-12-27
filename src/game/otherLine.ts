import { samePlacement } from './rules.ts'
import type { Level } from './types.ts'

const attempts = new WeakMap<Level, Level>()

// Keep the sentence the player just read in view. Only the two words that
// can trade places come back out, in the order they appeared in that line.
export function otherLine(target: Level, previous: Level): Level {
  const cached = attempts.get(target)
  if (cached) return cached

  const { words, solution } = target
  const pair = words.map((_, i) => i).filter(i => !samePlacement(solution[i], previous.solution[i]))
  if (pair.length !== 2) return target
  const tokens = previous.line.toUpperCase().split(/[^A-Z]+/)
  pair.sort((a, b) => tokens.indexOf(words[a]) - tokens.indexOf(words[b]))

  // Keep one cell of breathing room around short pairs. Stagger long
  // strips across the two parking rows so most letters have a clear grab.
  const start = previous.solution.slice()
  const width = words[pair[0]].length
  const inset = Math.max(0, 4 - width)
  const low = solution.some((p, i) => p.y + (p.vertical ? words[i].length : 1) === 9)
  for (const [n, i] of pair.entries()) {
    const x = n === 0 ? inset : 9 - width - inset
    const y = width > 4 ? 9 + n : low ? 10 : 9
    start[i] = { x, y, vertical: false }
  }
  const attempt = { ...target, start, otherLine: true }
  attempts.set(target, attempt)
  return attempt
}
