import assert from 'node:assert/strict'

// These deals preserve the deliberate obstructions and alternative finishes
// in chapters 2–6. Coordinates follow the story's start / solution format.
export const bibleBoards = new Map([
  [
    'genesis',
    [
      null,
      [
        // The Olive Leaf
        ['B1H A5V I4V', 'C3H C8H F3V'],
        ['C9H I3V G3V C1H', 'D4V B4H G3V C6H'],
        ['C1H D4V C9H', 'C5H G3V D4V'],
        ['C1H E3V D9H A3V', 'B5H E3V E3H C4V'],
        ['C1H I3V A5V D9H', 'D7H D3V G3V B4H'],
        ['A5V I1V C9H C1H', 'E2V H4V B4H D7H'],
        ['C6H I4V A3V', 'F3V D3H C6H'],
        ['B1H D9H I3V A3V', 'B5H G3V E2V C4V'],
      ],
      [
        // Through the Sea
        ['C9H C1H I3V', 'C4V C6H G3V'],
        ['A3V D3H C1H C9H', 'D7H C5H D3H D3V'],
        ['D3V C9H C1H I3V', 'D3V D7H C4H G4V'],
        ['C1H I3V C9H A3V', 'C7H C4V C4H G3V'],
        ['C1H G7H C5H C9H', 'D3H C7H E3V C5H'],
        ['I4V C9H D1H A1V', 'C3V B6H E3H G3V'],
        ['C1H I1V C9H A5V', 'B4H E4V H3V D7H'],
        ['C1H D9H A3V I5V', 'E4H C3V G3V C6H'],
      ],
      [
        // Psalm 23
        ['C9H E3V A5V B1H', 'C3V E3V E7H B4H'],
        ['A2V E9H C1H D3H', 'H2V B7H D5H E5V'],
        ['I5V B9H A1V C1H', 'D4H H2V B7H B2V'],
        ['F3H B9H D1H A7H I5V', 'H6V D6H A4H E2V A3V'],
        ['A5V F2H F8H B2H', 'C4V B4H E5H E3V'],
        ['I2V G4V E2V A2V', 'C4V E2V G4V B5H'],
        ['B9H D1H A1V I5V A6H', 'A7H C4H C2V G2V E4V'],
        ['A7H I6V B5H G5V B9H F1V', 'A4H F4H D1V F6V B9H F1V'],
      ],
      [
        // A Great Calm
        ['B4H B6V F2H D9H B1H', 'B4H F4V C2V H4V E6H'],
        ['G4V D9H C1H I3V', 'B4H E4V G4V D6H'],
        ['C1H B9H I1V A7H A1V', 'D6H B2V E3V G5V B4H'],
        ['C1H C9H A1V I6V I1V', 'E3V D6H H4V B4H B4V'],
        ['F4V I2V D1H C2V A9H', 'C2V E6H B4H F4V E8H'],
        ['B1H C9H I6V G7V A2V', 'B4H E4V B4V D7H H3V'],
        ['C9H I6V C1H A1V I1V', 'D7H B4V H3V B4H E2V'],
        ['A3H C1H D9H A8H I3V', 'E4H B6H E4V B5V G4V'],
      ],
      [
        // The Emmaus Road
        ['I4V E9H A1H A6V F4V', 'B3V G2V D3H D5V B7H'],
        ['H2V C1H C9H A3H', 'E5H B7H E4V H2V'],
        ['A7V B1H A3H D9H I5V', 'G2V E4V B6H E4H C5V'],
        ['A2V C3H B1H E7H B9H', 'C4V I2V G2V E4H A6H'],
        ['B1H B3H G4V B8H I4V', 'C5H B8H B3H G4V E3V'],
        ['I7V I2V C1H A1V C3H C9H', 'D5V G4V D6H A7H F4H B3V'],
        ['A9H I1V A4V B1H I7V E3V G2V G6V', 'A2H H3V A4V C2V F5H F5V D8H A4H'],
        ['E1H A1V I2V I7V A6V C1V C9H', 'D3H D2V B5H G6H B5V E7H G3V'],
      ],
    ],
  ],
  [
    'genesis-pt',
    [
      null,
      [
        // A folha de oliveira
        ['C1H C9H A3V', 'C6H F3V C3V'],
        ['E7H C1H C9H I2V', 'E7H B4H F3V C3V'],
        ['D4V C1H D9H', 'G4V C5H D4V'],
        ['C1H C9H A3V', 'C3H C7H D3V'],
        ['A3V D9H I2V D1H', 'D3V G5V D7H C4H'],
        ['I2V C9H A1V E6H', 'D4V B7H C2H F2V'],
        ['E4V C1H C9H', 'D6H C4H E4V'],
        ['A4V I3V E1H C9H', 'D3V H5V B3H D6H'],
      ],
      [
        // Pelo mar
        ['D9H I3V B1H', 'D4V F4V B5H'],
        ['D1H B9H A2V C4H', 'D8H B6H C4H D2V'],
        ['F9H B1H A9H B4H', 'E6H E3V B7H B4H'],
        ['D9H B1H A5V I1V', 'C3V B4H C7H G3V'],
        ['I4V B5H A8H A1H', 'B5H D3V D7H D3H'],
        ['A2V C1H C9H I7V', 'F4H H3V D3V B5H'],
        ['C9H A3H C1H I6V', 'H2V B7H D5H E4V'],
        ['D1H I2V B9H A5V', 'C2V G3V B4H F7H'],
      ],
      [
        // Salmo 23
        ['D9H D1H F4H A2V', 'F2V B6H F4H C2V'],
        ['B1H C9H I5V A2V', 'C6H C3H D5V F3V'],
        ['I5V C1H A1V C9H', 'G4V B3V B6H D4H'],
        ['C1H I3V A5V B9H D3H', 'A4H E4V B2V G4V E7H'],
        ['D9H I3V A2V B1H', 'C3V G3V E4V B6H'],
        ['E3H D9H E3V B1H', 'E3V C4V E3H B5H'],
        ['I6V G6V B1H A9H A2V', 'H2V B8H C4H C6H E3V'],
        ['D6V F5H F1H F7H B5V F9H', 'D6V F5H F2V A4H D8H D1V'],
      ],
      [
        // A calmaria
        ['C5V C1H A3H D9H I5V', 'C5V B6H E4H H2V E4V'],
        ['B9H I4V B1H B7H', 'C3H D2V A6H A3V'],
        ['B1H C9H A6V I2V A2V', 'C7H B5H B3H G3V D3V'],
        ['A5V A1H C6H C9H A3H', 'F1V E7H B2H D4H H3V'],
        ['C1H I2V E9H A5V D7H', 'D4V D7H B4H B2V I2V'],
        ['A9H A7H A3H A1H I2V', 'H3V D3V F5V A5H F8H'],
        ['I2V C1H A7V I6V C9H', 'B7H B3V F5H G4V D3V'],
        ['B1H F7H A3V C9H I2V', 'F2V C4H B6H C3V F5H'],
      ],
      [
        // Rumo a Emaús
        ['A7V B1H D3H D9H I1V', 'A3H H2V F4H A6H C3V'],
        ['F2V D9H A3V I1V', 'C4V B2H C5H F2V'],
        ['A4H B9H A6H D1H I4V', 'B7H A2H D5H F2V H2V'],
        ['A2V C9H B1H I2V I6V', 'C3V B7H B5H G3V B5V'],
        ['B5H E3H I4V A1H B7H', 'B7H B5H E3V G2V E3H'],
        ['F3V D4V I2V A5V A1H D9H', 'C6V C2V E2V G3V B7H A3H'],
        ['A1V A9H D1H I2V B5H I6V E3H G6V', 'F5V B7H H4V B3H B5H F5H D2H D2V'],
        ['C6H E9H A1V I1V C2H A9H C4H', 'F5H D1H B3H G5V C8H G7H H1V'],
      ],
    ],
  ],
])

