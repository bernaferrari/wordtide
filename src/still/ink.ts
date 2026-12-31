// Postcards you write on. Nothing here is a verdict: a word that belongs
// simply takes, and the place it names begins to change.
import type { Family, Land, Postcard } from './boards.ts'
import { cellsOf, type Slot, type World, worldOf } from './engine.ts'

/** What has to be true of the world before a clue can be read. */
export type Needs = 'day' | 'night' | 'deep' | (string & {})
export type Clue = {
  text: string
  needs?: Needs
  /** Said in place of a clue that can't be read yet. */
  away?: string
  /** Where the clue is lettered into the picture, in cells, and how it breaks. */
  spot?: { row: number; col: number; lines: string[] }
}
export type Written = {
  title: string
  family: Family
  land: Land
  sea: number
  slots: Slot[]
  /** A slot may honestly have more than one answer. The first is the one that lasts. */
  answers: string[][]
  clues: Clue[]
}
export type Letters = readonly string[]
type Cell = { slot: number; index: number }

export const blank = (card: Written): string[] => card.slots.map(slot => ' '.repeat(slot.size))
const swap = (text: string, index: number, letter: string) => text.slice(0, index) + letter + text.slice(index + 1)

/** The same board as the scene understands it: which word sits in which slot. */
export function sceneOf(card: Written, letters: Letters) {
  const words = card.answers.flat()
  const seats = words.map(word => card.answers.findIndex((all, i) => all.includes(word) && letters[i] === word))
  const board: Postcard = {
    ...card,
    line: '',
    words,
    answer: words.map(w => card.answers.findIndex(all => all[0] === w)),
  }
  return { board, seats, world: worldOf(board, seats) }
}

export const right = (card: Written, letters: Letters, slot: number) => card.answers[slot].includes(letters[slot])
export const settled = (card: Written, letters: Letters, slot: number) =>
  card.answers[slot].length === 1 && right(card, letters, slot)

export function crossings(world: World, slot: number, index: number): Cell[] {
  const cell = cellsOf(world.places[slot])[index]
  return world.places.flatMap((place, other) => {
    const at = other === slot || !place.open ? -1 : cellsOf(place).indexOf(cell)
    return at < 0 ? [] : [{ slot: other, index: at }]
  })
}

/** A letter that a finished word is holding in place. */
export const held = (card: Written, world: World, letters: Letters, slot: number, index: number) =>
  crossings(world, slot, index).some(cross => settled(card, letters, cross.slot))

export function known(card: Written, world: World, letters: Letters, slot: number) {
  const { needs, spot } = card.clues[slot]
  if (!needs) return true
  if (needs === 'night') return world.hour === 'night'
  if (needs === 'day') return world.hour === 'day' || world.hour === 'dusk'
  if (needs === 'deep') return !!spot && spot.row >= world.level
  return card.answers.some((all, i) => all.includes(needs) && letters[i] === needs)
}

/** After the world moves, words that now cross have to share their letters. */
function settle(card: Written, letters: string[]) {
  for (let turn = 0; turn < 12; turn++) {
    const { world } = sceneOf(card, letters)
    let moved = false
    for (let slot = 0; slot < card.slots.length && !moved; slot++) {
      if (!world.places[slot].open) continue
      for (let index = 0; index < card.slots[slot].size && !moved; index++) {
        const letter = letters[slot][index]
        if (letter === ' ') continue
        for (const cross of crossings(world, slot, index)) {
          if (letters[cross.slot][cross.index] === letter || settled(card, letters, cross.slot)) continue
          letters[cross.slot] = swap(letters[cross.slot], cross.index, letter)
          moved = true
        }
      }
    }
    if (!moved) break
  }
  return letters
}

function set(card: Written, letters: Letters, slot: number, index: number, letter: string) {
  const { world } = sceneOf(card, letters)
  if (held(card, world, letters, slot, index)) return [...letters]
  const next = [...letters]
  next[slot] = swap(next[slot], index, letter)
  for (const cross of crossings(world, slot, index)) next[cross.slot] = swap(next[cross.slot], cross.index, letter)
  return next
}

export function put(card: Written, letters: Letters, slot: number, index: number, letter: string) {
  if (settled(card, letters, slot)) return [...letters]
  return settle(card, set(card, letters, slot, index, letter))
}

/** Rub a whole word out, leaving the letters other words are using. */
export function rub(card: Written, letters: Letters, slot: number) {
  let next = [...letters]
  const { world } = sceneOf(card, letters)
  for (let index = 0; index < card.slots[slot].size; index++) {
    if (held(card, world, letters, slot, index)) continue
    next[slot] = swap(next[slot], index, ' ')
    for (const cross of crossings(world, slot, index)) next[cross.slot] = swap(next[cross.slot], cross.index, ' ')
  }
  next = settle(card, next)
  return next
}

