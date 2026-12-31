import assert from 'node:assert/strict'
import { cellsOf, COLUMNS, ROWS } from '../src/still/engine.ts'
import {
  blank,
  crossings,
  finished,
  known,
  type Letters,
  put,
  right,
  rub,
  sceneOf,
  settled,
  written,
} from '../src/still/ink.ts'

const write = (card: (typeof written)[number], letters: Letters, slot: number, word: string) =>
  [...word].reduce<Letters>((now, letter, i) => put(card, now, slot, i, letter), letters)

for (const card of written) {
  // Walk everything a player can do using only the clues they can read.
  // The sea and wind may move slots, but never off the page or into a
  // disagreement that no amount of writing could mend.
  const start = blank(card)
  const seen = new Map<string, Letters>([[start.join('|'), start]])
  let ends = 0
  for (const letters of seen.values()) {
    const { world } = sceneOf(card, letters)
    world.places.forEach((place, slot) => {
      const end = place.down ? place.row + place.size : place.col + place.size
      assert(
        place.row >= 0 && place.col >= 0 && end <= (place.down ? ROWS : COLUMNS),
        card.title + ' stays on the page',
      )
      if (!place.open || !settled(card, letters, slot)) return
      cellsOf(place).forEach((_, i) => {
        for (const cross of crossings(world, slot, i))
          assert.equal(letters[cross.slot][cross.index], letters[slot][i], card.title + ' agrees with itself')
      })
    })
    if (finished(card, letters)) {
      ends++
      assert.deepEqual(
        letters,
        card.answers.map(all => all[0]),
        card.title + ' has one finish',
      )
      continue
    }
    const next: Letters[] = []
    card.slots.forEach((_, slot) => {
      if (!world.places[slot].open) return
      if (known(card, world, letters, slot))
        for (const word of card.answers[slot]) if (letters[slot] !== word) next.push(write(card, letters, slot, word))
    })
    card.slots.forEach((_, slot) => {
      if (right(card, letters, slot)) next.push(rub(card, letters, slot))
    })
    for (const after of next) if (!seen.has(after.join('|'))) seen.set(after.join('|'), after)
  }
  assert.equal(ends, 1, card.title + ' can be finished from its clues alone')
  card.answers.forEach((all, i) => all.forEach(word => assert.equal(word.length, card.slots[i].size)))
  const hidden = card.clues.filter(clue => clue.needs).length
  console.log(`${card.title}: ${card.slots.length} words, ${hidden} hidden clues, ${seen.size} states walked`)
}
