// The manuscript describes paths, not a list of accepted answers. Any
// permutation that fills them and agrees at every impression is a solution.
export type Kind = 'nest' | 'reverse' | 'mirror' | 'square' | 'shimmer' | 'bridge' | 'bend'
export type Slot = { path: number[]; echo?: number[] }
export type Study = {
  kind: Kind
  title: string
  line: string
  slots: Slot[]
  words: string[][]
  pins: Record<number, string>
  width: number
  height: number
  fold?: number
  water: number[]
}
export type Strip = { slot: number; face: number }
export type Page = Strip[]
export const descriptions: Record<Kind, [string, string]> = {
  nest: ['Inside words', 'Slide the shorter words inside longer ones. They can share a whole row.'],
  reverse: ['Reversals', 'Tap a ⇄ strip to read it backwards. Drag it to a matching crossing.'],
  mirror: ['Mirror studies', 'The wings reflect each other. Only a palindrome can cross the crease.'],
  square: ['Stone squares', 'Each row writes its own column. Fit every word so both readings agree.'],
  shimmer: ['Shimmer words', 'Tap a sparkling word to rearrange its letters. Match every crossing.'],
  bridge: ['Island crossings', 'Join the banks with one long word. Ringed letters stay fixed.'],
  bend: ['Turning points', 'Follow the corner. Tap a marked strip to change its underlined letter.'],
}
type Point = [number, number]
type Entry = [string, Point[]]
const run = (word: string, x = 0, y = 0, vertical = false): Point[] =>
  Array.from(word, (_, i) => [x + (vertical ? 0 : i), y + (vertical ? i : 0)])
function manuscript(kind: Kind, title: string, line: string, entries: Entry[], corner?: Point): Study {
  const width = entries[0][1].length
  const reflect = (path: Point[], i: number): Point[] | undefined => {
    if (kind === 'mirror' && i) return path.map(([x, y]) => [width - 1 - x, y])
    if (kind === 'square') return path.map(([x, y]) => [y, x])
  }
  const points = entries.flatMap(([, path], i) => path.concat(reflect(path, i) ?? []))
  const xs = points.map(p => p[0]),
    ys = points.map(p => p[1])
  const left = Math.min(...xs),
    top = Math.min(...ys),
    w = Math.max(...xs) - left + 1
  const key = ([x, y]: Point) => (y - top) * w + x - left
  const slots = entries.map(([, path], i) => ({ path: path.map(key), echo: reflect(path, i)?.map(key) }))
  const words = entries.map(([word]) => word.toUpperCase().split('/'))
  const pins: Record<number, string> = {}
  if (kind === 'bridge') {
    for (const i of [1, 2]) pins[slots[i].path[0]] = words[i][0][0]
  }
  const water = kind === 'bridge' ? slots[0].path.slice(2, -2) : []
  return {
    kind,
    title,
    line,
    slots,
    words,
    width: w,
    height: Math.max(...ys) - top + 1,
    pins,
    water,
    fold: corner && key(corner),
  }
}
// A capital in a cross word marks the pivot. A numeral specifies its
// position on the long strip, counting from zero.
function weave(kind: Kind, title: string, line: string, main: string, arms: string, inside = '', turn?: number) {
  const stem = main.split('/')[0]
  const path = run(stem)
  if (turn !== undefined) for (let i = turn + 1; i < path.length; i++) path[i] = [turn, i - turn]
  const entries: Entry[] = [[main, path]]
  for (const encoded of arms.split(' ')) {
    const pos = Number(encoded[0]),
      word = encoded.slice(1),
      pivot = word.search(/\p{Lu}/u)
    const [x, y] = path[pos]
    const down = turn === undefined || pos < turn
    entries.push([word, run(word, down ? x : x - pivot, down ? y - pivot : y, down)])
  }
  for (const word of inside.split(' ').filter(Boolean)) {
    const at = stem.indexOf(word)
    entries.push([word, path.slice(at, at + word.length)])
  }
  return manuscript(kind, title, line, entries, turn === undefined ? undefined : path[turn])
}
const square = (title: string, line: string, rows: string) =>
  manuscript(
    'square',
    title,
    line,
    rows.split(' ').map((word, i) => [word, run(word, 0, i)]),
  )
