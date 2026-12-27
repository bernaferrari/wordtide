import type { Book } from '../src/books/catalog.ts'
import type { storyGraph } from './story-graph.ts'
import assert from 'node:assert/strict'

// These deals preserve the deliberate obstructions and alternative finishes
// in all six chapters. Coordinates follow the story's start / solution format.
export type Deal = [start: string, solution: string]
export const bibleBoards = new Map<string, Deal[][]>([
  [
    'genesis',
    [
      [
        ['B9H C1H G2V', 'B4H D6H G2V'],
        ['D3H C1H C9H', 'D3H C6H D3V'],
        ['D1H D9H A4V', 'D4H D6H F4V'],
        ['E6H C1H C9H A5V', 'E6H H3V B4H C3V'],
        ['E9H A8H D3V B1H', 'F3V D7H D3V B3H'],
        ['D9H B1H I7V A2V', 'H3V A7H F5H F4V'],
        ['D9H G7H A3V C1H', 'F3V B7H D5V C3H'],
        ['A6V G2V D1H B9H I1V', 'A2V G2V E3V E8H A4H'],
      ],
      [
        ['C9H I3V C1H', 'E4V C3V C4H'],
        ['A2H B9H B5H I4V', 'E3H B7H B5H E3V'],
        ['C1H D4V C9H', 'C5H G3V D4V'],
        ['C1H C9H A1V', 'E3V D4H B6H'],
        ['C1H I3V A5V D9H', 'D7H D3V G3V B4H'],
        ['I2V A5V C1H C9H', 'B4H E6H C3V G3V'],
        ['E3V E9H C1H', 'D6H E4H E3V'],
        ['A2V B1H C9H I1V', 'A7H D3V C4H H4V'],
      ],
      [
        ['C1H D9H B6V', 'B4H E5H E3V'],
        ['E9H E1H B7H A2V', 'H4V E4H F3V B7H'],
        ['C9H A3H C1H G3V', 'E4V B7H D5H G3V'],
        ['C9H A3H A1H I5V', 'B6H D4V D4H F2V'],
        ['C1H G3V C9H I2V', 'G3V D6H B4H E3V'],
        ['C1V E1V E9H I5V', 'G4V B5V B6H F4H'],
        ['C1H D9H A3V I4V', 'B7H D4H G2V D4V'],
        ['C9H B1H A3H I5V', 'D4H F2V B6H D4V'],
      ],
      [
        ['D1H I3V B4H A5V', 'E4V G3V B4H D6H'],
        ['C7H I5V E1H A9H', 'D2V C7H F3V A4H'],
        ['I5V B9H A1V C1H', 'A7H B2V D4H H2V'],
        ['I1V C1H C9H A6V A1V', 'B4H E3V B3V H4V E7H'],
        ['A3V I5V B1H C9H', 'G4V B7H C4H D3V'],
        ['E4H G6V B9H B1H', 'G6V E4H E2V B6H'],
        ['B9H C1H A5V G7H A1V', 'B4H D2V H3V C6H B2V'],
        ['A7H I6V B5H G5V B9H F1V', 'A4H F4H D1V F6V B9H F1V'],
      ],
      [
        ['A3V B1H I3V F9H F2H', 'B8H C5V C5H F2V F2H'],
        ['C2V D1H C9H A3V', 'C5H E7H C2V E4V'],
        ['C9H I3V A1H A3H E7H', 'B5H B4V E2V E2H D5V'],
        ['C9H A1H I1V A3V E6H', 'B7H D3V C3H F2V D5H'],
        ['C7H I2V A1H F5V C9H', 'F5V D3V A5H C7H B3H'],
        ['A1H A6V I4V C9H F1H', 'E2V C5V B5H D3H C7H'],
        ['A7H D1H A9H I3V D3H', 'E6H G4V A4H C2V E8H'],
        ['A3H C1H D9H A8H I3V', 'E4H B6H E4V B5V G4V'],
      ],
      [
        ['C1H I6V A1V C9H I1V', 'D5H A7H E3H F3V B4V'],
        ['H2V C1H C9H A3H', 'E5H B7H E4V H2V'],
        ['C4V I1V A2V I5V B1H', 'F2V F6H B8H G4V E4H'],
        ['C9H A1V C1H I1V H6V', 'B4V B4H B6H F4H F3V'],
        ['B1H B8H C5V G2V I5V', 'C5H C5V G2V B8H D3H'],
        ['E1H C9H A2V I7V A6V F3H', 'E7H B5H B2H H5V C2V E4V'],
        ['G5V B9H B1V F3H A5V E1H I5V E4V', 'F4V H4V F4H A5H A5V C2V C2H E8H'],
        ['A1V I2V A6V I7V E1H C1V C9H', 'D3H D2V B5V G6H B5H E7H G3V'],
      ],
    ],
  ],
  [
    'genesis-pt',
    [
      [
        ['G3V C1H C9H', 'G3V C4H C6H'],
        ['D4V C1H I4V', 'D4V D4H C6H'],
        ['I3V A2V C9H', 'F3V B7H C3H'],
        ['A3V I3V A9H B2H', 'C8H G4V C2V B2H'],
        ['A5V F9H B1H A3H', 'F6H C8H F2V A3H'],
        ['B9H A5V C1H F3H', 'H4V B2V B5H E4V'],
        ['A3V C9H I2V E1H', 'C3V E7H G3V C4H'],
        ['A1V C9H C1H B5H I3V', 'E2H F2V B7H B5H C3V'],
      ],
      [
        ['C1H C9H A3V', 'C6H F3V C3V'],
        ['E7H C1H C9H I2V', 'E7H B4H F3V C3V'],
        ['B3H A4V I1V', 'F3V B3H D6H'],
        ['C1H C9H A3V', 'C7H D3V G3V'],
        ['I3V D9H A2V D1H', 'E3V C4H B7H E3H'],
        ['C1H A2V C9H I6V', 'H3V C3V B6H E4H'],
        ['D4V C9H C1H', 'G3V D4V C5H'],
        ['C1H I2V A6V C9H', 'D6H E3V B3V B3H'],
      ],
      [
        ['C9H A1H I4V E3H', 'B6H F2V C3V E3H'],
        ['B1H A9H I5V A2V', 'B7H G3V B3V D4H'],
        ['F3V B9H I3V B1H', 'F3V E7H C3V B4H'],
        ['C3H A1V I4V C9H', 'E2V A7H C3H G2V'],
        ['I4V E9H A2V C1H', 'D3V D7H D3H B5H'],
        ['C1H C9H A1V I6V', 'H3V D4H B3V B6H'],
        ['E7H A3V A1H C9H', 'A8H H2V D2V B4H'],
        ['I3V B1H A2V C9H', 'B7H C5H F3V B3H'],
      ],
      [
        ['D9H D1H F4H A2V', 'F2V B6H F4H C2V'],
        ['A3V G4H A1H D9H', 'C6V D3H B6H E2V'],
        ['C9H I3V A5V C1H', 'B4H G4V E3V D7H'],
        ['I1V A2V G1V B9H B1H', 'I5V E2V C8H B4H C2V'],
        ['C9H A5V I1V C1H', 'H3V E3V B4H D6H'],
        ['A6H B1H H2V A9H', 'H2V E3V A6H A4H'],
        ['B1H D4V H4V B4V A9H', 'F2V F2H A3V C2V A3H'],
        ['A7H I5V B1V F1V G5V B9H', 'F3H A5H D2V F1V F6V B9H'],
      ],
      [
        ['I5V B1H E4H B8H A2V', 'D2V B6H F5V B8H C3H'],
        ['A1V D3H C9H I4V', 'B5H E3V C7H D3H'],
        ['A4V B9H G3V A1H I4V', 'B7H B2V D2H H2V D2V'],
        ['D3V B1H A9H F3V I3V', 'A5H B8H C3V H4V A1V'],
        ['E3H A1H C7H B9H A4V', 'A4V A5H F2V H1V E3H'],
        ['A1H A9H A5V I2V D3H', 'C3V C5H E5V G2V A4H'],
        ['A4V E1H F4V B9H I3V', 'B3H D8H E2V C2V H4V'],
        ['B1H F7H A3V C9H I2V', 'F2V C4H B6H C3V F5H'],
      ],
      [
        ['C1H G1H I4V A1V A9H', 'F3H B4H F1V B8H D3V'],
        ['A3V A1H I2V D9H', 'H3V B5H C8H D3V'],
        ['I5V A4H A6H B9H B1H', 'B7H B3H D5H F2V H2V'],
        ['B5V A3H C1H C9H I1V', 'H5V A4V E3V D6H A4H'],
        ['A1H D9H F3V B7H G7H', 'B4H B3V B7H F3V I3V'],
        ['G1H A1H B9H A4V F2V I4V', 'B2V H2V C6H A3H G3H E3V'],
        ['A7H D1H A1V E7H I3V A9H E5H D3H', 'D6V D6H C8H C2V I3V B4H B4V C2H'],
        ['C9H H3V B1H A2V B7H F3V C3V', 'A8H I4V G2V A6H D2V G8H A6V'],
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
export function verifyJourney(book: Book, graphs: ReturnType<typeof storyGraph>[]) {
  const pages = book.chapters.flatMap(c => c.pages)
  for (const [title, line, , reference, verse, reflection] of pages) {
    assert(reference && verse && line.trim() && verse.includes(line), title + ' needs a verbatim passage')
    assert(reflection?.trim(), title + ' needs a reflection')
  }
  assert.equal(new Set(pages.map(page => page[1])).size, pages.length)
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
