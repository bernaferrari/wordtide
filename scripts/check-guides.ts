import assert from 'node:assert/strict'
import { levels } from '../src/game/levels.ts'
import { analyze, canPlace, cells, samePlacement } from '../src/game/rules.ts'
import { getHint } from '../src/game/hints.ts'
import { guideMove } from '../src/game/guide.ts'
import { dragTargets, getDrag, litCells } from '../src/game/drag.ts'
import { sameCell, turn } from '../src/game/movement.ts'
import type { Level, Placement, Pos } from '../src/game/types.ts'

const across = (x: number, y: number): Placement => ({ x, y, vertical: false })
const down = (x: number, y: number): Placement => ({ x, y, vertical: true })

// Start slightly off-center on a letter and finish a little off the target,
// as a player's finger would. All distances below are fractions of a cell.
function drag(level: Level, board: Placement[], index: number, pivot: number, end: Pos,
  pointerType: string, dx = .12, dy = -.14) {
  const start = cells(level.words[index], board[index])[pivot]
  const size = pointerType === 'touch' ? 36 : 56
  const gesture = {
    pointer: 1, index, pivot, size, dragging: true,
    x: 100 + (start.x + .4) * size, y: 120 + (start.y + .6) * size,
    targets: dragTargets(level, board, index, pivot),
  }
  return getDrag(gesture, {
    clientX: gesture.x + (end.x - start.x + dx) * size,
    clientY: gesture.y + (end.y - start.y + dy) * size,
    pointerType,
  }, level, board)
}

const puzzle: Level = {
  title: 'Gestures', line: '', words: ['TIDE', 'DRIFT', 'FOAM'], fixed: [],
  start: [across(0, 0), down(8, 1), across(5, 8)],
  solution: [across(2, 2), down(4, 2), across(4, 5)],
}
const { start, solution } = puzzle
const upright = [down(0, 1), solution[1], start[2]]
const empty = [upright[0], start[1], start[2]]
assert.equal(litCells(dragTargets(puzzle, start, 0, 2)).size, 0)
assert.equal(dragTargets({ ...puzzle, fixed: [0] }, start, 0, 2).length, 0)
for (const input of ['touch', 'mouse']) {
  // Without an anchor, BOTH four-letter slots attract TIDE equally, even
  // though the lower one will eventually have to be filled by FOAM.
  for (const slot of [solution[0], solution[2]]) {
    const end = cells('TIDE', slot)[2]
    const result = drag(puzzle, start, 0, 2, end, input, .56, 0)
    assert(result.valid)
    assert.deepEqual(result.position, slot)
    assert.deepEqual(result.target, slot)
    const distant = drag(puzzle, start, 0, 2, end, input, .92, 0)
    assert(!samePlacement(distant.target, slot))
  }
  // A grabbed D can turn TIDE onto DRIFT's D. An unrelated I, an empty
  // slot, a conflicting letter or a partial fit on DRIFT's T cannot.
  assert.deepEqual(drag(puzzle, upright, 0, 2, { x: 4, y: 2 }, input).target, solution[0])
  assert(drag(puzzle, upright, 0, 1, { x: 4, y: 2 }, input).target.vertical)
  assert(drag(puzzle, empty, 0, 2, { x: 4, y: 2 }, input).target.vertical)
  assert(drag(puzzle, upright, 0, 0, { x: 4, y: 5 }, input).target.vertical)
  assert(drag(puzzle, upright, 0, 0, { x: 4, y: 6 }, input).target.vertical)
  const wrong = drag(puzzle, [start[0], solution[1], start[2]], 0, 0, { x: 4, y: 5 }, input)
  assert(!wrong.valid)
}

// The two Ls are distinct pivots. Only the last L lines up with the
// available slot, even when the other L is dragged to the matching letter.
const doubles: Level = {
  title: 'Double letters', line: '', words: ['GULL', 'CALL', 'GOLD'], fixed: [],
  start: [across(3, 4), across(5, 1), across(0, 8)],
  solution: [across(3, 4), down(5, 1), down(3, 4)],
}
assert(!drag(doubles, doubles.start, 1, 2, { x: 5, y: 4 }, 'touch').target.vertical)
assert.deepEqual(drag(doubles, doubles.start, 1, 3, { x: 5, y: 4 }, 'touch').target, doubles.solution[1])
const neighbor = [across(3, 4), across(2, 3), across(0, 8)]
assert(!drag(doubles, neighbor, 1, 3, { x: 5, y: 3.35 }, 'touch', 0, 0).target.vertical)

// A crossing can obscure the desired grab point. Offer the clickable
// outline instead of asking the player to drag an unreachable letter.
const covered: Level = {
  title: 'Hidden source', line: '', words: ['TIDE', 'DRIFT', 'FOAM', 'ODD'], fixed: [],
  start: [across(0, 6), down(4, 2), across(0, 8), down(2, 5)],
  solution: [...solution, down(5, 5)],
}
assert.deepEqual(guideMove(covered, covered.start)?.outline, { index: 0, to: solution[0] })

const repeated: Level = {
  title: 'Repeated letters', line: '', words: ['ALL', 'SEA', 'OIL'], fixed: [],
  start: [across(1, 3), across(0, 2), across(0, 4)],
  solution: [down(2, 2), across(0, 2), across(0, 4)],
}
const tap = guideMove(repeated, repeated.start)!
assert.match(tap.text, /first L in ALL/)
assert.deepEqual(tap.start, { x: 2, y: 3 })
assert.deepEqual(turn(repeated, repeated.start, 0, 1), repeated.solution[0])

let drags = 0
let turns = 0
let setups = 0
let auto = 0
for (const level of levels) {
  const board = level.start.slice()
  for (let step = 0; !analyze(level, board).won; step++) {
    assert(step < 32, level.title)
    const hint = getHint(level, board)!
    const guide = guideMove(level, board)
    const { index, to } = hint
    assert(guide && guide.index === index, level.title)
    const pivot = cells(level.words[index], board[index]).findIndex(p => sameCell(p, guide.start))
    assert(pivot >= 0, level.title)
    assert(canPlace(level, board, index, to), level.title)
    if (guide.outline) {
      assert.deepEqual(guide.outline, hint)
      if (board[index].vertical === to.vertical) {
        const end = cells(level.words[index], to)[pivot]
        assert.deepEqual(drag(level, board, index, pivot, end, 'touch').target, to, level.title)
      }
      setups++
    } else if (guide.end) {
      for (const input of ['mouse', 'touch']) {
        const result = drag(level, board, index, pivot, guide.end, input)
        assert(result.valid, level.title)
        assert.deepEqual(result.target, to, level.title)
      }
      drags++
      if (board[index].vertical !== to.vertical) auto++
    } else {
      assert.deepEqual(turn(level, board, index, pivot), to, level.title)
      turns++
    }
    board[index] = to
  }
  assert.equal(guideMove(level, board), null)
}
assert(drags && auto)
console.log(`Tested ${drags} guided drags (${auto} auto-turns), ${turns} tap${turns === 1 ? '' : 's'}, and ${setups} setup moves.`)
