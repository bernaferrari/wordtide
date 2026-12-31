import type { Book } from '../src/books/catalog.ts'
import { layout } from '../src/game/layout.ts'
import { analyze, samePlacement } from '../src/game/rules.ts'
import { alignedTurn } from '../src/game/movement.ts'
import { bookOpening } from '../src/books/opening.ts'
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
        ['A1H C9H G2V', 'B4H D6H G2V'],
        ['A4V C6H D3H', 'G5V C6H D3V'],
        ['D9H D1H F4H', 'D4H D6H F4V'],
        ['E6H C1H C9H A5V', 'E6H H3V B4H C3V'],
        ['E9H A8H D3V B1H', 'F3V D7H D3V B3H'],
        ['D9H B1H I7V A2V', 'H3V A7H F5H F4V'],
        ['D9H G7H A3V C1H', 'F3V B7H D5V C3H'],
        ['B6H G2V D1H B9H I1V', 'A2V G2V E3V E8H A4H'],
      ],
      [
        ['C3H I3V C1H', 'D5V B4V B5H'],
        ['A2H B9H B5H I4V', 'E3H B7H B5H E3V'],
        ['C1H A4V C9H', 'C5H G3V D4V'],
        ['C1H C9H A1V', 'E3V D4H B6H'],
        ['C1H I3V A3V A9H', 'D8H D4V G4V B5H'],
        ['I2V D8H C1H A5V', 'B4H E6H C3V G3V'],
        ['C1H E9H C6V', 'E6H F4H F3V'],
        ['A2V B1H C9H I1V', 'A7H D3V C4H H4V'],
      ],
      [
        ['C1H D9H A5V', 'B4H E5H E3V'],
        ['E9H E1H C1V A2V', 'H4V E4H F3V B7H'],
        ['B9H A3H C1H G3V', 'E4V B7H D5H G3V'],
        ['I5V A2V C1H C9H', 'B6H D4V D4H H3V'],
        ['A1V C1H C9H I4V', 'E3V B6H E3H C3V'],
        ['F2H B4V A2H G4H A8H', 'F9H A1V A2H F7V I6V'],
        ['B9H A4V E1H I3V', 'D7H A2H F3V D2V'],
        ['C9H B1H A3H I5V', 'D4H F2V B6H D4V'],
      ],
      [
        ['D1H D8H B4H A5V', 'E4V G3V B4H D6H'],
        ['A6H I5V E1H A9H', 'D2V C7H F3V A4H'],
        ['D1H B1V B4V C3H I2V', 'A2H B1V G4V D5H D9H'],
        ['C9H A5V C1H F7H I1V', 'D3H D3V D5H A4H B3V'],
        ['C1H E9H A2V I3V', 'D7H G2V D3V C4H'],
        ['A4H I7V B9H B1H', 'G6V E4H E2V B6H'],
        ['I1V D8H I7V G1V B1H A2V', 'D6H D8H G4V C2H C4H E2V'],
        ['A7H I6V B5H G5V B9H F1V', 'A4H F4H D1V F6V B9H F1V'],
      ],
      [
        ['A3V B1H I3V F9H F2H', 'B8H C5V C5H F2V F2H'],
        ['C3V I2V C9H A3V', 'E2V G4V B2H D4H'],
        ['A3V D4H I5V C5V D1H', 'G3V D4H D6H D6V D9H'],
        ['C9H B1V I5V D1H A6V', 'B7H H1V D4H D4V E2H'],
        ['A7V I2V A1H G7H C9H', 'F5V D3V A5H C7H B3H'],
        ['A1H F1H D9H I3V A6V', 'B5H E3H E2V C4V G3V'],
        ['A7H D1H A9H I3V D3H', 'E6H G4V A4H C2V E8H'],
        ['A3H C1H D9H A8H I3V', 'E4H B6H E4V B5V G4V'],
      ],
      [
        ['C1H I6V A1V C9H I1V', 'D5H A7H E3H F3V B4V'],
        ['F9H A2V F3V D6V', 'E5V H1V D5H B8H'],
        ['B1H I4V A2V G7V C3H', 'B7H B5H G1V F3H D7V'],
        ['B9H G7V A3V A1H I3V', 'D2H D2V F2V D6V C6H'],
        ['B1H A3V I4V D7H E9H', 'C5H C5V G2V B8H D3H'],
        ['F3H C9H A2V I7V A6V E1H', 'E7H B5H B2H H5V C2V E4V'],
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
        ['A3V D4H C6V', 'D4V D4H C6H'],
        ['I3V C9H E1V', 'F3V B7H C3H'],
        ['A3V I3V A9H B2H', 'C8H G4V C2V B2H'],
        ['A5V F9H B1H A3H', 'F6H C8H F2V A3H'],
        ['B9H A5V C1H F3H', 'H4V B2V B5H E4V'],
        ['A3V C9H I2V E1H', 'C3V E7H G3V C4H'],
        ['A1V B9H C1H B5H I3V', 'E2H F2V B7H B5H C3V'],
      ],
      [
        ['A1V C9H I5V', 'G2V C6H D2V'],
        ['C1H C9H C6H I3V', 'A4H E3V C6H G3V'],
        ['B1H A4V I1V', 'F3V B3H D6H'],
        ['C1H C9H A3V', 'C7H D3V G3V'],
        ['I3V D9H A2V D1H', 'E3V C4H B7H E3H'],
        ['A3V C6V H1V E5V A1H', 'D1V F6V E9H I6V A1H'],
        ['C1H I3V E3V', 'F4V C3V B6H'],
        ['C1H I2V A6V C9H', 'D6H E3V B3V B3H'],
      ],
      [
        ['C9H A1H I4V E3H', 'B6H F2V C3V E3H'],
        ['B1H A9H I5V A2V', 'B7H G3V B3V D4H'],
        ['F3V A5V I3V B1H', 'F3V E7H C3V B4H'],
        ['C1H A4V B9H I5V', 'F3V B5H B2V E3H'],
        ['E3H A2V D1H E8H', 'B5V B9H B5H C2V'],
        ['B9H D1H A7H H6V D4H', 'E6H A2H B1V H6V I2V'],
        ['I1V G2V C9H A1V', 'E7H B5H H1V C1V'],
        ['B1H A2V D9H I3V', 'G1V C4V C5H B8H'],
      ],
      [
        ['A1V I3V C1V B9H', 'B7H F3V C1V B4H'],
        ['A3V G4H A1H D9H', 'C6V D3H B6H E2V'],
        ['I3V G6V C1H A3V', 'D5V F2V C8H C3H'],
        ['D1V B9H I1V B1V F1V', 'A2V B7H G1V A5H C4V'],
        ['C9H I6V A5V C1H', 'B4H E3V H3V D6H'],
        ['C9H I3V A6H A1H', 'H2V E3V A6H A4H'],
        ['B1H D4V H4V B4V A9H', 'F2V F2H A3V C2V A3H'],
        ['A7H I5V B1V F1V G5V B9H', 'F3H A5H D2V F1V F6V B9H'],
      ],
      [
        ['D2V I4V A9H E1H A1V', 'D2V B6H F5V B8H C3H'],
        ['A6V D1H C9H I4V', 'B5H E3V C7H D3H'],
        ['I4V B1H D3H C9H A2V', 'B8H B3V D3H H3V D3V'],
        ['C9H A1H I4V C7H A5H', 'D3H G1V B3V E1V A5H'],
        ['C7H A1H A3H A9H I4V', 'A4V A5H F2V H1V E3H'],
        ['A1V I1V E1H B9H C4V', 'C3H E3V E5H B7H D1V'],
        ['A4V E1H F4V B9H I3V', 'B3H D8H E2V C2V H4V'],
        ['B1H I1V A3V C9H A7V', 'F2V C4H B6H C3V F5H'],
      ],
      [
        ['G1H E9H A3V E2V C4V', 'C1V G6V D8H A1H I4V'],
        ['E6H A1H A3H D9H', 'H3V B5H C8H D3V'],
        ['F9H A4V E2H E4H C2V', 'B1H B7H E5V B1V E5H'],
        ['A1H E2V I3V A5V G1V', 'E9H A3H C6H F5V D2V'],
        ['A1H D9H E6H A8V G7H', 'B4H B3V B7H F3V I3V'],
        ['B9H I5V A3V E3H C6H D1H', 'B2H D8H G4V C1V E7V C5H'],
        ['A7H D1H A1V E7H I3V A9H E5H D3H', 'D6V D6H C8H C2V I3V B4H B4V C2H'],
        ['A5H A3H I1V A7H A1H G2V G9H F7H', 'E8H C4H A2H E6V A9H G2V E6H F1V'],
      ],
    ],
  ],
])

