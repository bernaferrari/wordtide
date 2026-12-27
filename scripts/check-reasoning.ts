import assert from 'node:assert/strict'
import { books } from '../src/books/catalog.ts'
import { bookLevels } from '../src/books/index.ts'
import { clueFor } from '../src/game/clues.ts'
import { days } from '../src/game/daily.ts'
import { closestReading, getHint } from '../src/game/hints.ts'
import { directorsCut, otherReadings, story } from '../src/game/levels.ts'
import { sameCell } from '../src/game/movement.ts'
import { anotherLine, openingQuestions } from '../src/game/opening.ts'
import { placed } from '../src/game/pieces.ts'
import { analyze, canPlace, cells, samePlacement, slotMoves, slotsFor } from '../src/game/rules.ts'
import type { Level, Pos } from '../src/game/types.ts'
import { deductions } from './deduction.ts'
import { chapterReview, storyGraph } from './story-graph.ts'

let routes = 0
let steps = 0
let bridges = 0

// A highlight must refer to letters the player can see *now*. Those exact
// letters must meet in the reading suggested by the placement preview.
function follow(level: Level, pt: boolean, board = level.start) {
  const { title, words } = level
  const fresh = board === level.start
  routes++
  for (let n = 0; !analyze(level, board).won; n++) {
    assert(n < 2 * words.length, title + ' hints did not finish')
    const move = getHint(level, board)
    assert(move && canPlace(level, board, move.index, move.to), title)
    const { index, to } = move
    const { question, focus } = clueFor(level, board, move, pt)
    assert.match(question, /\?$/, title)
    assert.doesNotMatch(question + focus.text, /undefined|null/, title)
    assert.equal(focus.index, index, title)
    assert(!focus.outline && focus.text.includes(words[index]), title)
    const here = cells(words[index], board[index])
    assert(
      here.some(p => sameCell(p, focus.start)),
      title,
    )
    if (focus.whole) {
      assert(!focus.end && !focus.also, title)
    } else {
      const target = closestReading(level, board)!
      assert(samePlacement(target[index], to), title)
      const there = cells(words[index], to)
      function pair(a: Pos, b: Pos) {
        const k = here.findIndex(c => sameCell(c, a))
        assert(k >= 0 && !sameCell(a, b), title)
        assert(
          words.some((word, j) => {
            if (j === index) return false
            const m = cells(word, board[j]).findIndex(c => sameCell(c, b))
            return m >= 0 && words[index][k] === word[m] && sameCell(there[k], cells(word, target[j])[m])
          }),
          title + ' highlighted a false crossing',
        )
      }
      assert(focus.end, title)
      pair(focus.start, focus.end)
      if (focus.also) {
        assert.equal(focus.also.length, 2)
        assert(!sameCell(focus.start, focus.also[0]), title)
        pair(focus.also[0], focus.also[1])
        bridges++
      }
    }
    board = placed(level, board, index, to)
    steps++
  }
  assert.equal(getHint(level, board), null, title)
  // Replaying an undiscovered reading should lead there from a fresh deal.
  // Once the player chooses a slot, any valid ending is welcome.
  if (fresh) assert.deepEqual(board, level.solution, title)
}

function check(level: Level, pt = false) {
  const { title, words, start, solution } = level
  const graph = storyGraph(level)
  const { decisions, depth, recovery } = graph.decisions()
  assert(graph.solutions && graph.loose > 0 && graph.loose <= words.length + 1, title)
  assert(
    [decisions, depth, recovery].every(n => Number.isInteger(n) && n >= 0),
    title,
  )
  assert(decisions <= graph.loose && depth <= words.length && recovery <= words.length, title)
  assert.equal(depth > 0, graph.falseStarts > 0, title)
  assert.equal(depth > 1, graph.subtle > 0, title)

  // Respect seated words whenever a legal finish can keep all of them.
  // Even a pair elimination must leave *every* compatible ending intact.
  const marks = deductions(level, graph.finishes)
  const seated = start.map((p, i) => slotsFor(level, i).some(s => samePlacement(p, s)))
  const compatible = graph.finishes.filter(goal => goal.every((p, i) => !seated[i] || samePlacement(p, start[i])))
  assert.equal(marks.keep, compatible.length > 0, title)
  for (const goal of compatible.length ? compatible : graph.finishes) {
    assert(analyze(level, goal).won, title)
    for (const [i, p] of goal.entries()) {
      const slot = solution.findIndex(q => samePlacement(q, p))
      assert(marks.candidates[slot].includes(i), title + ' wrongly ruled out ' + words[i])
    }
  }
  follow(level, pt)
  // A plausible mistake is exactly when someone might reach for help.
  for (const i of words.keys()) {
    for (const { to } of slotMoves(level, start, i)) follow(level, pt, placed(level, start, i, to))
  }
}

for (const [i, level] of story.entries()) {
  check(level)
  const question = openingQuestions[level.title]
  assert(question?.endsWith('?'), level.title)
  assert.equal(!!anotherLine[level.title], !!otherReadings[i], level.title)
  for (const word of (question + ' ' + (anotherLine[level.title] ?? '')).match(/[A-Z]{2,}/g) ?? [])
    assert(level.words.includes(word), level.title + ' clue mentions ' + word)
}
for (const level of directorsCut) follow(level, false)
for (const level of otherReadings) if (level) follow(level, false)
for (const book of books) for (const level of bookLevels(book)) check(level, book.language === 'pt-BR')
for (const pages of [story, ...books.map(bookLevels)]) {
  for (const [id, page] of pages.entries()) {
    assert(page.tones && page.tones.length === page.words.length)
    assert(page.tones.every(t => t >= 0 && t < 8))
    assert.equal(new Set(page.tones).size, page.words.length, page.title)
    if (id % 8 === 0) continue
    const previous = pages[id - 1]
    for (const [i, word] of page.words.entries()) {
      const j = previous.words.indexOf(word)
      if (j !== -1) assert.equal(page.tones[i], previous.tones?.[j], word)
    }
  }
}
for (const { level, reverse } of days) {
  check(level)
  if (reverse) follow(reverse, false)
}

const rows = chapterReview(story)
assert(rows.every(row => row.density >= 0 && row.density <= 1))
assert(rows.slice(0, 3).every(row => !row.decisions))
assert(rows.slice(0, 8).every(row => row.depth <= 1 && row.decisions <= 1))
assert(rows[3].revisit && !rows[3].park && rows[5].solutions === 2)
assert(rows[7].decisions && !rows[8].decisions)
assert(rows[28].moves === 1 && !rows[28].decisions && rows[29].park)
assert.notEqual(rows[29].similar, 4, 'Parking a word is different from simply turning one')
assert(rows[40].pairs > 0 && rows[40].solutions > 1)
assert(rows.slice(-2).every(row => row.depth >= 2 && row.forced >= 2))
assert(bridges > 0)
console.log(
  `Verified deductions and ${steps} clues across ${routes} hint paths, including ${bridges} double crossings.`,
)
