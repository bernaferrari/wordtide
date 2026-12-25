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

function occupies(word: string, p: Placement, cell: Pos): boolean {
  return p.vertical
    ? cell.x === p.x && cell.y >= p.y && cell.y < p.y + word.length
    : cell.y === p.y && cell.x >= p.x && cell.x < p.x + word.length
}

function insideShape(level: Level, length: number, p: Placement): boolean {
  const mask = shapeFor(level)
  for (let i = 0; i < length; i++) {
    if (!mask[p.y + (p.vertical ? i : 0)][p.x + (p.vertical ? 0 : i)]) return false
  }
  return true
}

function fits(level: Level, index: number, p: Placement): boolean {
  const word = level.words[index]
  return (
    Number.isInteger(p.x) && Number.isInteger(p.y) && typeof p.vertical === 'boolean' &&
    p.x >= 0 && p.y >= 0 &&
    p.x + (p.vertical ? 1 : word.length) <= 9 &&
    p.y + (p.vertical ? word.length : 1) <= 9 &&
    (level.frame || insideShape(level, word.length, p)) &&
    (!level.fixed.includes(index) || samePlacement(p, level.start[index])) &&
    !level.rocks.some(rock => occupies(word, p, rock))
  )
}

// Perpendicular words have at most one cell in common. Adjacent tiles are fine.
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
  return fits(level, index, to) && board.every((p, i) =>
    i === index || !conflicts(level.words[index], to, level.words[i], p),
  )
}

// Enumerate matching letters rather than testing every square. A move that
// joins multiple words has one entry per crossing so all can light up.
export function joiningMoves(level: Level, board: Placement[], onlyIndex?: number) {
  const moves: { index: number; to: Placement; cell: Pos }[] = []
  const indices = onlyIndex == null ? board.map((_, i) => i) : [onlyIndex]
  const movable = indices.filter(i => !level.fixed.includes(i))
  board.forEach((anchor, j) => {
    cells(level.words[j], anchor).forEach((cell, k) => {
      const letter = level.words[j][k]
      for (const index of movable) {
        if (index === j) continue
        const word = level.words[index]
        for (let i = word.indexOf(letter); i >= 0; i = word.indexOf(letter, i + 1)) {
          const to = {
            x: anchor.vertical ? cell.x - i : cell.x,
            y: anchor.vertical ? cell.y : cell.y - i,
            vertical: !anchor.vertical,
          }
          if (!samePlacement(to, board[index]) && canPlace(level, board, index, to)) {
            moves.push({ index, to, cell })
          }
        }
      }
    })
  })
  return moves
}

export function analyze(level: Level, board: Placement[]) {
  const crossings: Pos[] = []
  const groups = board.map((_, i) => [i])
  let valid = board.length === level.words.length
  board.forEach((p, i) => {
    if (!fits(level, i, p) || (level.frame && !insideShape(level, level.words[i].length, p))) valid = false
    for (let j = 0; j < i; j++) {
      const q = board[j]
      if (conflicts(level.words[i], p, level.words[j], q)) {
        valid = false
        continue
      }
      if (p.vertical === q.vertical) continue
      const cell = p.vertical ? { x: p.x, y: q.y } : { x: q.x, y: p.y }
      if (!occupies(level.words[i], p, cell) || !occupies(level.words[j], q, cell)) continue
      crossings.push(cell)
      const a = groups.find(group => group.includes(i))!
      const b = groups.find(group => group.includes(j))!
      if (a !== b) {
        b.push(...a)
        groups.splice(groups.indexOf(a), 1)
      }
    }
  })
  const covered = level.pearls.filter(pearl =>
    board.some((p, i) => occupies(level.words[i], p, pearl)),
  ).length
  return { won: valid && groups.length === 1 && covered === level.pearls.length, groups, crossings, covered }
}
