import { placed } from '../src/game/pieces.ts'
import assert from 'node:assert/strict'
import { analyze, canPlace, cells, samePlacement } from '../src/game/rules.ts'
import { getHint } from '../src/game/hints.ts'
import { levels } from '../src/game/levels.ts'
import type { Level, Placement } from '../src/game/types.ts'

const across = (x: number, y: number): Placement => ({ x, y, vertical: false })
const down = (x: number, y: number): Placement => ({ x, y, vertical: true })
const level: Level = {
  title: 'Test',
  line: '',
  words: ['TIDE', 'DRIFT', 'FOAM'],
  start: [across(0, 1), down(4, 2), across(5, 7)],
  solution: [across(2, 2), down(4, 2), across(4, 5)],
  fixed: [],
}
const { start, solution } = level

assert.deepEqual(cells('ABC', down(5, 4)), [
  { x: 5, y: 4 },
  { x: 5, y: 5 },
  { x: 5, y: 6 },
])
assert.deepEqual(cells('XY', across(2, 1)), [
  { x: 2, y: 1 },
  { x: 3, y: 1 },
])
assert(canPlace(level, start, 0, across(5, 8))) // Staging outside the outline.
assert(canPlace(level, start, 0, across(5, 6))) // Adjacent to another word.
assert(canPlace(level, start, 0, across(2, 2))) // Matching D.
assert(canPlace(level, start, 0, down(2, 7)))
assert(canPlace(level, start, 0, across(0, 10)))
assert(!canPlace({ ...level, openWater: true }, start, 0, down(2, 6)))
assert(!canPlace({ ...level, stars: [] }, start, 0, across(0, 9)))
for (const to of [across(6, 8), down(2, 8), across(0, 11), across(-1, 1), across(1.1, 2)]) {
  assert(!canPlace(level, start, 0, to))
}
assert(!canPlace(level, start, 0, down(4, 2))) // Parallel overlap.
assert(!canPlace(level, start, 0, across(2, 3))) // Mismatched crossing.
assert(!canPlace(level, start, 1, down(1, 0)))
assert(!canPlace({ ...level, fixed: [1] }, start, 1, down(3, 2)))
assert.equal(analyze(level, start).groups.length, 3)
assert(analyze(level, solution).won)
assert.deepEqual(analyze(level, solution).crossings, [
  { x: 4, y: 2 },
  { x: 4, y: 5 },
])
assert.equal(getHint(level, solution), null)

// Neither a translated crossword nor a connected ring entirely inside the
// outline can win. The latter leaves just one target cell empty in the middle.
const shifted = solution.map(p => ({ ...p, x: p.x - 1 }))
assert.equal(analyze(level, shifted).groups.length, 1)
assert(!analyze(level, shifted).won)
const square = [across(3, 3), across(3, 4), across(3, 5), down(4, 3)]
const ring = [across(3, 3), down(3, 3), across(3, 5), down(5, 3)]
const full: Level = { ...level, words: ['ABB', 'AXA', 'ACC', 'BXC'], start: ring, solution: square }
assert(analyze(full, square).won)
assert.equal(analyze(full, ring).groups.length, 1)
assert.equal(analyze(full, ring).crossings.length, 4)
assert(!analyze(full, ring).won)

// An exact alternative filling is valid, and hints should keep it intact.
const alternatives = { ...level, words: ['FADE', 'DRIFT', 'FADS'] }
const alternate = [solution[2], solution[1], solution[0]]
assert(analyze(alternatives, alternate).won)
assert.deepEqual(getHint(alternatives, [solution[2], solution[1], start[2]]), { index: 2, to: solution[0] })

function followHints(puzzle: Level, initial: Placement[]) {
  let board = initial.slice()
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
    board = placed(puzzle, board, index, to)
  }
  return seen.size
}

// A player who finds the second reading gets to keep it. Verify both
// entry points and every subsequent hint against the actual win check.
for (const [id, a, b] of [
  [11, 'TAKE', 'SAME'],
  [14, 'HOME', 'NAME'],
  [35, 'ONE', 'SEE'],
  [43, 'EVERY', 'EARLY'],
] as const) {
  const puzzle = levels[id]
  const i = puzzle.words.indexOf(a)
  const j = puzzle.words.indexOf(b)
  const target = puzzle.solution.slice()
  target[i] = puzzle.solution[j]
  target[j] = puzzle.solution[i]
  assert(analyze(puzzle, target).won)
  for (const first of [i, j]) {
    const board = puzzle.start.slice()
    assert(canPlace(puzzle, board, first, target[first]))
    board[first] = target[first]
    for (let remaining = puzzle.words.length; !analyze(puzzle, board).won && remaining > 0; remaining--) {
      const move = getHint(puzzle, board)
      assert(move)
      assert.deepEqual(move.to, target[move.index])
      board[move.index] = move.to
    }
    assert(analyze(puzzle, board).won)
  }
}

assert.equal(followHints(level, start), 2)
const swapped = [across(4, 5), down(0, 2), across(2, 2)]
assert(solution.every((p, i) => !canPlace(level, swapped, i, p)))
assert.equal(followHints(level, swapped), 4, 'A blocking cycle requires one temporary parking move')

// A reproducible sample of positions reached via legal moves, with extra
// shuffles on the densest layouts where several slots can block each other.
let seed = 9321
function random(size: number) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return Math.floor((seed * size) / 2 ** 32)
}

let tested = 0
let longest = 0
for (const puzzle of levels) {
  let board = puzzle.start.slice()
  const trials = puzzle.words.length >= 5 ? 40 : 12
  for (let trial = 0; trial < trials; trial++) {
    longest = Math.max(longest, followHints(puzzle, board))
    tested++
    for (let i = 0; i < 100; i++) {
      const index = random(board.length)
      const to = (random(2) ? across : down)(random(9), random(11))
      if (canPlace(puzzle, board, index, to)) board = placed(puzzle, board, index, to)
    }
  }
}
console.log(`Rules passed. Solved ${tested} positions with hints in at most ${longest} moves each.`)