// Both languages keep the same number of words in motion within one move,
// and a word already on the outline is always where it belongs.
export function verifyJourney(book: Book, compiled: { g: ReturnType<typeof storyGraph>; deal: Deal }[]) {
  const graphs = compiled.map(({ g }) => g)
  const pages = book.chapters.flatMap(c => c.pages)
  for (const [title, line, pieces, reference, verse, reflection] of pages) {
    assert(reference && verse && line.trim() && verse.includes(line), title + ' needs a verbatim passage')
    assert(reflection?.trim(), title + ' needs a reflection')
    for (const word of bookOpening[title]?.match(/\p{Lu}{2,}/gu) ?? [])
      assert(pieces.split(' ').includes(word), title + ' asks about a missing word: ' + word)
  }
  assert.equal(new Set(pages.map(page => page[1])).size, pages.length)
  assert(
    graphs.every(g => !g.park),
    book.title,
  )
  for (const n of [4, 7, 14, 22, 27, 32, 39, 41, 47]) assert(graphs[n - 1].shared > 0, 'No cross-group choice at ' + n)
  const patterns = new Set(graphs.map(g => g.pattern))
  assert(patterns.size >= 38, book.title + ' repeats too many decision patterns')
  assert(graphs.filter(g => g.solutions > 1).length >= 12)
  // The four short pieces in the last Psalm have several places to come home.
  assert.equal(graphs[31].solutions, 6)
  assert.equal(pages[46][2].split(' ').length, 8)
  assert(graphs[47].solutions >= 2)

  // Protect the meaning of these moves, even if a later layout has the
  // same difficulty and solution count. Every link is physical on the grid.
  const pt = book.language === 'pt-BR'
  const scenes = pages.map(([title, line, pieces], i) => ({
    title,
    line,
    words: pieces.split(' '),
    ...layout(...compiled[i].deal),
  }))
  for (const { title, words, start, solution } of scenes)
    for (const [i, p] of start.entries()) {
      const slot = solution.findIndex((q, j) => words[j].length === words[i].length && samePlacement(p, q))
      assert(slot < 0 || samePlacement(p, solution[i]), title + ' opens with ' + words[i] + ' in the wrong place')
    }
  function piece(number: number, word: string) {
    const level = scenes[number - 1]
    const index = level.words.indexOf(word)
    assert(index >= 0, 'No ' + word + ' in ' + level.title)
    return { level, index, from: level.start[index], to: level.solution[index] }
  }
  function pivot(n: number, word: string) {
    const { level, index, to } = piece(n, word)
    const turned = alignedTurn(level, level.start, index)
    assert(turned && samePlacement(turned, to), word + ' should turn on a tap')
  }
  pivot(2, pt ? 'LUZ' : 'LIGHT')
  pivot(3, pt ? 'MANHÃ' : 'DAY')
  const left = piece(23, pt ? 'ESQUERDA' : 'LEFT').to
  const right = piece(23, pt ? 'DIREITA' : 'RIGHT').to
  assert(left.vertical && right.vertical && left.x + 1 < right.x, 'Leave a path between the walls')
  // YOU ends up among the living, away from the dead.
  const you = piece(43, pt ? 'VOCÊS' : 'YOU')
  const living = piece(43, pt ? 'VIVE' : 'LIVING')
  const dead = piece(43, pt ? 'MORTOS' : 'DEAD')
  for (const finish of graphs[42].finishes) {
    const groups = analyze(you.level, finish).groups
    assert(groups.some(g => g.includes(you.index) && g.includes(living.index)))
    assert(!groups.some(g => g.includes(dead.index) && g.includes(you.index)))
  }
}
