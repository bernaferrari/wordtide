import assert from 'node:assert/strict'
import { books } from '../src/books/catalog.ts'
import { bookLevels } from '../src/books/index.ts'
import { days } from '../src/game/daily.ts'
import { layout } from '../src/game/layout.ts'
import { story } from '../src/game/levels.ts'
import { applyMove } from '../src/game/movement.ts'
import { analyze, canPlace, samePlacement, slotMoves, slotsFor } from '../src/game/rules.ts'
import type { Level, Placement } from '../src/game/types.ts'
import { difficulty } from './difficulty.ts'
import { vocabulary } from './vocabulary.ts'

// The fill search depends on finding several alternatives at every length.
// Check each theme independently, including precomposed accented letters.
for (const [pack, words] of vocabulary.entries()) {
  assert.equal(new Set(words).size, words.length, 'Repeated word in pack ' + pack)
  for (const word of words) {
    assert.equal(word, word.normalize('NFC'))
    assert.match(word, /^[A-ZÀ-ÖØ-Þ]{3,6}$/u)
  }
  for (const [index, minimum] of [35, 90, 75, 30].entries()) {
    const length = index + 3
    assert(
      words.filter(w => w.length === length).length >= minimum,
      'Too few ' + length + '-letter words in pack ' + pack,
    )
  }
}

// Independent small-board oracle. Add words in source order, using the
// player-facing rules, instead of filling the most constrained slots first.
function endings(level: Level) {
  const board: Placement[] = []
  const results: Placement[][] = []
  function fill() {
    const i = board.length
    if (i === level.words.length) {
      assert(analyze(level, board).won, level.title)
      results.push(board.slice())
      return
    }
    for (const to of slotsFor(level, i)) {
      if (!canPlace(level, board, i, to)) continue
      board.push(to)
      fill()
      board.pop()
    }
  }
  fill()
  return results
}

function check(level: Level) {
  const { words, start, title } = level
  const result = difficulty(level)
  const goals = endings(level)
  assert(result.score >= 0 && result.score <= 100, title)
  assert.equal(result.solutions, goals.length, title)
  assert.equal(result.moves, result.route.length, title)
  let board = start
  for (const move of result.route) {
    const after = applyMove(level, board, move)
    assert(after, title)
    board = after
  }
  assert(analyze(level, board).won, title)
  const held = start.map((p, i) => slotsFor(level, i).some(q => samePlacement(p, q)))
  let traps = 0,
    subtle = 0
  for (const [i, yes] of held.entries()) {
    if (yes) continue
    for (const { to } of slotMoves(level, start, i)) {
      if (goals.some(goal => samePlacement(to, goal[i]))) continue
      traps++
      const after = start.with(i, to)
      if (held.every((seated, j) => seated || j === i || slotMoves(level, after, j).length)) subtle++
    }
  }
  assert.equal(result.traps, traps, title)
  assert.equal(result.subtle, subtle, title)
  // No language, title, reveal or original word order may leak into scoring.
  const translated = words.map(w => Array.from(w, c => String.fromCharCode(c.charCodeAt(0) + 256)).join(''))
  const reversed = difficulty({
    ...level,
    title: '',
    line: '',
    words: translated.reverse(),
    start: start.toReversed(),
    solution: level.solution.toReversed(),
    fixed: level.fixed.map(i => words.length - 1 - i),
  })
  assert.equal(reversed.score, result.score, title)
  return result
}

const crossed: Level = {
  title: 'Seven equal lengths',
  line: '',
  words: 'CAT TIP PEN SUN SKY BAY ROB'.split(' '),
  ...layout('A1H E1H A9H E9H A3H I3V I7V', 'A5H C5V C7H E5V E5H G3V E3H'),
}
const hard = check(crossed)
assert.equal(hard.solutions, 1)
assert.equal(hard.traps, 42)
assert(hard.rounds >= 3 && hard.decisions >= 2)
assert(hard.score >= 70)
const easier = check({ ...crossed, start: crossed.start.with(4, crossed.solution[4]), fixed: [4] })
assert(easier.score < hard.score && easier.traps < hard.traps)

const trade = check({
  title: 'Swap in place',
  line: '',
  words: 'REACH BEACH TEN SPARE'.split(' '),
  ...layout('C6H F3V I7V A1V', 'F3V C6H D5V C3H'),
})
assert.deepEqual([trade.moves, trade.swaps, trade.blockers, trade.parks], [3, 1, 2, 0])
const cycle = check({
  title: 'Parking required',
  line: '',
  words: ['ABCT', 'DCCRL'],
  ...layout('C2V A4H', 'A4H C3V'),
})
assert.deepEqual([cycle.moves, cycle.swaps, cycle.parks], [3, 0, 1])
assert.equal(difficulty({ ...crossed, start: crossed.start.with(0, crossed.start[1]) }).score, -1)
assert.throws(() => difficulty({ ...crossed, fog: true }), /classic/)

function report(title: string, levels: Level[], size: number) {
  const metrics = levels.map(check)
  const means: number[] = []
  for (let i = 0; i < metrics.length; i += size) {
    const chapter = metrics.slice(i, i + size)
    means.push(chapter.reduce((sum, m) => sum + m.score, 0) / chapter.length)
  }
  console.log(
    title,
    levels.length,
    'verified routes · mean scores per chapter or week',
    means.map(m => m.toFixed(1)).join(' '),
  )
  if (process.argv.includes('--detail'))
    console.table(metrics.map(({ route: _route, ...m }, i) => ({ title: levels[i].title, ...m })))
  return { means, scores: metrics.map(m => m.score) }
}
report('Wordtide', story, 8)
const reports = new Map(
  books.map(book => [book.id, report(book.title, bookLevels(book), book.chapters[0].pages.length)]),
)
// Both translations start gently and end on their hardest chapter. The
// climb between is uneven, because no word opens in the wrong place just
// to make a puzzle harder.
const en = reports.get('genesis')!
const pt = reports.get('genesis-pt')!
for (const { means } of [en, pt])
  assert(
    Math.min(...means) === means[0] && Math.max(...means) === means[5] && means[5] > means[0] * 1.8,
    'Expected a gentle start and a hard finish',
  )
for (const [i, mean] of en.means.entries())
  assert(Math.abs(mean - pt.means[i]) <= 5, 'Translation gap in chapter ' + (i + 1))
const gaps = en.scores.map((s, i) => Math.abs(s - pt.scores[i]))
const gap = gaps.reduce((a, b) => a + b, 0) / gaps.length
assert(gap <= 7, 'Translation gap ' + gap + ', ' + Math.max(...gaps))
report(
  'Daily',
  days.map(d => d.level),
  7,
)
