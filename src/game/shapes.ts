import type { Level } from './types.ts'

const masks = new WeakMap<Level, boolean[][]>()

// The playable target is the exact union of its crossword slots. All other
// cells are free staging space for moving and turning the loose words.
export function shapeFor(level: Level): boolean[][] {
  const cached = masks.get(level)
  if (cached) return cached
  const mask = Array.from({ length: 9 }, () => Array<boolean>(9).fill(false))
  level.solution.forEach(({ x, y, vertical }, i) => {
    for (let j = 0; j < level.words[i].length; j++) {
      mask[vertical ? y + j : y][vertical ? x : x + j] = true
    }
  })
  masks.set(level, mask)
  return mask
}
