import { cells } from '../game/rules.ts'
import type { Placement } from '../game/types.ts'

// Coordinates describe one finished reading. Only relative positions *inside*
// each starting island survive the deal. Other crossword layouts can win.
type Run = [string, number, number, 'down'?]
type Island = { i: number; at: Placement }[]
function chapter(title: string, line: string, lesson: string, pieces: Run[][], ring = false) {
  const words = pieces.flat().map(([word]) => word)
  let i = 0
  const groups = pieces.map(piece => piece.map(([, x, y, dir]) => ({ i: i++, at: { x, y, vertical: !!dir } })))
  const paths = groups.flat().map(({ i, at }) => cells(words[i], at))
  const width = 1 + Math.max(...paths.flat().map(p => p.x))
  const height = 1 + Math.max(...paths.flat().map(p => p.y))
  const slots = paths.map(path => ({ path: path.map(({ x, y }) => y * width + x) }))
  return { title, line, lesson, words, groups, width, height, slots, ring }
}

export const homecoming = [
  chapter(
    'The old address',
    'One word in the sand, in your handwriting. Home.',
    'Drag the N in SAND onto the N in HAND. The whole group comes along.',
    [
      [
        ['SAND', 0, 2],
        ['SUN', 0, 2, 'down'],
      ],
      [
        ['HAND', 2, 0, 'down'],
        ['HOME', 2, 0],
      ],
    ],
  ),
  chapter(
    'A rising tide',
    'The tide lifted the hull. The bay carried us home.',
    'Bring the two little crosswords together with one loose word.',
    [
      [
        ['BOAT', 0, 0],
        ['BAY', 0, 0, 'down'],
      ],
      [['TIDE', 3, 0, 'down']],
      [
        ['HOME', 0, 3],
        ['HULL', 0, 3, 'down'],
      ],
    ],
  ),
  chapter(
    'In red ink',
    'You drew a pier in red ink. I drew us rowing toward it.',
    'Find a letter where two words can cross. Then move the larger group.',
    [
      [
        ['RED', 4, 0, 'down'],
        ['DEEP', 4, 2],
      ],
      [
        ['PIER', 7, 2, 'down'],
        ['OAR', 5, 5],
      ],
      [
        ['PAPER', 0, 0],
        ['PEN', 0, 0, 'down'],
      ],
    ],
  ),
  chapter(
    'The red tail',
    'At dusk, the wind tugged our kite like a fish on a line.',
    'Two groups can meet at more than one letter. Every crossing must agree.',
    [
      [
        ['WIND', 0, 1],
        ['WAVE', 0, 1, 'down'],
      ],
      [
        ['KITE', 3, 4],
        ['END', 6, 4, 'down'],
      ],
      [
        ['RED', 4, 6],
        ['TIE', 5, 4, 'down'],
      ],
      [
        ['DUSK', 3, 1, 'down'],
        ['SUN', 3, 3],
      ],
    ],
  ),
  chapter(
    'All the way home',
    'We tied a letter to the kite. This time, we held the string together.',
    'Join the trios in pairs. Then close the loop at two letters at once.',
    [
      [
        ['LETTER', 0, 3],
        ['LOW', 0, 3, 'down'],
        ['NET', 2, 1, 'down'],
      ],
      [
        ['TIMBER', 3, 3, 'down'],
        ['WEB', 1, 6],
        ['FAR', 1, 8],
      ],
      [
        ['MAYDAY', 3, 5],
        ['DAWN', 6, 5, 'down'],
        ['YES', 8, 5, 'down'],
      ],
      [
        ['STARRY', 5, 0, 'down'],
        ['SUN', 5, 0],
        ['AIR', 5, 2],
      ],
    ],
    true,
  ),
]
export type Gathering = (typeof homecoming)[number]
export type Tile = { x: number; y: number; letter: string; id: string; writers: number[]; vertical: boolean }
type Join = [string, string]
export type State = Join[]

export function shape(s: Gathering, group: Island) {
  const left = Math.min(...group.map(p => p.at.x)),
    top = Math.min(...group.map(p => p.at.y))
  const words = group.map(({ i, at }) => ({ i, at: { ...at, x: at.x - left, y: at.y - top } }))
  const ink = new Map<number, Tile>()
  let width = 0,
    height = 0
  for (const { i, at } of words) {
    for (const [k, { x, y }] of cells(s.words[i], at).entries()) {
      if (x >= 9 || y >= 9) return
      width = Math.max(width, x + 1)
      height = Math.max(height, y + 1)
      const letter = s.words[i][k]
      const prev = ink.get(y * 9 + x)
      if (prev) {
        if (prev.letter !== letter || prev.vertical === at.vertical || prev.writers.length > 1) return
        prev.writers.push(i)
      } else ink.set(y * 9 + x, { x, y, letter, id: i + '-' + k, writers: [i], vertical: at.vertical })
    }
  }
  return { words, width, height, tiles: [...ink.values()] }
}
export type Chunk = NonNullable<ReturnType<typeof shape>>
export const opening = (s: Gathering) => s.groups.map(g => shape(s, g)!)
export type Match = { i: number; j: number; u: Tile; v: Tile; next: Chunk[] }
function* matches(s: Gathering, chunks: Chunk[]): Generator<Match> {
  for (const [i, a] of chunks.entries())
    for (let j = i + 1; j < chunks.length; j++) {
      const b = chunks[j]
      if (s.ring && a.words.length !== b.words.length) continue
      for (const u of a.tiles)
        for (const v of b.tiles) {
          if (u.writers.length !== 1 || v.writers.length !== 1 || u.letter !== v.letter || u.vertical === v.vertical)
            continue
          const merged = shape(s, [
            ...a.words,
            ...b.words.map(({ i, at }) => ({ i, at: { ...at, x: at.x + u.x - v.x, y: at.y + u.y - v.y } })),
          ])
          if (!merged) continue
          if (s.ring && chunks.length === 2 && a.tiles.length + b.tiles.length - merged.tiles.length < 2) continue
          const next = chunks.with(i, merged).filter((_, k) => k !== j)
          yield { i, j, u, v, next }
        }
    }
}
export function replay(s: Gathering, moves: State) {
  if (!Array.isArray(moves) || moves.length >= s.groups.length) return
  let chunks = opening(s)
  for (const step of moves) {
    if (!Array.isArray(step) || step.length !== 2) return
    const m = choices(s, chunks).find(({ u, v }) => u.id === step[0] && v.id === step[1])
    if (!m) return
    chunks = m.next
  }
  return chunks
}
// The biggest deal has four groups. Look ahead at most two joins so a
// satisfying snap never strands the player with an impossible last piece.
function solvable(s: Gathering, chunks: Chunk[]): boolean {
  if (chunks.length === 1) return true
  for (const m of matches(s, chunks)) if (solvable(s, m.next)) return true
  return false
}
export const choices = (s: Gathering, chunks: Chunk[]) => [...matches(s, chunks)].filter(m => solvable(s, m.next))
