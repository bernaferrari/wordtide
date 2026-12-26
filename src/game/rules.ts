import { waterMoves } from './water.ts'
import { shapeFor } from './shapes.ts'
import type { Level, Placement, Pos } from './types.ts'

export function cells(word: string, p: Placement): Pos[] {
  return Array.from(word, (_, i) => ({
    x: p.x + (p.vertical ? 0 : i),
    y: p.y + (p.vertical ? i : 0),
  }))
}

export function samePlacement(a: Placement, b: Placement) {
  return a.x === b.x && a.y === b.y && a.vertical === b.vertical
}

// A word can wait anywhere on the board. The silhouette matters only for
// snapping and finishing, so a player can always make space for another word.
function fits(level: Level, index: number, p: Placement): boolean {
  const word = level.words[index]
  return (
    Number.isInteger(p.x) &&
    Number.isInteger(p.y) &&
    typeof p.vertical === 'boolean' &&
    p.x >= 0 &&
    p.y >= 0 &&
    p.x + (p.vertical ? 1 : word.length) <= 9 &&
    p.y + (p.vertical ? word.length : 1) <= 9 &&
    (!level.fixed.includes(index) || samePlacement(p, level.start[index]))
  )
}

export function conflicts(a: string, p: Placement, b: string, q: Placement): boolean {
  if (p.vertical === q.vertical) {
    return p.vertical
      ? p.x === q.x && p.y < q.y + b.length && q.y < p.y + a.length
      : p.y === q.y && p.x < q.x + b.length && q.x < p.x + a.length
  }
  const i = p.vertical ? q.y - p.y : q.x - p.x
  const j = q.vertical ? p.y - q.y : p.x - q.x
  return i >= 0 && i < a.length && j >= 0 && j < b.length && a[i] !== b[j]
}

export function canPlace(level: Level, board: Placement[], index: number, to: Placement): boolean {
  return (
    fits(level, index, to) &&
    board.every((p, i) => i === index || !conflicts(level.words[index], to, level.words[i], p))
  )
}

// Only use the geometry of the slots here. Every word of the same length gets
// the same choices, including placements that might turn out to be dead ends.
export function slotsFor(level: Level, index: number) {
  return level.solution.filter((_, i) => level.words[i].length === level.words[index].length)
}

export function slotMoves(level: Level, board: Placement[], index: number) {
  if (level.openWater || level.stars) return waterMoves(level, board, index)
  const occupied = new Set<number>()
  board.forEach((p, i) => {
    if (i === index) return
    for (const { x, y } of cells(level.words[i], p)) occupied.add(y * 9 + x)
  })
  return slotsFor(level, index)
    .filter(to => !samePlacement(to, board[index]) && canPlace(level, board, index, to))
    .map(to => ({
      to,
      crossings: cells(level.words[index], to).filter(({ x, y }) => occupied.has(y * 9 + x)),
    }))
}

export function analyze(level: Level, board: Placement[]) {
  const crossings: Pos[] = []
  const groups = board.map((_, i) => [i])
  const occupied = new Map<number, number>()
  let valid = board.length === level.words.length
  board.forEach((p, i) => {
    if (!canPlace(level, board, i, p)) valid = false
    for (const cell of cells(level.words[i], p)) {
      const key = cell.y * 9 + cell.x
      const other = occupied.get(key)
      occupied.set(key, i)
      if (other === undefined || board[other].vertical === p.vertical) continue
      if (conflicts(level.words[i], p, level.words[other], board[other])) continue
      crossings.push(cell)
      const a = groups.find(group => group.includes(i))!
      const b = groups.find(group => group.includes(other))!
      if (a !== b) {
        b.push(...a)
        groups.splice(groups.indexOf(a), 1)
      }
    }
  })
  const lit = level.stars?.filter(p => crossings.some(c => c.x === p.x && c.y === p.y)) ?? []
  const won =
    valid &&
    groups.length === 1 &&
    (level.stars
      ? lit.length === level.stars.length
      : level.openWater ||
        shapeFor(level).every((row, y) => row.every((required, x) => required === occupied.has(y * 9 + x))))
  return { won, groups, crossings, lit }
}
