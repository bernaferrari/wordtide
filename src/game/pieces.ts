import type { Level, Placement } from './types.ts'

// Only the outlined puzzles have a margin below the nine-row target.
// Open boards (including the editor) use every square as part of the game.
export const playRows = (level: Level) => (level.openWater || level.stars ? 9 : 11)

// A link stores two word indices. The shared letter stays put relative to
// both strips, even when they exchange the across and down directions.
export function partner(level: Pick<Level, 'linked' | 'solution'>, index: number, to: Placement) {
  const pair = level.linked
  if (!pair || !pair.includes(index)) return
  const other = index === pair[0] ? pair[1] : pair[0]
  const a = level.solution[index],
    b = level.solution[other]
  const dx = b.x - a.x,
    dy = b.y - a.y
  const flip = a.vertical !== to.vertical
  return { index: other, to: { x: to.x + (flip ? dy : dx), y: to.y + (flip ? dx : dy), vertical: !to.vertical } }
}

export function placed(level: Pick<Level, 'linked' | 'solution'>, board: Placement[], index: number, to: Placement) {
  const next = board.slice()
  next[index] = to
  const pair = partner(level, index, to)
  if (pair) next[pair.index] = pair.to
  return next
}

export function intact(level: Level, board: Placement[]) {
  if (!level.linked) return true
  const i = level.linked[0]
  const pair = partner(level, i, board[i])!
  const other = board[pair.index]
  return other.x === pair.to.x && other.y === pair.to.y && other.vertical === pair.to.vertical
}

// Keep the whole piece on the board while the pointer is still moving.
export function clampPair(level: Level, index: number, p: Placement) {
  const pair = partner(level, index, p)
  if (!pair) return p
  const { to } = pair
  const n = level.words[pair.index].length
  const x = Math.max(0, Math.min(to.x, to.vertical ? 8 : 9 - n))
  const y = Math.max(0, Math.min(to.y, playRows(level) - (to.vertical ? n : 1)))
  return { ...p, x: p.x + (x - to.x), y: p.y + (y - to.y) }
}
