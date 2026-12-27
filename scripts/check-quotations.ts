import assert from 'node:assert/strict'
import { books } from '../src/books/catalog.ts'
import { pt } from '../src/books/copy.ts'
import { week } from '../src/game/daily.ts'
import { otherReadings, story } from '../src/game/levels.ts'

// Check the combined offline edition. Count each passage on every level
// where it appears and count verbatim puzzle reveals again. Exclude code,
// user puzzles, legal notices and visual assets from the word count.
const words = (strings: (string | undefined)[]) => strings.join(' ').match(/\p{L}+/gu)?.length ?? 0
const total = words([
  ...Object.entries(pt).flat(),
  ...story.flatMap(level => [level.title, level.line]),
  ...otherReadings.map(level => level?.line),
  ...week.flatMap(day => [day.level.title, day.level.line, day.nudge, day.reverse?.line]),
  ...books.flatMap(book =>
    book.chapters.flatMap(chapter =>
      chapter.pages.flatMap(([title, line, , reference, verse, reflection]) => [
        title,
        line,
        reference,
        verse,
        reflection,
      ]),
    ),
  ),
])
for (const [id, edition, limit, fraction] of [
  ['genesis-pt', 'NAA', 500, 0.25],
  ['genesis', 'CSB', 1000, 0.5],
] as const) {
  const book = books.find(book => book.id === id)
  assert(book, 'Missing collection ' + id)
  const pages = book.chapters.flatMap(c => c.pages)
  const quoted = pages.flatMap(([, line, , , verse]) => {
    assert(verse && verse.includes(line), 'Missing verbatim quotation in ' + edition)
    return [verse, line]
  })
  assert(quoted.length <= limit, edition + ' quotation count exceeds ' + limit)
  const share = words(quoted) / total
  assert(share < fraction, edition + ' quotations need review before distribution')
  console.log(edition, quoted.length, 'quotations including repeats,', (share * 100).toFixed(1) + '% of counted words')
}
