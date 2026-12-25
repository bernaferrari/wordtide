import { canPlace, cells } from './rules.ts'
import type { Level, Placement, Pos } from './types.ts'

export type Move = { index: number; to: Placement }
export const sameCell = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y
export const keyOf = (p: Pos) => p.y * 9 + p.x

export function bounded(word: string, p: Placement): Placement {
  const end = 9 - word.length
  return {
    x: Math.max(0, Math.min(p.vertical ? 8 : end, p.x)),
    y: Math.max(0, Math.min(p.vertical ? end : 8, p.y)),
    vertical: p.vertical,
  }
}

// Keep the chosen letter under the finger where possible. Near the edge or
// another word, nudge the rotated word into the nearest free space.
export function turn(level: Level, board: Placement[], index: number, pivot: number) {
  const from = board[index]
  const word = level.words[index]
  const { x, y } = cells(word, from)[pivot]
  const preferred = bounded(word, {
    x: x - (from.vertical ? pivot : 0),
    y: y - (from.vertical ? 0 : pivot),
    vertical: !from.vertical,
  })
  if (canPlace(level, board, index, preferred)) return preferred
  let best: Placement | null = null
  let min = Infinity
  for (let dx = -8; dx <= 8; dx++) {
    for (let dy = -8; dy <= 8; dy++) {
      const d = dx * dx + dy * dy
      if (d >= min) continue
      const candidate = { x: preferred.x + dx, y: preferred.y + dy, vertical: preferred.vertical }
      if (canPlace(level, board, index, candidate)) {
        best = candidate
        min = d
      }
    }
  }
  return best
}

export function nudge(level: Level, board: Placement[], index: number, dx: number, dy: number) {
  const from = board[index]
  for (let n = 1; n < 9; n++) {
    const next = { ...from, x: from.x + n * dx, y: from.y + n * dy }
    if (canPlace(level, board, index, next)) return next
  }
  return null
}
