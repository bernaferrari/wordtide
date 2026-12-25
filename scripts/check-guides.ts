import assert from 'node:assert/strict'
import { levels } from '../src/game/levels.ts'
import { analyze, cells } from '../src/game/rules.ts'
import { getHint } from '../src/game/hints.ts'
import { guideMove } from '../src/game/guide.ts'
import { dragTargets, getDrag } from '../src/game/drag.ts'
import { sameCell, turn } from '../src/game/movement.ts'

let drags = 0
let turns = 0
let setups = 0
let auto = 0
for (const level of levels) {
  const board = level.start.slice()
  let steps = 0
  while (!analyze(level, board).won) {
    assert(++steps < 32)
    const hint = getHint(level, board)!
    const guide = guideMove(level, board)
    const { index, to } = hint
    assert(guide)
    if (guide.outline) {
      assert.deepEqual(guide.outline, hint)
      setups++
    } else {
      const pivot = cells(level.words[index], board[index]).findIndex(p => sameCell(p, guide.start))
      assert(pivot >= 0)
      if (guide.end) {
        const { start, end } = guide
        const input = { pointer: 1, index, pivot, size: 40, dragging: true, x: start.x * 40, y: start.y * 40,
          targets: dragTargets(level, board, index, pivot) }
        for (const pointerType of ['mouse', 'touch']) {
          const drag = getDrag(input, {clientX: end.x * 40 + 5, clientY: end.y * 40 - 6, pointerType}, level, board)
          assert(drag.valid)
          assert.deepEqual(drag.target, to, level.title)
        }
        drags++
        if (board[index].vertical !== to.vertical) auto++
      } else {
        assert.deepEqual(turn(level, board, index, pivot), to, level.title)
        turns++
      }
    }
    board[index] = to
  }
}
assert(drags && auto && turns)
console.log('Tested guidance for ' + drags + ' drags (' + auto + ' auto-turns), ' + turns + ' taps, and ' + setups + ' setup moves.')
