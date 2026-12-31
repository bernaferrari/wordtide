import { placed } from '../src/game/pieces.ts'
import assert from 'node:assert/strict'
import { books } from '../src/books/catalog.ts'
import { bookLevels } from '../src/books/index.ts'
import { levels } from '../src/game/levels.ts'
import { unsent } from '../src/game/unsent.ts'
import { analyze, canPlace, cells, samePlacement } from '../src/game/rules.ts'
import { getHint } from '../src/game/hints.ts'
import { guideMove } from '../src/game/guide.ts'
import { dragTargets, getDrag, litCells, type Gesture } from '../src/game/drag.ts'
import { applyMove, sameCell, turn } from '../src/game/movement.ts'
import type { Level, Placement, Pos } from '../src/game/types.ts'

const across = (x: number, y: number): Placement => ({ x, y, vertical: false })
const down = (x: number, y: number): Placement => ({ x, y, vertical: true })

// Start slightly off-center on a letter and finish a little off the target,
// as a player's finger would. All distances below are fractions of a cell.
function drag(
  level: Level,
  board: Placement[],
  index: number,
  pivot: number,
  end: Pos,
  pointerType: string,
  dx = 0.12,
  dy = -0.14,
) {
  const start = cells(level.words[index], board[index])[pivot]
  const size = pointerType === 'touch' ? 36 : 56
  const gesture = {
    pointer: 1,
    index,
    pivot,
    size,
    dragging: true,
    origin: { x: 100 + size / 2, y: 120 + size / 2 },
    x: 100 + (start.x + 0.4) * size,
    y: 120 + (start.y + 0.6) * size,
    targets: dragTargets(level, board, index, pivot),
  }
  return getDrag(
    gesture,
    {
      clientX: gesture.x + (end.x - start.x + dx) * size,
      clientY: gesture.y + (end.y - start.y + dy) * size,
      pointerType,
    },
    level,
    board,
  )
}

const puzzle: Level = {
  title: 'Gestures',
  line: '',
  words: ['TIDE', 'DRIFT', 'FOAM'],
  fixed: [],
  start: [across(0, 0), down(8, 1), across(5, 8)],
  solution: [across(2, 2), down(4, 2), across(4, 5)],
}
const { start, solution } = puzzle
// Loose words and the two parking rows accept a swap too. Both legs
// have to clear the other words, even when only one leg would cross.
for (const input of ['touch', 'mouse']) {
  for (const board of [start, [across(0, 9), start[1], across(5, 10)]]) {
    for (const end of cells('FOAM', board[2])) {
      const drop = drag(puzzle, board, 0, 1, end, input)
      assert.equal(drop.swap, 2)
      const next = applyMove(puzzle, board, { index: 0, to: drop.target, swap: drop.swap })
      assert.deepEqual(next, [board[2], board[1], board[0]])
    }
  }
  assert.equal(drag(puzzle, start, 0, 1, start[1], input).swap, undefined)
  assert.equal(drag({ ...puzzle, fixed: [2] }, start, 0, 1, start[2], input).swap, undefined)
  assert.equal(drag({ ...puzzle, linked: [1, 2] }, start, 0, 1, start[2], input).swap, undefined)
}
const partlyFitted = [solution[0], solution[1], start[2]]
for (const [index, swap] of [
  [0, 2],
  [2, 0],
]) {
  assert.equal(applyMove(puzzle, partlyFitted, { index, swap, to: partlyFitted[swap] }), undefined)
}

const upright = [down(0, 1), solution[1], start[2]]
const empty = [upright[0], start[1], start[2]]
assert.equal(litCells(dragTargets(puzzle, start, 0, 2)).size, 0)
assert.equal(dragTargets({ ...puzzle, fixed: [0] }, start, 0, 2).length, 0)
for (const input of ['touch', 'mouse']) {
  // Without an anchor, BOTH four-letter slots attract TIDE equally, even
  // though the lower one will eventually have to be filled by FOAM.
  for (const slot of [solution[0], solution[2]]) {
    const end = cells('TIDE', slot)[2]
    const result = drag(puzzle, start, 0, 2, end, input, 0.56, 0)
    assert(result.valid)
    assert.deepEqual(result.position, slot)
    assert.deepEqual(result.target, slot)
    const distant = drag(puzzle, start, 0, 2, end, input, 0, 0.92)
    assert(!samePlacement(distant.target, slot))
  }
  // Dragging a strip into a slot turns it even without a crossing.
  // A partial fit or a conflicting letter must never count.
  assert.deepEqual(drag(puzzle, upright, 0, 2, { x: 4, y: 2 }, input).target, solution[0])
  assert.deepEqual(drag(puzzle, upright, 0, 1, { x: 4, y: 2 }, input).target, solution[0])
  assert.deepEqual(drag(puzzle, empty, 0, 2, { x: 4, y: 2 }, input).target, solution[0])
  assert(drag(puzzle, upright, 0, 0, { x: 4, y: 5 }, input).target.vertical)
  assert(drag(puzzle, upright, 0, 0, { x: 4, y: 6 }, input).target.vertical)
  const wrong = drag(puzzle, [start[0], solution[1], start[2]], 0, 0, { x: 4, y: 5 }, input)
  assert(!wrong.valid)
}

