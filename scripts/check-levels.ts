import assert from 'node:assert/strict'
import { chapters, levels } from '../src/game/levels.ts'
import { keyOf, turn } from '../src/game/movement.ts'
import { analyze, canPlace, cells, samePlacement } from '../src/game/rules.ts'
import { shapeFor } from '../src/game/shapes.ts'
import type { Level, Placement, Pos } from '../src/game/types.ts'

// Confirm a player can build the intended solution from the actual starting
// board, one word at a time, using just a tap to turn and a drag to place it.
function reachable(level: Level, board: Placement[]): boolean {
  if (analyze(level, board).won) return true
  return level.solution.some((target, index) => {
    const from = board[index]
    if (samePlacement(from, target) || !canPlace(level, board, index, target)) return false
    const next = board.slice()
    if (target.vertical !== from.vertical) {
      const rotation = turn(level, board, index, 0)
      if (!rotation) return false
      next[index] = rotation
      if (!canPlace(level, next, index, target)) return false
    }
    next[index] = target
    return reachable(level, next)
  })
}

// A single run of cells per row (or column), overlapping its neighbor,
// guarantees one connected border without holes or diagonal pinches.
function smoothProfile(rows: boolean[][]) {
  return rows.every((row, i) => {
    const start = row.indexOf(true)
    if (start < 0 || !row.slice(start, row.lastIndexOf(true) + 1).every(Boolean)) return false
    return i === 0 || row.some((inside, x) => inside && rows[i - 1][x])
  })
}

assert.equal(levels.length, chapters.length * 8)
assert.equal(new Set(levels.map(level => level.title)).size, levels.length)

for (const level of levels) {
  const { title, words, start, solution, fixed, rocks, pearls } = level
  assert(words.length >= 3 && words.length <= 6, title)
  assert.equal(new Set(words).size, words.length, title)
  assert.equal(start.length, words.length, title)
  assert.equal(solution.length, words.length, title)
  assert(fixed.every(i => i >= 0 && i < words.length), title)
  const shape = shapeFor(level)
  assert(shape.length === 9 && shape.every(row => row.length === 9), title)
  assert(shape.flat().some(cell => !cell), title + ' has no shaped edge')
  const columns = shape[0].map((_, x) => shape.map(row => row[x]))
  const occupiedRows = (rows: boolean[][]) => rows.filter(row => row.some(Boolean))
  assert(smoothProfile(occupiedRows(shape)) || smoothProfile(occupiedRows(columns)), title + ' has a broken outline')
  const markers = [...rocks, ...pearls]
  assert(markers.every(p => shape[p.y][p.x]), title + ' has a marker outside the board')
  assert.equal(new Set(markers.map(keyOf)).size, markers.length, title)
  assert(markers.every(({ x, y }) => x >= 0 && x <= 8 && y >= 0 && y <= 8), title)
  const occupied: Pos[] = []
  for (const [index, word] of words.entries()) {
    assert.match(word, /^[A-Z]{3,7}$/, title)
    assert(level.line.toUpperCase().split(/[^A-Z]+/).includes(word), title + ' is missing ' + word)
    assert(canPlace(level, start, index, start[index]), title + ' starts with an invalid placement')
    const tiles = cells(word, start[index])
    for (const { x, y } of tiles) {
      assert(occupied.every(p => Math.abs(x - p.x) + Math.abs(y - p.y) > 1), title + ' starts with touching words')
    }
    occupied.push(...tiles)
  }
  assert.equal(analyze(level, start).covered, 0, title + ' starts with a hidden pearl')
  assert(analyze(level, solution).won, title + ' has an invalid solution')
  assert(reachable(level, start), title + ' requires extra moves to clear space')
}

console.log(`Checked ${levels.length} playable puzzles in ${chapters.length} chapters.`)
