import assert from 'node:assert/strict'
import { postcards } from '../src/still/boards.ts'
import { cellsOf, COLUMNS, ROWS, seat, solutions, worldOf } from '../src/still/engine.ts'

for (const [i, card] of postcards.entries()) {
  const name = i + 1 + ' ' + card.title
  assert(worldOf(card, card.answer).done, name + ' is finished by its answer')
  assert.deepEqual(solutions(card, 3), [card.answer], name + ' has one finish')

  // Try every arrangement of the words that change the place. Nothing may
  // leave the page, or lie along another slot, in any weather.
  const movers = card.words.flatMap((word, w) => (['TIDE', 'WIND', 'SUN'].includes(word) ? [w] : []))
  const visit = (at: number, seats: number[]) => {
    if (at < movers.length) {
      visit(at + 1, seats)
      card.slots.forEach((slot, s) => {
        if (slot.size === card.words[movers[at]].length && !seats.includes(s))
          visit(at + 1, seat(card, seats, movers[at], s))
      })
      return
    }
    const lines = [new Set<number>(), new Set<number>()]
    for (const place of worldOf(card, seats).places) {
      const end = place.down ? place.row + place.size : place.col + place.size
      assert(
        place.row >= 0 && place.col >= 0 && end <= (place.down ? ROWS : COLUMNS),
        name + ' keeps its slots on the page',
      )
      for (const cell of cellsOf(place)) {
        const line = lines[place.down ? 1 : 0]
        assert(!line.has(cell), name + ' keeps its slots apart')
        line.add(cell)
      }
    }
  }
  visit(
    0,
    card.words.map(() => -1),
  )

  // Lifting a word undoes it: the state really is only where the words are.
  const lifted = seat(card, card.answer, 0, -1)
  assert.deepEqual(worldOf(card, seat(card, lifted, 0, card.answer[0])), worldOf(card, card.answer))
}
console.log(postcards.length + ' postcards: one finish each, sound in all weather.')
