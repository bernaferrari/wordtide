// A crossword laid over a living place. The state is only which word sits
// where; the sea, the wind and the hour all follow from it. Lift a word and
// whatever it did is undone, so there is nothing to get stuck in.

export const COLUMNS = 7
export const ROWS = 8
export const GUST = 2

/** What carries a slot around: it can float, be blown sideways, or both. */
export type Ride = 'water' | 'wind' | 'both'
/** Some slots can only be found at night, once the sea covers them, or in a wind. */
export type Only = 'night' | 'deep' | 'wind'

export type Slot = { row: number; col: number; down?: boolean; size: number; ride?: Ride; only?: Only }
export type Board = { words: string[]; slots: Slot[]; sea: number; answer: number[] }
/** The slot each word sits in, or -1 while it waits on the shore. */
export type Seats = readonly number[]
export type Place = { row: number; col: number; down: boolean; size: number; open: boolean }
export type Hour = 'dawn' | 'day' | 'dusk' | 'night'

export type World = {
  /** The first row under water. */
  level: number
  wind: -1 | 0 | 1
  hour: Hour
  places: Place[]
  /** Cells, as row * COLUMNS + column, where two words want different letters. */
  clashes: Set<number>
  settled: number
  done: boolean
}

export const cellsOf = (place: { row: number; col: number; down?: boolean; size: number }) =>
  Array.from({ length: place.size }, (_, i) =>
    place.down ? (place.row + i) * COLUMNS + place.col : place.row * COLUMNS + place.col + i,
  )

const floats = (slot: Slot) => slot.ride === 'water' || slot.ride === 'both'
const drifts = (slot: Slot) => slot.ride === 'wind' || slot.ride === 'both'

export function windFrom(slot: Slot): -1 | 1 {
  const middle = slot.col + (slot.down ? 0 : (slot.size - 1) / 2)
  return middle < (COLUMNS - 1) / 2 ? 1 : -1
}

export function worldOf(board: Board, seats: Seats): World {
  const slotOf = (word: string) => board.slots[seats[board.words.indexOf(word)] ?? -1]

  // A tide cannot float on itself, nor a wind blow itself along.
  const tide = slotOf('TIDE')
  const level = tide && !floats(tide) ? tide.row : board.sea
  const gale = slotOf('WIND')
  const wind = gale && !drifts(gale) ? windFrom(gale) : 0

  const places = board.slots.map(slot => ({
    row: slot.row + (floats(slot) ? level - board.sea : 0),
    col: slot.col + (drifts(slot) ? wind * GUST : 0),
    down: !!slot.down,
    size: slot.size,
    open: true,
  }))

  const sunSeat = seats[board.words.indexOf('SUN')] ?? -1
  let hour: Hour = 'dawn'
  if (sunSeat >= 0) {
    const sun = places[sunSeat]
    const foot = sun.row + (sun.down ? sun.size - 1 : 0)
    hour = sun.row >= level ? 'night' : foot >= level - 1 ? 'dusk' : 'day'
  }

  // The hour can also be written down outright.
  if (slotOf('NIGHT')) hour = 'night'
  if (slotOf('LIGHT')) hour = 'day'

  places.forEach((place, i) => {
    const only = board.slots[i].only
    if (only === 'night') place.open = hour === 'night'
    if (only === 'wind') place.open = wind !== 0
    if (only === 'deep') place.open = place.row >= level
  })

  const letters = new Map<number, string>()
  const clashes = new Set<number>()
  let settled = 0
  seats.forEach((seat, word) => {
    if (seat < 0 || !places[seat].open) return
    settled++
    cellsOf(places[seat]).forEach((cell, i) => {
      const letter = board.words[word][i]
      if (letters.has(cell) && letters.get(cell) !== letter) clashes.add(cell)
      letters.set(cell, letter)
    })
  })
  return { level, wind, hour, places, clashes, settled, done: settled === board.words.length && !clashes.size }
}

/** Set a word down. A word already there goes to where this one came from, if it fits. */
export function seat(board: Board, seats: Seats, word: number, slot: number): number[] {
  const next = [...seats]
  const from = next[word]
  const sitting = next.indexOf(slot)
  if (slot >= 0 && board.slots[slot].size !== board.words[word].length) return next
  if (slot >= 0 && sitting >= 0 && sitting !== word) next[sitting] = from
  next[word] = slot
  return next
}

/** Every finished arrangement. Boards are small enough to look at all of them. */
export function solutions(board: Board, limit = 2) {
  const found: number[][] = []
  const seats = board.words.map(() => -1)
  const used = board.slots.map(() => false)
  const place = (word: number) => {
    if (found.length >= limit) return
    if (word === board.words.length) {
      if (worldOf(board, seats).done) found.push([...seats])
      return
    }
    board.slots.forEach((slot, i) => {
      if (used[i] || slot.size !== board.words[word].length) return
      used[i] = true
      seats[word] = i
      place(word + 1)
      seats[word] = -1
      used[i] = false
    })
  }
  place(0)
  return found
}
