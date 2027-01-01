import { cells } from '../game/rules.ts'
import type { Placement } from '../game/types.ts'

// Coordinates describe one finished reading. Only relative positions *inside*
// each starting island survive the deal. Other crossword layouts can win.
type Run = [string, number, number, 'down'?]
type Island = { i: number; at: Placement }[]
function chapter(
  title: string,
  line: string,
  lesson: string,
  pieces: Run[][],
  { start = [], ring = false }: { start?: State; ring?: boolean } = {},
) {
  const words = pieces.flat().map(([word]) => word)
  let i = 0
  const groups = pieces.map(piece => piece.map(([, x, y, dir]) => ({ i: i++, at: { x, y, vertical: !!dir } })))
  const paths = groups.flat().map(({ i, at }) => cells(words[i], at))
  const width = 1 + Math.max(...paths.flat().map(p => p.x))
  const height = 1 + Math.max(...paths.flat().map(p => p.y))
  const slots = paths.map(path => ({ path: path.map(({ x, y }) => y * width + x) }))
  // Deal turns as the initial page. Saved games still replay from their
  // own orientations, and the new deal costs no moves in Undo.
  return { title, line, lesson, words, groups, width, height, slots, ring, start }
}

export const homecoming = [
  chapter(
    'The old address',
    'Near your feet, one word in the sand. Home.',
    'Tap a group to turn it. Drag matching letters together.',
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
    'I pushed the little boat into the rising tide.',
    'Tap to turn a group. You can join two groups first.',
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
    { start: [[0]] },
  ),
  chapter(
    'In red ink',
    'Grinning, you drew a second boat on the map.',
    'Tap any group to turn it. Joined words turn together.',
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
    'High above us our old kite tugged like a fish.',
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
    { start: [[1], [3]] },
  ),
  chapter(
    'All the way home',
    'This time, we held the string together.',
    'Tap a group to turn it. Drag matching letters together.',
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
    { ring: true },
  ),
]
export type Gathering = (typeof homecoming)[number]
export type Tile = { x: number; y: number; letter: string; id: string; writers: number[]; sides: number }
type Join = [string, string]
type Turn = [number]
export type State = (Join | Turn)[]

// A word uses only the sides it passes through. At the Y where YES
// starts, another word can still arrive from above.
const leftSide = 1,
  rightSide = 2,
  above = 4,
  below = 8
function crosses(sides: number) {
  return (sides & (leftSide | rightSide)) !== 0 && (sides & (above | below)) !== 0
}

export function shape(s: Gathering, group: Island) {
  const left = Math.min(...group.map(p => p.at.x)),
    top = Math.min(...group.map(p => p.at.y))
  const words = group.map(({ i, at }) => ({ i, at: { ...at, x: at.x - left, y: at.y - top } }))
  const ink = new Map<string, Tile>()
  let width = 0,
    height = 0
  for (const { i, at } of words) {
    for (const [k, { x, y }] of cells(s.words[i], at).entries()) {
      width = Math.max(width, x + 1)
      height = Math.max(height, y + 1)
      const letter = s.words[i][k]
      const sides =
        (k > 0 ? (at.vertical ? above : leftSide) : 0) |
        (k + 1 < s.words[i].length ? (at.vertical ? below : rightSide) : 0)
      const key = x + ',' + y
      const prev = ink.get(key)
      if (prev) {
        if (prev.letter !== letter || prev.sides & sides) return
        prev.sides |= sides
        prev.writers.push(i)
      } else ink.set(key, { x, y, letter, id: i + '-' + k, writers: [i], sides })
    }
  }
  const tiles = [...ink.values()]
  // In the finale two ends may share a letter in a straight line (SUN + NET).
  // Reusing a side is still blocked above, even if the next letter agrees.
  if (!s.ring && tiles.some(t => t.writers.length > 1 && !crosses(t.sides))) return
  return { words, width, height, tiles }
}
export type Chunk = NonNullable<ReturnType<typeof shape>>
export const opening = (s: Gathering) => s.groups.map(g => shape(s, g)!)
// Swap the axes of the entire crossword so the words stay readable and
// the letters at every existing crossing stay together.
export function turnGroup(s: Gathering, groups: Chunk[], index: number) {
  const words = groups[index].words.map(({ i, at }) => ({
    i,
    at: { x: at.y, y: at.x, vertical: !at.vertical },
  }))
  return groups.with(index, shape(s, words)!)
}

