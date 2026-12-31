import { placed, playRows } from './pieces.ts'
import { analyze, canPlace, cells, samePlacement, slotMoves, swapped } from './rules.ts'
import type { Level, Placement, Pos } from './types.ts'

export type Move = { index: number; to: Placement; swap?: number; cluster?: boolean }

export function applyMove(level: Level, board: Placement[], { index, to, swap, cluster }: Move) {
  if (cluster) return shiftGroup(level, board, index, to)
  if (swap !== undefined) {
    if (board[swap] && samePlacement(to, board[swap])) return swapped(level, board, index, swap)
    return
  }
  if (canPlace(level, board, index, to)) return placed(level, board, index, to)
}

export const sameCell = (a: Pos, b: Pos) => a.x === b.x && a.y === b.y
export const keyOf = (p: Pos) => p.y * 9 + p.x

export function bounded(word: string, p: Placement, rows: number): Placement {
  const end = 9 - word.length
  return {
    x: Math.max(0, Math.min(p.vertical ? 8 : end, p.x)),
    y: Math.max(0, Math.min(rows - (p.vertical ? word.length : 1), p.y)),
    vertical: p.vertical,
  }
}

// When a strip is already hinged on a single open slot, every tap can
// make that exact turn. Ambiguous turns still use the letter you touched.
export function alignedTurn(level: Level, board: Placement[], index: number) {
  const from = board[index]
  const word = level.words[index]
  const here = cells(word, from)
  const fits = slotMoves(level, board, index).filter(
    ({ to }) => to.vertical !== from.vertical && cells(word, to).some((p, i) => sameCell(p, here[i])),
  )
  return fits.length === 1 ? fits[0].to : null
}

export function turn(level: Level, board: Placement[], index: number, pivot: number) {
  const aligned = alignedTurn(level, board, index)
  if (aligned) return aligned
  // At the edge or near another word, nudge the rotated word to free space.
  const from = board[index]
  const word = level.words[index]
  const { x, y } = cells(word, from)[pivot]
  const origin = {
    x: x - (from.vertical ? pivot : 0),
    y: y - (from.vertical ? 0 : pivot),
    vertical: !from.vertical,
  }
  const preferred = bounded(word, origin, playRows(level))
  if (canPlace(level, board, index, preferred)) return preferred
  let best: Placement | null = null
  let min = Infinity
  for (let x = 0; x < 9; x++) {
    for (let y = 0; y < playRows(level); y++) {
      const d = (x - origin.x) ** 2 + (y - origin.y) ** 2
      if (d >= min) continue
      const candidate = { x, y, vertical: origin.vertical }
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
  for (let n = 1; n < playRows(level); n++) {
    const next = { ...from, x: from.x + n * dx, y: from.y + n * dy }
    if (canPlace(level, board, index, next)) return next
  }
  return null
}

// A connected assembly translates rigidly, including any linked pair.
// Recompute the group at commit time, never trust stale preview indices.
export function shiftGroup(level: Level, board: Placement[], index: number, to: Placement) {
  const group = analyze(level, board).groups.find(set => set.includes(index))
  if (!group || group.length < 2 || group.some(j => level.fixed.includes(j)) || to.vertical !== board[index].vertical)
    return
  const next = board.map((p, j) =>
    group.includes(j) ? { ...p, x: p.x + to.x - board[index].x, y: p.y + to.y - board[index].y } : p,
  )
  if (group.every(j => canPlace(level, next, j, next[j]))) return next
}
