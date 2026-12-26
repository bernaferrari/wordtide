import assert from 'node:assert/strict'
import { freePlay } from '../src/game/freeplay.ts'
import { getHint } from '../src/game/hints.ts'
import { levels } from '../src/game/levels.ts'
import { turn } from '../src/game/movement.ts'
import { analyze, canPlace, cells, samePlacement } from '../src/game/rules.ts'
import { shapeFor } from '../src/game/shapes.ts'
import type { Pos } from '../src/game/types.ts'

const rounds = levels.length * 16
const unique = new Set<string>()
const deck = new Set<string>()
const first = freePlay(0)
let previous = levels.at(-1)!.title
let previousLoose = first.start.length - first.fixed.length
let transposed = 0

for (let round = 0; round < rounds; round++) {
  const level = freePlay(round)
  const { title, line, words, start, fixed, solution } = level
  const label = `Round ${round} (${title})`
  assert.equal(level, freePlay(round), label)
  const source = levels.find(l => l.title === title)
  assert(source, label)
  assert.equal(line, source.line, label)
  assert.deepEqual(words, source.words, label)
  assert.notDeepEqual(start, source.start, label)
  assert.notEqual(title, previous, label)
  previous = title
  if (solution[0].vertical !== source.solution[0].vertical) transposed++
  unique.add(JSON.stringify([title, start, solution]))
  deck.add(title)
  if ((round + 1) % levels.length === 0) {
    assert.equal(deck.size, levels.length, label)
    deck.clear()
  }

  const loose = words.length - fixed.length
  assert(Math.abs(loose - previousLoose) <= 1, label)
  previousLoose = loose
  assert(!analyze(level, start).won, label)
  assert(analyze(level, solution).won, label)
  if (level.stars)
    assert(
      start.some((p, i) => samePlacement(p, solution[i])),
      label + ' missing starter',
    )
  const mask = shapeFor(level)
  const occupied: Pos[] = []
  for (const [i, word] of words.entries()) {
    assert(canPlace(level, start, i, start[i]), label)
    const tiles = cells(word, start[i])
    if (fixed.includes(i)) assert.deepEqual(start[i], solution[i], label)
    else if (!level.stars || !samePlacement(start[i], solution[i]))
      assert(
        tiles.every(({ x, y }) => !mask[y][x]),
        label,
      )
    for (const { x, y } of tiles) {
      assert(
        occupied.every(p => Math.abs(x - p.x) + Math.abs(y - p.y) > 1),
        label,
      )
    }
    occupied.push(...tiles)
  }

  // Follow each hint with the same turn and placement rules as manual play.
  const board = start.slice()
  for (let i = 0; i < loose && !analyze(level, board).won; i++) {
    const hint = getHint(level, board)
    assert(hint, label)
    const { index, to } = hint
    if (board[index].vertical !== to.vertical) assert(turn(level, board, index, 0), label)
    assert(canPlace(level, board, index, to), label)
    board[index] = to
  }
  assert(analyze(level, board).won, label)
  assert.equal(getHint(level, board), null, label)
}

assert.deepEqual(freePlay(0), first)
assert(unique.size > rounds * 0.9)
assert(transposed > rounds * 0.4 && transposed < rounds * 0.6)
console.log(`Checked ${rounds} free play rounds, including ${unique.size} distinct deals.`)