// Both languages share the same breathing spaces and moments of discovery.
// Each row gives the minimum number of moves, including parking a blocker.
const pacing = [
  [2, 2, 3, 3, 3, 4, 4, 4],
  [3, 3, 3, 3, 4, 4, 3, 4],
  [3, 4, 3, 4, 4, 4, 4, 4],
  [3, 4, 4, 5, 4, 5, 5, 4],
  [4, 4, 5, 5, 6, 5, 5, 5],
  [5, 4, 5, 5, 6, 6, 7, 7],
]
export function verifyJourney(book, graphs) {
  const pages = book.chapters.flatMap(c => c.pages)
  for (const [title, , , reference, verse] of pages) assert(reference && verse, title + ' needs a verse')
  assert(pages.filter(([, line, , , verse]) => verse.includes(line)).length >= 12)
  assert.deepEqual(
    graphs.map(g => g.loose),
    pacing.flat(),
    book.title,
  )
  assert.deepEqual(
    graphs.flatMap((g, i) => (g.park ? [i + 1] : [])),
    [30, 37, 45],
  )
  for (const n of [4, 7, 14, 22, 27, 32, 39, 41, 47]) assert(graphs[n - 1].shared > 0, 'No cross-group choice at ' + n)
  // The original story has 42 distinct patterns of decisions in 48 puzzles.
  const patterns = new Set(graphs.map(g => g.pattern))
  assert(patterns.size >= 42, book.title + ' repeats too many decision patterns')
  assert(graphs.filter(g => g.solutions > 1).length >= 12)
  assert.equal(graphs[31].solutions, 6)
  assert.equal(pages[46][2].split(' ').length, 8)
  assert(graphs[47].solutions >= 2)
}
