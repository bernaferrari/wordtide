import assert from 'node:assert/strict'
import { orders } from '../src/voyage/orders.ts'
import { riddles } from '../src/voyage/riddles.ts'

function permutations(cards: number[]): number[][] {
  if (!cards.length) return [[]]
  return cards.flatMap(card => permutations(cards.filter(other => other !== card)).map(rest => [card, ...rest]))
}

const sizes = [4, 4, 5, 5, 6, 6]
assert.equal(orders.length, sizes.length)
let permutationsChecked = 0
let cluesChecked = 0
for (const [sea, { cards, clues, answer }] of orders.entries()) {
  const label = `Sea ${sea + 1}`
  assert.equal(cards.length, sizes[sea], label)
  assert.equal(new Set(cards).size, cards.length, `${label} repeats a stamp`)
  assert.deepEqual(cards.toSorted(), answer.toSorted(), `${label} has mismatched stamps`)
  assert.notDeepEqual(cards, answer, `${label} starts solved`)
  for (const id of cards) {
    assert.ok(Number.isInteger(id) && riddles[id] && Math.floor(id / 10) === sea, `${label} has invalid stamp ${id}`)
  }
  const candidates = permutations(cards)
  permutationsChecked += candidates.length
  const solutions = candidates.filter(order => clues.every(clue => clue.test(order)))
  assert.deepEqual(solutions, [answer], `${label} needs exactly one solution matching its answer`)
  for (const [index, clue] of clues.entries()) {
    const name = `${label} clue ${index + 1}`
    assert.ok(clue.en.trim() && clue.pt.trim(), `${name} is missing a translation`)
    // A witness is an arrangement that fails this clue alone.
    const witness = candidates.some(order => clues.every((other, i) => other.test(order) === (i !== index)))
    assert.ok(witness, `${name} is redundant`)
    cluesChecked++
  }
}
console.log(
  `Stamp orders: ${orders.length} unique solutions, ${permutationsChecked} permutations, ${cluesChecked} essential clues.`,
)
