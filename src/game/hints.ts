import { partner, placed, playRows } from './pieces.ts'
import { waterHint } from './water.ts'
import { analyze, canPlace, cells, conflicts, samePlacement, slotMoves, slotsFor } from './rules.ts'
import { shapeFor } from './shapes.ts'
import type { Move } from './movement.ts'
import type { Level, Placement } from './types.ts'

// Try all assignments of words to same-length slots once per puzzle. When a
// second solution exists, hints can keep the player's existing arrangement.
const solutions = new WeakMap<Level, Placement[][]>()

function layouts(level: Level) {
  if (level.linked) return [level.solution]
  const cached = solutions.get(level)
  if (cached) return cached
  const result: Placement[][] = []
  const partial: Placement[] = []
  function extend() {
    const index = partial.length
    if (index === level.words.length) {
      if (analyze(level, partial).won) result.push(partial.slice())
      return
    }
    for (const to of slotsFor(level, index)) {
      if (!canPlace(level, partial, index, to)) continue
      partial.push(to)
      extend()
      partial.pop()
    }
  }
  extend()
  solutions.set(level, result)
  return result
}

function blocks(level: Level, target: Placement[], index: number, p: Placement) {
  const pair = partner(level, index, p)
  return target.filter(
    (q, j) =>
      j !== index &&
      j !== pair?.index &&
      (conflicts(level.words[index], p, level.words[j], q) ||
        (pair && conflicts(level.words[pair.index], pair.to, level.words[j], q))),
  ).length
}

function distance(a: Placement, b: Placement) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + (a.vertical === b.vertical ? 0 : 20)
}

// Use the same reading for the clue, highlighted letters and final move.
// In a tie, layouts lists the requested reading first.
export function closestReading(level: Level, board: Placement[]) {
  // An explicit request for the other line should survive a familiar first
  // move. Both finishes are still legal, even when the player ignores a hint.
  if (level.otherLine) return level.solution
  const plans = layouts(level).map(target => ({
    target,
    cost: board.reduce((sum, p, i) => sum + (samePlacement(p, target[i]) ? 0 : 100 + blocks(level, target, i, p)), 0),
  }))
  plans.sort((a, b) => a.cost - b.cost)
  return plans[0]?.target
}

// Count misplaced words first, then blocked slots. A direct placement removes
// one misplaced word and cannot block another target in a valid layout.
export function getHint(level: Level, board: Placement[], collected?: Placement[][]): Move | null {
  if (analyze(level, board).won) return null
  if (level.openWater || level.stars) return waterHint(level, board, collected)
  const target = closestReading(level, board)
  if (!target) return null

  // A convincingly seated word that blocks a better fit is harder to
  // notice than a loose word. Prefer freeing it over an unrelated move.
  let best: Move | null = null
  let bestScore = -Infinity
  const seekingSwap = level.otherLine && target.filter((p, i) => !samePlacement(p, board[i])).length > 1
  for (const [index, to] of target.entries()) {
    const options = slotMoves(level, board, index)
    const slot = options.find(move => samePlacement(move.to, to))
    if (!slot) continue
    // If the player lifted a third word and restored the original pair,
    // putting that third word back would close the book on the old line.
    if (seekingSwap && analyze(level, placed(level, board, index, to)).won) continue
    const unseat = slotsFor(level, index).some(p => samePlacement(p, board[index]))
    const score =
      (unseat ? 80 : 0) + 100 * slot.crossings.length + (options.length === 1 ? 40 : 0) - distance(board[index], to)
    if (score > bestScore) {
      bestScore = score
      best = { index, to }
    }
  }
  if (best) return best

  // For a cycle of blockers, temporarily park one word. Always reduce the
  // number of obstructions so repeated hints never send a piece back and forth.
  const mask = shapeFor(level)
  for (const [index, from] of board.entries()) {
    const count = blocks(level, target, index, from)
    if (!count) continue
    for (const vertical of [false, true]) {
      for (let y = 0; y < playRows(level); y++) {
        for (let x = 0; x < 9; x++) {
          const to = { x, y, vertical }
          if (!canPlace(level, board, index, to)) continue
          const freed = count - blocks(level, target, index, to)
          if (freed <= 0) continue
          const outside = cells(level.words[index], to).every(p => !mask[p.y]?.[p.x])
          const score = freed * 100 + (outside ? 40 : 0) - distance(from, to)
          if (score > bestScore) {
            bestScore = score
            best = { index, to }
          }
        }
      }
    }
  }
  return best
}
