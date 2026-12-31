import { intact, partner, playRows } from './pieces.ts'
import { waterMoves } from './water.ts'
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
    p.y + (p.vertical ? word.length : 1) <= playRows(level) &&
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
  if (i < 0 || i >= a.length || j < 0 || j >= b.length) return false
  return a[i] !== b[j]
}

export function filled(level: Level, board: Placement[], crossings: Pos[]) {
  return (
    !level.rings ||
    level.rings.every(({ index, at }) => {
      const p = board[index]
      if (!p) return false
      const x = p.x + (p.vertical ? 0 : at)
      const y = p.y + (p.vertical ? at : 0)
      return crossings.some(c => c.x === x && c.y === y)
    })
  )
}

export function canPlace(level: Level, board: Placement[], index: number, to: Placement): boolean {
  if (!fits(level, index, to)) return false
  const pair = partner(level, index, to)
  if (pair && !fits(level, pair.index, pair.to)) return false
  return board.every(
    (p, i) =>
      i === index ||
      i === pair?.index ||
      (!conflicts(level.words[index], to, level.words[i], p) &&
        (!pair || !conflicts(level.words[pair.index], pair.to, level.words[i], p))),
  )
}

// Check both sides in their final positions. At a shared letter neither
// word needs to fit while the other is still in its old place.
export function swapped(level: Level, board: Placement[], index: number, other: number) {
  if (index === other || !board[other] || level.words[index].length !== level.words[other].length) return
  if ([index, other].some(i => level.fixed.includes(i) || level.linked?.includes(i))) return
  const next = board.slice()
  next[index] = board[other]
  next[other] = board[index]
  if (canPlace(level, next, index, next[index]) && canPlace(level, next, other, next[other])) return next
}

// Only use the geometry of the slots here. Every word of the same length gets
// the same choices, including placements that might turn out to be dead ends.
export function slotsFor(level: Level, index: number) {
  return level.solution.filter((_, i) => level.words[i].length === level.words[index].length)
}

// Start with a single opening. Reaching a slot exposes its neighbors.
// A different word of the same length can open a branch too.
export function visibleSlots(level: Level, board: Placement[]) {
  const { solution, words } = level
  if (!level.fog) return solution
  const cellsBySlot = solution.map((p, i) => cells(words[i], p).map(c => c.x + 9 * c.y))
  const ready = solution.map((p, i) => board.some((q, j) => samePlacement(p, q) && words[i].length === words[j].length))
  const first = level.fixed[0] ?? solution.findIndex((p, i) => samePlacement(p, level.start[i]))
  const longest = words.reduce((i, word, j) => (word.length > words[i].length ? j : i), 0)
  // A linked opening is one piece. Show its entire outline from either grip.
  const visible = new Set(first < 0 ? (level.linked ?? [longest]) : [first])
  for (const i of visible) {
    if (!ready[i]) continue
    cellsBySlot.forEach((tiles, j) => {
      if (tiles.some(k => cellsBySlot[i].includes(k))) visible.add(j)
    })
  }
  return solution.filter((_, i) => visible.has(i))
}

export function slotMoves(level: Level, board: Placement[], index: number) {
  if (level.openWater || level.stars) return waterMoves(level, board, index)
  const visible = visibleSlots(level, board)
  const occupied = new Set<number>()
  board.forEach((p, i) => {
    if (i === index || (level.linked?.includes(index) && level.linked.includes(i))) return
    for (const { x, y } of cells(level.words[i], p)) occupied.add(y * 9 + x)
  })
  return slotsFor(level, index)
    .filter(to => {
      if (!visible.includes(to) || samePlacement(to, board[index]) || !canPlace(level, board, index, to)) return false
      const pair = partner(level, index, to)
      return !pair || slotsFor(level, pair.index).some(p => samePlacement(p, pair.to))
    })
    .map(to => ({
      to,
      crossings: cells(level.words[index], to).filter(({ x, y }) => occupied.has(y * 9 + x)),
    }))
}

export function analyze(level: Level, board: Placement[]) {
  const crossings: Pos[] = []
  const groups = board.map((_, i) => [i])
  const occupied = new Map<number, number>()
  let valid = board.length === level.words.length && intact(level, board)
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
  // Every slot must be occupied by a whole word. Parallel overlap is
  // illegal, so two pieces cannot claim the same slot. Separate outlines
  // share a word pool, while the two free-form modes still require a join.
  const won =
    valid &&
    (level.stars || level.openWater
      ? groups.length === 1 && (!level.stars || lit.length === level.stars.length)
      : board.every((p, i) =>
          level.solution.some((slot, j) => level.words[i].length === level.words[j].length && samePlacement(p, slot)),
        )) &&
    filled(level, board, crossings)
  return { won, groups, crossings, lit }
}