/** One letter of help, in the first place that needs it. */
export function help(card: Written, letters: Letters, slot: number) {
  const { world } = sceneOf(card, letters)
  const fixed = (index: number) => held(card, world, letters, slot, index)
  const word =
    card.answers[slot].find(answer => [...answer].every((c, i) => !fixed(i) || letters[slot][i] === c)) ??
    card.answers[slot][0]
  const index = [...word].findIndex((c, i) => !fixed(i) && letters[slot][i] !== c)
  return index < 0 ? undefined : { letters: put(card, letters, slot, index, word[index]), index }
}

export function finished(card: Written, letters: Letters) {
  const { world } = sceneOf(card, letters)
  return card.slots.every((slot, i) => {
    if (!world.places[i].open || !right(card, letters, i)) return false
    return Array.from({ length: slot.size }, (_, k) => k).every(k =>
      crossings(world, i, k).every(cross => letters[cross.slot][cross.index] === letters[i][k]),
    )
  })
}

export const written: Written[] = [
  {
    title: 'Rising Water',
    family: 'mint',
    land: 'peaks',
    sea: 6,
    slots: [
      { row: 3, col: 1, size: 4, down: true },
      { row: 5, col: 3, size: 4, ride: 'water' },
      { row: 0, col: 4, size: 5, down: true },
      { row: 6, col: 0, size: 4 },
      { row: 0, col: 4, size: 3 },
      { row: 4, col: 1, size: 4 },
    ],
    answers: [['TIDE'], ['BOAT'], ['STONE'], ['REEF'], ['SUN'], ['ISLE']],
    clues: [
      { text: 'It follows the moon all day.' },
      { text: 'It has a bow, but no arrows.' },
      { text: 'It can skip, but it can’t swim.' },
      {
        text: 'Ships avoid it. Fish can’t stay away.',
        needs: 'deep',
        away: 'This clue is somewhere under the sea.',
        spot: { row: 5.15, col: 4.2, lines: ['Ships avoid it.', 'Fish can’t', 'stay away.'] },
      },
      { text: 'You can’t look it in the eye.' },
      {
        text: 'Completely surrounded, and quite happy about it.',
        needs: 'day',
        away: 'Too dim to read. This one needs daylight.',
        spot: { row: 0.55, col: 0.1, lines: ['Completely', 'surrounded,', 'and quite happy', 'about it.'] },
      },
    ],
  },
  {
    title: 'Last Light',
    family: 'rose',
    land: 'dunes',
    sea: 7,
    slots: [
      { row: 3, col: 0, size: 3, down: true },
      { row: 1, col: 2, size: 6, down: true },
      { row: 3, col: 5, size: 4, down: true },
      { row: 3, col: 0, size: 4 },
      { row: 6, col: 2, size: 4 },
      { row: 1, col: 2, size: 4 },
    ],
    answers: [['SUN'], ['SHADOW'], ['TIDE'], ['STAR'], ['WAVE'], ['SAND']],
    clues: [
      { text: 'Never late for work, and never seen at night.' },
      {
        text: 'It follows you until the light goes out.',
        needs: 'day',
        away: 'Too dim to read. This one needs daylight.',
        spot: { row: 0.2, col: 1.9, lines: ['It follows you until', 'the light goes out.'] },
      },
      { text: 'Twice a day it comes in without knocking.' },
      {
        text: 'It may be long gone. You can still see it.',
        needs: 'night',
        away: 'This one only comes out after dark.',
        spot: { row: 0.2, col: 1.9, lines: ['It may be long gone.', 'You can still see it.'] },
      },
      { text: 'Hello and goodbye, without a word.' },
      {
        text: 'Every castle here is made of it.',
        needs: 'WAVE',
        away: 'This clue is still out at sea.',
        spot: { row: 7.15, col: 2.0, lines: ['Every castle here', 'is made of it.'] },
      },
    ],
  },
  {
    title: 'Day for Night',
    family: 'lilac',
    land: 'peaks',
    sea: 5,
    slots: [
      { row: 6, col: 0, size: 5 },
      { row: 4, col: 3, size: 4, down: true },
      { row: 4, col: 0, size: 4, down: true },
      { row: 4, col: 2, size: 5 },
      { row: 1, col: 4, size: 4, down: true },
      { row: 1, col: 0, size: 4, ride: 'wind', only: 'wind' },
    ],
    answers: [['NIGHT', 'LIGHT'], ['ECHO'], ['WIND'], ['REEDS'], ['TREE'], ['KITE']],
    clues: [
      { text: 'Half of every day.' },
      { text: 'It always lets you speak first.' },
      {
        text: 'Everyone has felt it. Nobody has seen it.',
        needs: 'day',
        away: 'Too dark to read. This one needs daylight.',
        spot: { row: 2.35, col: 0.1, lines: ['Everyone has felt it.', 'Nobody has', 'seen it.'] },
      },
      { text: 'They bow to the breeze and never break.' },
      {
        text: 'Its bark has never woken anyone.',
        needs: 'night',
        away: 'This one only comes out after dark.',
        spot: { row: 2.3, col: 5.2, lines: ['Its bark', 'has never', 'woken', 'anyone.'] },
      },
      { text: 'It only climbs while you hold it back.' },
    ],
  },
]
