import assert from 'node:assert/strict'
import { arrange, choices, draftFor, layoutsFor, makePuzzle, modes, readDraft } from '../src/game/composer.ts'
import { puzzleHash, parsePuzzleHash } from '../src/game/share.ts'
import { variations as levels } from '../src/game/levels.ts'
import { getHint } from '../src/game/hints.ts'
import { intact, partner, placed } from '../src/game/pieces.ts'
import { analyze, canPlace, slotMoves, visibleSlots } from '../src/game/rules.ts'
import type { Level } from '../src/game/types.ts'

const stars = draftFor('Stars shine over the sea.')
assert.deepEqual(stars.words, ['STARS', 'SHINE', 'OVER', 'THE', 'SEA'])
for (const mode of modes) assert.equal(typeof makePuzzle({ ...stars, mode }), 'object')
const badLink = (data: unknown) => '#play=1.' + Buffer.from(JSON.stringify(data)).toString('base64url')
for (const hash of [
  '',
  '#play=1.',
  '#play=2.AAAA',
  '#play=1.%',
  '#play=1.' + 'a'.repeat(1600),
  badLink(['', stars.line, 9, [0, 162]]),
  badLink(['', stars.line, 0, [-1, 400]]),
  badLink(['', stars.line, 0, [1, 1]]),
  badLink(['', stars.line, 0, [0, 99999]]),
  badLink(['', stars.line, 0, [0, 162]]),
  badLink(['', stars.line, 0, [0, 162.1]]),
])
  assert.equal(parsePuzzleHash(hash), undefined)
const sample = draftFor('Wish you were here.')
assert.deepEqual(choices('Wish, wish! YOU... were here.'), ['WISH', 'YOU', 'WERE', 'HERE'])
assert.deepEqual(sample.words, ['WISH', 'WERE', 'HERE'])
assert.notDeepEqual(arrange(sample.words, sample.solution), sample.solution)
assert.equal(typeof makePuzzle(draftFor('CAT dog.')), 'string')
assert.equal(typeof makePuzzle({ ...draftFor('Love you'), mode: 'Linked Words' }), 'string')
for (const data of [
  null,
  {},
  [],
  { ...sample, mode: 'oops' },
  { ...sample, solution: [null, null, null] },
  { ...sample, words: ['WISH', 'WERE', 'WERE'] },
  { ...sample, solution: sample.solution.map(p => ({ ...p, x: 9 })) },
  { ...sample, line: 'different message' },
])
  assert.equal(readDraft(data), undefined)
function solve(level: Level) {
  let board = level.start
  assert(!analyze(level, board).won)
  assert(analyze(level, level.solution).won)
  assert(intact(level, board))
  for (let i = 0; i < level.words.length + 1 && !analyze(level, board).won; i++) {
    const move = getHint(level, board)
    assert(move, level.line)
    assert(canPlace(level, board, move.index, move.to))
    board = placed(level, board, move.index, move.to)
    assert(intact(level, board))
  }
  assert(analyze(level, board).won, level.line)
}
let checked = 0
for (const line of [
  stars.line,
  'Wish you were here.',
  'Meet me by the sea.',
  'Light follows the moon.',
  'Happy birthday to you!',
  'The tide brings us home.',
  'We meet under the same moon.',
  'Send a little light my way.',
  'Love you! 💜 2026',
]) {
  const draft = draftFor(line)
  for (const solution of layoutsFor(draft.words).slice(0, 6)) {
    for (const mode of modes) {
      const d = { ...draft, mode, solution }
      const level = makePuzzle(d)
      if (typeof level === 'string') {
        assert.equal(readDraft(d), undefined)
        continue
      }
      assert.deepEqual(readDraft(JSON.parse(JSON.stringify(d))), d)
      const share = { ...d, title: '🌙 Nuit d’été' }
      const hash = puzzleHash({ ...share, id: 'local-only' })
      assert.match(hash, /^#play=1\.[A-Za-z0-9_-]+$/)
      assert.deepEqual(parsePuzzleHash(hash), share)
      solve(level)
      checked++
    }
  }
}
assert(checked >= 100)
const maps = levels.filter(l => l.fog)
const pairs = levels.filter(l => l.linked)
assert.equal(maps.length, 7)
assert.equal(pairs.length, 6)
for (const level of maps) {
  const visible = visibleSlots(level, level.start)
  assert(visible.length < level.words.length)
  for (const i of level.words.keys()) assert(slotMoves(level, level.start, i).every(move => visible.includes(move.to)))
  assert.deepEqual(visibleSlots(level, level.solution), level.solution)
}
for (const level of pairs)
  for (const i of level.linked!) {
    const other = partner(level, i, level.solution[i])!
    const board = placed(level, level.start, i, level.solution[i])
    assert.deepEqual(board[other.index], level.solution[other.index])
    assert(
      !intact(
        level,
        board.map((p, j) => (j === i ? level.start[i] : p)),
      ),
    )
  }
console.log(
  'Verified',
  checked,
  'editor designs, invalid file rejection, visible Fog slots and both halves of each linked pair.',
)