export const studies: Study[] = [
  weave('nest', 'A listening heart', 'I held a shell to my heart. Inside, an ear.', 'HEART', '0sHore 4Tide', 'EAR'),
  weave('nest', 'Low water', 'The tide rolled a ton of stone into my palm.', 'STONE', '0Sand 4sEa', 'TON ONE'),
  weave('nest', 'Hurry', 'In the rush to save it, I crushed the flower.', 'CRUSHED', '0Cloud 4sHip 6Dawn', 'RUSH US'),
  weave(
    'nest',
    'The small hours',
    'A star kept watch in the dark of the morning.',
    'STARTING',
    '0Sea 3Rain 7Glow',
    'STAR ART TIN',
  ),
  weave('nest', 'Sea within', 'Under the seashell, another sea.', 'SEASHELL', '1rEd 4Home 7saLt', 'SEA SHE SHELL'),
  weave('reverse', 'Upstream', 'Against the flow, a wolf made of foam.', 'WOLF/FLOW', '0Wave 3leaF'),
  weave('reverse', 'After dark', 'A star fell. The rats ran out to see.', 'STAR/RATS', '0duSk 3Rise'),
  weave('reverse', 'Borrowed hour', 'The clock would only emit the time we had left.', 'TIME/EMIT', '0Tide 2Moon 3rEd'),
  weave('reverse', 'High tide', 'The gulls flew over the tops of the masts.', 'TOPS/SPOT', '0sTern 1rOpe 3Sail'),
  weave(
    'reverse',
    'Return address',
    'A drawer opened. Out came a paper reward.',
    'REWARD/DRAWER',
    '0Rain 2Wind 3mAp 5Dock',
  ),
  weave('mirror', 'Still water', 'We held the boat level until the hills came back.', 'LEVEL', '0gLow 1sEa'),
  weave('mirror', 'A signal', 'Radar drew the wings of a bird in the fog.', 'RADAR', '0Rain 1mAst'),
  weave('mirror', 'Dividing line', 'The map was torn along a single civic boundary.', 'CIVIC', '0Cloud 1rIver'),
  weave('mirror', 'High windows', 'From the kayak, every window had a twin.', 'KAYAK', '0sKy 1wAke'),
  weave('mirror', 'Back again', 'The racecar left two tracks in the sand.', 'RACECAR', '0Road 1sAnd 2arC'),
  square('First stone', 'A ball rolled down the steps. Each step rang twice.', 'BALL AREA LEAD LADY'),
  square('Postmarked', 'I sent a card across the square. It came back folded.', 'CARD AREA REAR DART'),
  square('The baker', 'A rose warmed on the sill above the oven.', 'ROSE OVEN SEND ENDS'),
  square('Weather vane', 'Sea air turns the iron the color of a lime.', 'LIME IRON MOLD ENDS'),
  square('Embers', 'In the heart of the last ember, a pine forest.', 'HEART EMBER ABUSE RESIN TREND'),
  weave('shimmer', 'An open window', 'I went silent to listen to the rain.', 'SILENT/LISTEN', '0Sun 2gLow 5sTar'),
  weave('shimmer', 'A handful', 'We planted a heart in the earth.', 'EARTH/HEART', '0sEa 2Rain 4Home'),
  weave('shimmer', 'Last light', 'The night held one bright thing.', 'NIGHT/THING', '0Nest 2Gull 4sTar'),
  weave('shimmer', 'The long way', 'Below the bend, the river rests on one elbow.', 'BELOW/ELBOW', '0Boat 2Lake 4Wave'),
  weave(
    'shimmer',
    'A warning',
    'The rocks were a garden. The garden was a danger.',
    'GARDEN/DANGER',
    '0Gull 2aRc 4sEa 5Nest',
  ),
  weave('bridge', 'Ferry', 'Our bridge was a boat with a bell at each end.', 'BRIDGE', '0Boat 5sEa'),
  weave('bridge', 'Gull flight', 'A gull stitched one island to another.', 'ISLAND', '0tIde 5Dawn 1Sea'),
  weave(
    'bridge',
    'Across the bay',
    'The lantern crossed the bay before its boat.',
    'LANTERN',
    '0gLow 6Night 1sAnd 5Rain',
  ),
  weave(
    'bridge',
    'Suspension',
    'A tightrope tied the last two houses together.',
    'TIGHTROPE',
    '0Tower 8sEa 1wInd 7Pier',
  ),
  weave(
    'bridge',
    'First crossing',
    'The footpath vanished. We walked on its reflection.',
    'FOOTPATH',
    '0Fog 7Home 1bOat 6sTar',
  ),
  weave('bend', 'Round the cape', 'The coast turned. The wind turned with us.', 'COAST/TOAST', '0Cloud 4sTar', '', 2),
  weave('bend', 'One letter', 'A river cut a silver corner through the field.', 'RIVER/DIVER', '0Rain 4aRc', '', 2),
  weave('bend', 'In the reeds', 'A crane drew a question on the water.', 'CRANE/CRATE', '0Cold 3Nest 4sEa', '', 2),
  weave('bend', 'A change of air', 'A breeze slid under the door.', 'BREEZE/FREEZE', '0Boat 2sEa 5rEd', '', 3),
  weave('bend', 'Safe passage', 'A single light led us into the harbor.', 'LIGHT/NIGHT', '0Lake 1tIde 4Tree', '', 2),
]
export const brasil = [
  weave('nest', 'À beira-mar', 'Guardo o mar dentro de uma concha.', 'AMAR', '0Asa 3Rio', 'MAR'),
  weave('reverse', 'Carta', 'De Roma veio uma carta de amor.', 'AMOR/ROMA', '0Asa 3Rio'),
  weave('mirror', 'Passos', 'Na areia, o osso de uma velha canoa.', 'OSSO', '0Onda 1Sol'),
  weave('shimmer', 'O barco', 'A vela virou ave ao vento.', 'VELA/LEVA', '0Vento 3mAr'),
  weave('bend', 'Na noite', 'Um gato dorme no cais.', 'GATO/PATO', '0Gelo 3Onda', '', 1),
]
export function startPage(s: Study): Page {
  return s.words.map(w => ({ slot: -1, face: w.length - 1 }))
}
export function impressions(s: Study, page: Page) {
  const ink = new Map<number, { letter: string; writers: number[] }>()
  if (page.length !== s.words.length) return
  const used = new Set<number>()
  for (const [i, { slot, face }] of page.entries()) {
    const word = s.words[i][face]
    if (!word || !Number.isInteger(face) || !Number.isInteger(slot)) return
    if (slot === -1) continue
    const space = s.slots[slot]
    if (!space || used.has(slot) || space.path.length !== word.length) return
    if (s.kind === 'mirror' && !space.echo && [...word].reverse().join('') !== word) return
    used.add(slot)
    for (const path of [space.path, space.echo ?? []]) {
      for (const [j, k] of path.entries()) {
        const prior = ink.get(k),
          letter = word[j]
        if ((prior && prior.letter !== letter) || (s.pins[k] && s.pins[k] !== letter)) return
        ink.set(k, { letter, writers: [...(prior?.writers ?? []), i] })
      }
    }
  }
  return ink
}
export function put(page: Page, i: number, slot: number, face = page[i].face) {
  return page.map((p, j) => (i === j ? { slot, face } : p))
}
export function suggest(page: Page) {
  // Lift only a conflicting piece. Never silently rearrange the whole grid.
  const wrong = page.findIndex((p, i) => p.slot >= 0 && (p.slot !== i || p.face !== 0))
  if (wrong !== -1) return { i: wrong, next: put(page, wrong, -1, 0), slot: -1 }
  const i = page.findIndex(p => p.slot < 0)
  return { i, next: put(page, i, i, 0), slot: i }
}

// Night prints keep the crossing graph but swap the two axes. The path
// and its reflection must be turned together, including the fixed letters.
export function transpose(s: Study): Study {
  const flip = (n: number) => (n % s.width) * s.height + Math.floor(n / s.width)
  return {
    ...s,
    width: s.height,
    height: s.width,
    slots: s.slots.map(({ path, echo }) => ({ path: path.map(flip), echo: echo?.map(flip) })),
    pins: Object.fromEntries(Object.entries(s.pins).map(([k, v]) => [flip(Number(k)), v])),
    water: s.water.map(flip),
    fold: s.fold === undefined ? undefined : flip(s.fold),
  }
}