// Between joins the groups are independent. Two turns cancel, even if
// another group turned in between. Undo keeps the prior page either way.
export function turned(state: State, index: number): State {
  const last = state.findLastIndex(step => step.length === 2)
  const prior = state.findIndex((step, i) => i > last && step[0] === index)
  return prior < 0 ? [...state, [index]] : state.toSpliced(prior, 1)
}

export type Match = { i: number; j: number; u: Tile; v: Tile; next: Chunk[] }
function* matches(s: Gathering, chunks: Chunk[]): Generator<Match> {
  for (const [i, a] of chunks.entries())
    for (let j = i + 1; j < chunks.length; j++) {
      const b = chunks[j]
      for (const u of a.tiles)
        for (const v of b.tiles) {
          if (u.letter !== v.letter || u.sides & v.sides) continue
          const merged = shape(s, [
            ...a.words,
            ...b.words.map(({ i, at }) => ({ i, at: { ...at, x: at.x + u.x - v.x, y: at.y + u.y - v.y } })),
          ])
          if (!merged) continue
          const next = chunks.with(i, merged).filter((_, k) => k !== j)
          yield { i, j, u, v, next }
        }
    }
}
export function replay(s: Gathering, moves: State) {
  // At most one turn per group between joins, then one fewer group.
  const count = s.groups.length
  const maxTurns = (count * (count + 1)) / 2 - 1
  if (!Array.isArray(moves) || moves.length > maxTurns + count - 1) return
  let chunks = opening(s)
  for (const step of moves) {
    if (!Array.isArray(step) || chunks.length < 2) return
    if (step.length === 1) {
      const [i] = step
      if (!Number.isInteger(i) || !chunks[i]) return
      chunks = turnGroup(s, chunks, i)
      continue
    }
    if (step.length !== 2) return
    const m = choices(s, chunks).find(({ u, v }) => u.id === step[0] && v.id === step[1])
    if (!m) return
    chunks = m.next
  }
  return chunks
}
// Any clean crossing is playable. Only hints look ahead, favoring the
// two six-word halves and a double crossing when that route is still open.
export const choices = (s: Gathering, chunks: Chunk[]) => [...matches(s, chunks)]

function continuation(s: Gathering, chunks: Chunk[], ring: boolean): Match | undefined {
  for (const m of matches(s, chunks)) {
    const a = chunks[m.i],
      b = chunks[m.j]
    if (ring && a.words.length !== b.words.length) continue
    if (chunks.length === 2) {
      if (!ring || a.tiles.length + b.tiles.length - m.next[0].tiles.length >= 2) return m
    } else if (continuation(s, m.next, ring)) return m
  }
}
export function guide(s: Gathering, chunks: Chunk[]) {
  return (s.ring ? continuation(s, chunks, true) : undefined) ?? continuation(s, chunks, false)
}

// Turning every group just transposes the entire solution. With at most
// four groups, a solution can therefore always be reached in 0–2 turns.
export function turnHint(s: Gathering, groups: Chunk[]) {
  if (groups.length < 2) return
  const once = groups.map((_, i) => turnGroup(s, groups, i))
  for (const [i, next] of once.entries()) if (guide(s, next)) return i
  if (groups.length === 4) for (let j = 1; j < groups.length; j++) if (guide(s, turnGroup(s, once[0], j))) return 0
}

// Prefer flying above a letter. Dense endings may only have room beside one.
export function kiteSpace(group: Chunk) {
  for (const beside of [false, true])
    for (const height of [3, 2])
      for (const tile of group.tiles) {
        const x = tile.x - (beside ? 2 : 0)
        const y = tile.y - height + (beside ? 1 : 0)
        if (x < 0 || y < 0 || x + 2 > group.width) continue
        if (!group.tiles.some(t => t.x >= x && t.x < x + 2 && t.y >= y && t.y < y + height))
          return { x, y, height, beside }
      }
}
