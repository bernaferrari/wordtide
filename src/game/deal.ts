import { cells, samePlacement } from './rules.ts'
import { partner, placed } from './pieces.ts'
import type { Level, Placement, Pos } from './types.ts'

const key = (p: Pos) => p.x + 12 * p.y
const margin = (k: number) => [k, k - 1, k + 1, k - 12, k + 12]
const inside = (p: Pos) => p.x >= 0 && p.y >= 0 && p.x < 9 && p.y < 9

export function links(words: string[], solution: Placement[]): [number, number][] {
  const tiles = solution.map((p, i) => cells(words[i], p).map(key))
  const result: [number, number][] = []
  for (const [i, a] of tiles.entries())
    for (let j = i + 1; j < words.length; j++) {
      if (a.some(n => tiles[j].includes(n))) result.push([i, j])
    }
  return result
}

// Find a deal that leaves every target visible, and enough room between
// neighboring strips to grab either one. Try the two-word piece first.
export function deal(level: Pick<Level, 'words' | 'solution' | 'linked' | 'fixed'>, starters: number[] = level.fixed) {
  const { words, solution, linked } = level
  const target = new Set(solution.flatMap((p, i) => cells(words[i], p).map(key)))
  const near = new Set([...target].flatMap(margin))
  const loose = words
    .map((_, i) => i)
    .filter(i => !starters.includes(i) && linked?.[1] !== i)
    .sort((a, b) => Number(b === linked?.[0]) - Number(a === linked?.[0]) || words[b].length - words[a].length)
  const options = loose.map(i => {
    const slots = []
    for (const vertical of [false, true])
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 9; x++) {
          const p = { x, y, vertical }
          const points = cells(words[i], p)
          const pair = partner(level, i, p)
          if (pair) points.push(...cells(words[pair.index], pair.to))
          if (points.some(c => !inside(c) || target.has(key(c)))) continue
          const dx = points.reduce((sum, c) => sum + c.x - 4, 0) / points.length
          const dy = points.reduce((sum, c) => sum + c.y - 4, 0) / points.length
          const keys = points.map(key)
          const score =
            keys.filter(k => near.has(k)).length * 2 +
            Math.abs(Math.hypot(dx, dy) - 4.1) +
            Number(vertical !== solution[i].vertical) * 0.4
          slots.push({ p, keys, dx, dy, score })
        }
    return slots
  })
  if (options.some(o => !o.length)) return
  const initial = solution.slice()
  const blocked = new Set(starters.flatMap(i => cells(words[i], initial[i]).map(key).flatMap(margin)))
  let budget = 360
  function place(board: Placement[], n: number, taken: Set<number>, dx: number, dy: number): Placement[] | undefined {
    if (n === loose.length) return board
    const ranked = options[n].filter(o => o.keys.every(k => !taken.has(k)))
    const cost = (o: (typeof ranked)[number]) => o.score + 0.7 * Math.hypot(dx + o.dx, dy + o.dy)
    ranked.sort((a, b) => cost(a) - cost(b))
    for (const o of ranked) {
      if (--budget < 0) break
      const next = placed(level, board, loose[n], o.p)
      const result = place(next, n + 1, new Set([...taken, ...o.keys.flatMap(margin)]), dx + o.dx, dy + o.dy)
      if (result) return result
    }
  }
  return place(initial, 0, blocked, 0, 0)
}

export function linkStory(level: Level) {
  const starters = level.start.flatMap((p, i) => (samePlacement(p, level.solution[i]) ? [i] : []))
  const pairs = links(level.words, level.solution)
  // A hub may meet every other word. Deal it loose for this variation
  // when it is movable and would otherwise prevent every possible link.
  const seated = pairs.some(pair => pair.every(i => !starters.includes(i))) ? starters : level.fixed
  for (const linked of pairs) {
    if (linked.some(i => seated.includes(i))) continue
    const start = deal({ ...level, linked }, seated)
    if (start) return { ...level, linked, start }
  }
  return level
}