// Releasing after a fast swipe may be the only sample at the destination.
// A short pause on the preview must not invalidate its highlighted slot.
for (const pointerType of ['touch', 'mouse']) {
  const g: Gesture = {
    index: 0,
    pointer: 1,
    x: 80,
    y: 0,
    origin: { x: 0, y: 0 },
    pivot: 2,
    size: 40,
    started: 10,
    dragging: false,
    targets: dragTargets(puzzle, start, 0, 2),
  }
  const end = { clientX: 160, clientY: 122, pointerType }
  const quick = getDrag(g, { ...end, timeStamp: 90 }, puzzle, start)
  assert.deepEqual(quick.target, solution[0])
  assert(!getDrag(g, { ...end, timeStamp: 650 }, puzzle, start).snapped)
  g.locked = quick.target
  g.contact = { x: end.clientX, y: end.clientY }
  assert.deepEqual(getDrag(g, { ...end, timeStamp: 650 }, puzzle, start).target, solution[0])
  assert(!getDrag(g, { ...end, clientY: 160, timeStamp: 700 }, puzzle, start).snapped)
}

// Both Ls should work. A player can grab either word anywhere, drop it
// midway along its arm or on the crossing, and finish in either order.
const doubles = levels[1]
assert(guideMove(doubles, doubles.start)?.whole)
for (let pivot = 0; pivot < 4; pivot++) {
  assert.deepEqual(turn(doubles, doubles.start, 1, pivot), doubles.solution[1])
  for (const input of ['touch', 'mouse']) {
    for (const first of [1, 2]) {
      const board = doubles.start.slice()
      for (const index of [first, 3 - first]) {
        const to = doubles.solution[index]
        const center = { x: to.x, y: to.y + 1.5 }
        assert.deepEqual(drag(doubles, board, index, pivot, { x: to.x, y: 4 }, input).target, to)
        board[index] = drag(doubles, board, index, pivot, center, input).target
        assert.deepEqual(board[index], to)
      }
      assert(analyze(doubles, board).won)
    }
  }
}
const neighbor = [across(3, 4), across(2, 3), across(0, 8)]
assert(!drag(doubles, neighbor, 1, 3, { x: 5, y: 3.35 }, 'touch', 0, 0).target.vertical)

// A crossing can obscure the desired grab point. Offer the clickable
// outline instead of asking the player to drag an unreachable letter.
const covered: Level = {
  title: 'Hidden source',
  line: '',
  words: ['TIDE', 'DRIFT', 'FOAM', 'ODD'],
  fixed: [],
  start: [across(0, 6), down(4, 2), across(0, 8), down(2, 5)],
  solution: [...solution, down(5, 5)],
}
assert.deepEqual(guideMove(covered, covered.start)?.outline, { index: 0, to: solution[0] })

const repeated: Level = {
  title: 'Repeated letters',
  line: '',
  words: ['ALL', 'SEA', 'OIL'],
  fixed: [],
  start: [across(1, 3), across(0, 2), across(0, 4)],
  solution: [down(2, 2), across(0, 2), across(0, 4)],
}
const tap = guideMove(repeated, repeated.start)!
assert(tap.whole)
assert.match(tap.text, /Tap ALL/)
assert.deepEqual(turn(repeated, repeated.start, 0, 1), repeated.solution[0])

let drags = 0
let turns = 0
let setups = 0
let auto = 0
let edgeDrops = 0

// Catch a snap to a nearby arm along the way, then release clearly inside
// the intended one. A shared cell alone doesn't specify which arm to take.
function checkEdges(level: Level, board: Placement[], index: number, to: Placement) {
  const word = level.words[index]
  for (const [pivot, start] of cells(word, board[index]).entries()) {
    const targets = dragTargets(level, board, index, pivot)
    if (!targets.some(t => samePlacement(t.to, to))) return
    const otherCells = targets.filter(t => !samePlacement(t.to, to)).flatMap(t => cells(word, t.to))
    for (const end of cells(word, to)) {
      if (otherCells.some(c => sameCell(c, end))) continue
      for (const pointerType of ['mouse', 'touch']) {
        for (const offset of [-0.38, 0.38]) {
          const x = start.x + (board[index].vertical ? offset : 0)
          const y = start.y + (board[index].vertical ? 0 : offset)
          const dx = end.x + (to.vertical ? offset : 0) - x
          const dy = end.y + (to.vertical ? 0 : -offset) - y
          if (Math.hypot(dx, dy) < 0.5) continue
          const g: Gesture = {
            pointer: 1,
            index,
            pivot,
            size: 1,
            origin: { x: 0, y: 0 },
            x,
            y,
            targets,
            dragging: true,
          }
          const at = (t: number) => getDrag(g, { clientX: x + dx * t, clientY: y + dy * t, pointerType }, level, board)
          for (let step = 1; step < 8; step++) {
            const preview = at(step / 8)
            g.locked = preview.snapped ? preview.target : undefined
          }
          const drop = at(1)
          assert(drop.valid && drop.snapped && samePlacement(drop.target, to), level.title + ' ' + word)
          edgeDrops++
        }
      }
    }
  }
}

for (const level of [...levels, ...unsent, ...books.flatMap(bookLevels)]) {
  let board = level.start.slice()
  for (let step = 0; !analyze(level, board).won; step++) {
    assert(step < 32, level.title)
    const hint = getHint(level, board)!
    const guide = guideMove(level, board)
    const { index, to } = hint
    if (!level.openWater && !level.stars) checkEdges(level, board, index, to)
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
    board = placed(level, board, index, to)
  }
  assert.equal(guideMove(level, board), null)
}
assert(drags && auto)
console.log(
  `Tested ${drags} guided drags (${auto} auto-turns), ${turns} tap${turns === 1 ? '' : 's'}, and ${setups} setup moves.`,
)
console.log(`Checked ${edgeDrops} off-center drops on unambiguous target cells.`)
