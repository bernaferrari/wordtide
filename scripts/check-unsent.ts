import assert from 'node:assert/strict'
import { getHint } from '../src/game/hints.ts'
import { applyMove } from '../src/game/movement.ts'
import { openingQuestions } from '../src/game/opening.ts'
import { analyze, samePlacement, slotMoves, slotsFor, swapped } from '../src/game/rules.ts'
import type { Level, Placement } from '../src/game/types.ts'
import { unsent } from '../src/game/unsent.ts'
import { chapters, verses } from '../src/game/verses.ts'
import { difficulty } from './difficulty.ts'
import { validate } from './generate-layouts.ts'
import { storyGraph } from './story-graph.ts'

// Recover from every first drop and exchange, including tempting fits that
// hide a required crossing. Some need a temporary move outside the shape.
let starts = 0
function recover(level: Level, board: Placement[]) {
  for (let n = 0; !analyze(level, board).won; n++) {
    assert(n < 2 * level.words.length, level.title + ' hint loop')
    const hint = getHint(level, board)
    assert(hint, level.title + ' missing hint')
    const next = applyMove(level, board, hint)
    assert(next, level.title + ' impossible hint')
    board = next
  }
  starts++
}

assert.equal(unsent.length, chapters.length)
const titles = [...verses, ...unsent].map(l => l.title)
assert.equal(new Set(titles).size, titles.length)
const scores: number[] = []
for (const [i, level] of unsent.entries()) {
  const { words, start, solution, title } = level
  validate(level, level)
  assert(openingQuestions[title], title)
  assert.equal(new Set(words).size, words.length)
  assert.equal(new Set(level.tones).size, words.length)
  const tokens = level.line.toUpperCase().match(/[A-Z]+/g) ?? []
  for (const word of words) {
    assert.equal(tokens.filter(t => t === word).length, 1, title + ' must reveal ' + word + ' once')
  }
  // A word on the outline is always where it belongs, and few start there.
  assert(start.filter((p, j) => samePlacement(p, solution[j])).length <= 1, title)
  assert(
    start.every((p, j) => samePlacement(p, solution[j]) || !slotsFor(level, j).some(q => samePlacement(p, q))),
    title,
  )
  const solved = analyze(level, solution)
  assert(solved.won, title)
  assert.equal(solved.groups.length, (i % 2) + 1, title)
  assert(
    solved.groups.every(group => group.length >= 2),
    title,
  )

  const graph = storyGraph(level)
  assert.equal(graph.solutions, 1, title)
  assert(graph.decisions().decisions >= 1, title)
  assert(graph.falseStarts >= 5, title)
  const test = difficulty(level)
  assert.equal(test.solutions, 1, title)
  assert(test.score > 55, title)
  scores.push(test.score)
  let board = start
  for (const move of test.route) {
    const next = applyMove(level, board, move)
    assert(next, title)
    board = next
  }
  assert(analyze(level, board).won, title)

  recover(level, start)
  for (const j of words.keys()) {
    for (const { to } of slotMoves(level, start, j)) recover(level, start.with(j, to))
    for (let k = 0; k < j; k++) {
      const next = swapped(level, start, j, k)
      if (next) recover(level, next)
    }
  }
}

console.log(`Checked ${unsent.length} Unsent Letters, ${starts} recoverable openings, scores ${scores.join(' → ')}.`)
