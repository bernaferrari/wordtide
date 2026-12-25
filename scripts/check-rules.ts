import assert from 'node:assert/strict'
import { analyze, canPlace, cells, samePlacement } from '../src/game/rules.ts'
import { getHint } from '../src/game/hints.ts'
import { dragTargets } from '../src/game/drag.ts'
import { levels } from '../src/game/levels.ts'
import type { Level, Placement } from '../src/game/types.ts'

const across = (x: number, y: number): Placement => ({ x, y, vertical: false })
const down = (x: number, y: number): Placement => ({ x, y, vertical: true })
const level: Level = {
  title: 'Test', line: '', words: ['TIDE', 'DRIFT', 'FOAM'],
  start: [across(0, 1), down(4, 2), across(5, 7)],
  solution: [across(2, 2), down(4, 2), across(4, 5)],
  fixed: [], rocks: [], pearls: [],
}
const { start, solution } = level
assert.deepEqual(cells('ABC', down(5, 4)), [{x: 5, y: 4}, {x: 5, y: 5}, {x: 5, y: 6}])
assert.deepEqual(cells('XY', across(2, 1)), [{x: 2, y: 1}, {x: 3, y: 1}])
// Both ends of this word fit the stepped edge, but its middle sticks out.
assert.equal(canPlace({ ...levels[4] }, levels[4].start, 0, down(7, 2)), true)
assert.equal(canPlace(levels[4], levels[4].start, 0, down(7, 2)), false)
// In the two fitted puzzles it is fine to stage words outside the target,
// but a crossword in the wrong position is not a solution.
const shifted = solution.map(p => ({ ...p, x: p.x - 1 }))
assert(analyze(level, shifted).won)
assert(!analyze(levels[0], shifted).won)
assert(canPlace(levels[0], levels[0].start, 0, across(1, 0)))
assert.equal(canPlace(level, start, 0, across(5, 8)), true)
assert.equal(canPlace(level, start, 0, across(6, 8)), false)
assert.equal(canPlace(level, start, 0, down(5, 6)), false)
assert.equal(canPlace(level, start, 0, across(-1, 1)), false)
assert.equal(canPlace(level, start, 0, down(4, 2)), false)
assert.equal(canPlace(level, start, 0, across(5, 7)), false)
assert.equal(canPlace(level, start, 0, across(5, 6)), true)
assert.equal(canPlace(level, start, 0, across(2, 2)), true)
assert.equal(canPlace(level, start, 0, across(2, 3)), false)
assert.equal(canPlace(level, start, 1, down(1, 0)), false)
assert.equal(canPlace({ ...level, rocks: [{x: 3, y: 2}] }, start, 0, across(2, 2)), false)
assert.equal(canPlace({ ...level, fixed: [1] }, start, 1, down(3, 2)), false)
assert.equal(analyze(level, start).groups.length, 3)
assert.equal(analyze(level, solution).won, true)
assert.deepEqual(analyze(level, solution).crossings, [{ x: 4, y: 2 }, { x: 4, y: 5 }])
const pearlLevel = { ...level, pearls: [{ x: 4, y: 2 }, { x: 2, y: 2 }] }
assert.equal(analyze(pearlLevel, solution).covered, 2)
assert.equal(analyze(pearlLevel, [across(3, 4), solution[1], solution[2]]).won, false)
assert.deepEqual(dragTargets(level, start, 0, 2).find(t => t.cell.x === 4 && t.cell.y === 2)?.to, across(2, 2))
assert.equal(dragTargets({ ...level, fixed: [0] }, start, 0, 2).length, 0)
assert.equal(getHint(level, solution), null)
assert.deepEqual(getHint(level, [across(3, 4), start[1], start[2]]), { index: 2, to: across(4, 5) })

function followHints(puzzle: Level, initial: Placement[]) {
  const board = structuredClone(initial)
  const seen = new Set<string>()
  while (!analyze(puzzle, board).won) {
    const key = JSON.stringify(board)
    const message = puzzle.title + ' ' + key
    assert(!seen.has(key), 'Hint cycle in ' + message)
    assert(seen.size < 32, 'Hint path too long in ' + message)
    seen.add(key)
    const move = getHint(puzzle, board)
    assert(move, 'No legal hint found in ' + message)
    const { index, to } = move
    assert(!puzzle.fixed.includes(index), 'Hint moves a fixed word in ' + message)
    assert(!samePlacement(board[index], to), 'Hint failed to move in ' + message)
    assert(canPlace(puzzle, board, index, to), 'Invalid hint in ' + message)
    board[index] = to
  }
  return seen.size
}

assert.equal(followHints(level, start), 2)
assert.equal(followHints(pearlLevel, start), 2)

// The two horizontal words occupy each other's targets and both block the
// vertical word. A hint must make room before placing any of them.
const swapped = [across(4, 5), down(0, 2), across(2, 2)]
const cycle = { ...level, start: swapped, pearls: [{ x: 2, y: 2 }, { x: 7, y: 5 }, { x: 4, y: 6 }] }
assert(solution.every((p, i) => !canPlace(cycle, swapped, i, p)))
assert.equal(followHints(cycle, swapped), 4)

// A reproducible sample of positions reached via legal moves.
let seed = 9321
function random(size: number) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return Math.floor(seed * size / 2 ** 32)
}

let tested = 0
let longest = 0
for (const puzzle of levels) {
  const board = structuredClone(puzzle.start)
  for (let trial = 0; trial < 10; trial++) {
    longest = Math.max(longest, followHints(puzzle, board))
    tested++
    for (let i = 0; i < 100; i++) {
      const index = random(board.length)
      const to = (random(2) ? across : down)(random(9), random(9))
      if (canPlace(puzzle, board, index, to)) board[index] = to
    }
  }
}
console.log(`Rules passed. Solved ${tested} positions with hints in at most ${longest} moves each.`)
