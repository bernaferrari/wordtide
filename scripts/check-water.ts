import assert from 'node:assert/strict'
import { variations as levels } from '../src/game/levels.ts'
import { getHint } from '../src/game/hints.ts'
import { analyze, canPlace, cells, samePlacement, slotMoves } from '../src/game/rules.ts'
import { waterMoves } from '../src/game/water.ts'
import type { Level, Placement, Pos } from '../src/game/types.ts'

const across = (x: number, y: number): Placement => ({ x, y, vertical: false })
const down = (x: number, y: number): Placement => ({ x, y, vertical: true })

// Two islands can join in a single move, even away from the story outline.
const bridge: Level = {
  title: 'Bridge',
  line: '',
  words: ['TIDE', 'DRIFT', 'FOAM'],
  fixed: [],
  openWater: true,
  start: [across(1, 3), down(8, 0), across(3, 6)],
  solution: [across(2, 3), down(4, 3), across(4, 6)],
}
const finish = down(3, 3)
const joined = [bridge.start[0], finish, bridge.start[2]]
assert.equal(analyze(bridge, bridge.start).won, false)
assert.equal(analyze({ ...bridge, openWater: false }, joined).won, false)
assert.equal(analyze(bridge, joined).won, true)
assert.deepEqual(getHint(bridge, bridge.start), { index: 1, to: finish })
const other = { to: down(2, 1), crossings: [{ x: 2, y: 3 }] }
const both = {
  to: finish,
  crossings: [
    { x: 3, y: 3 },
    { x: 3, y: 6 },
  ],
}
assert.deepEqual(slotMoves(bridge, bridge.start, 1), [other, both])
assert.deepEqual(waterMoves(bridge, joined, 1), [other])
assert.deepEqual(waterMoves({ ...bridge, fixed: [1] }, bridge.start, 1), [])
assert.equal(getHint(bridge, joined), null)

// The I crossing is legal on open water but misses the stars. A bridge
// through a star can still share an extra letter elsewhere on the board.
const map = { ...bridge, openWater: false, stars: both.crossings }
assert.deepEqual(slotMoves(map, map.start, 1), [both])
assert.deepEqual(waterMoves({ ...map, stars: [both.crossings[1]] }, map.start, 1), [
  { to: finish, crossings: [both.crossings[1], both.crossings[0]] },
])
assert.deepEqual(getHint(map, map.start), { index: 1, to: finish })
assert.equal(analyze(map, joined).won, true)
assert.equal(analyze(map, map.solution).won, false)
assert.equal(getHint(map, joined), null)

const key = (p: Pos) => p.x + 9 * p.y

// Inspect every possible placement independently. Retain exactly
// the legal changes where one or more occupied cells would be shared.
function checkJoins(level: Level, board: Placement[], index: number) {
  const moves = waterMoves(level, board, index)
  const occupied = new Set(board.flatMap((p, i) => (i === index ? [] : cells(level.words[i], p).map(key))))
  let count = 0
  for (const vertical of [false, true]) {
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const p = { x, y, vertical }
        if (samePlacement(board[index], p) || !canPlace(level, board, index, p)) continue
        const crossings = cells(level.words[index], p)
          .map(key)
          .filter(k => occupied.has(k))
        if (!crossings.length || (level.stars && !level.stars.some(s => crossings.includes(key(s))))) continue
        const match = moves.find(({ to }) => samePlacement(to, p))
        assert(match, level.title)
        assert.deepEqual(match.crossings.map(key).sort(), crossings.sort(), level.title)
        count++
      }
    }
  }
  assert.equal(moves.length, count, level.title)
}

let seed = 220134
function random(size: number) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((seed * size) / 2 ** 32)
}

const water = levels.filter(level => level.openWater)
const maps = levels.filter(level => level.stars)
assert(water.length && maps.length)
const trials = 48
for (const level of [...water, ...maps]) {
  if (level.stars) {
    assert(!level.openWater)
    assert.equal(level.stars.length, level.words.length - 1)
    assert.equal(new Set(level.stars.map(key)).size, level.stars.length)
    assert(analyze(level, level.solution).won, level.title)
  }
  const start = level.start.slice()
  let alternative = false
  for (let trial = 0; trial < trials; trial++) {
    const board = start.slice()
    board.forEach((_, i) => checkJoins(level, board, i))
    const seen = new Set<string>()
    while (!analyze(level, board).won) {
      const key = JSON.stringify(board)
      assert(!seen.has(key) && seen.size < 16, level.title + ' got stuck at ' + key)
      seen.add(key)
      const hint = getHint(level, board)
      assert(hint, level.title)
      assert(!level.fixed.includes(hint.index), level.title)
      assert(canPlace(level, board, hint.index, hint.to), level.title)
      if (!trial && level.stars) {
        // The authored starting arrangement always offers a sequence of
        // direct joins. Hand-shuffled boards may need a setup move first.
        const options = waterMoves(level, board, hint.index)
        assert(
          options.some(move => samePlacement(move.to, hint.to)),
          level.title,
        )
      }
      board[hint.index] = hint.to
    }
    assert.equal(getHint(level, board), null)
    const result = analyze(level, board)
    assert.equal(result.groups.length, 1, level.title)
    if (level.stars) {
      const lit = new Set(result.crossings.map(key))
      assert(
        level.stars.every(s => lit.has(key(s))),
        level.title,
      )
    } else if (!analyze({ ...level, openWater: false }, board).won) alternative = true
    for (let step = 0; step < 35; step++) {
      const i = random(start.length)
      const to = { x: random(9), y: random(9), vertical: !!random(2) }
      if (canPlace(level, start, i, to)) start[i] = to
    }
  }
  if (level.openWater) assert(alternative, level.title + ' must allow a second shape')
}
console.log(
  `Verified joins and hint paths on ${water.length * trials} Open Water and ${maps.length * trials} Star Map boards.`,
)
