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
  // Omit to use the chapter lesson. Null leaves guidance to the Hint button.
  lesson?: string | null
  coach?: (page: Page) => string | undefined
  open?: number[]
  folds: number[]
  water: number[]
}
export type Strip = { slot: number; face: number }
export type Page = Strip[]
export const descriptions: Record<Kind, [string, string]> = {
  nest: ['Inside words', 'Slide the shorter words inside longer ones. They can share a whole row.'],
  reverse: ['Reversals', 'Tap an underlined word to reverse it. Drag to place it.'],
  mirror: ['Mirror words', 'Only a word that reads the same backwards can cross the mirror line.'],
  square: ['Word squares', 'Each word fills a row and a column at once.'],
  shimmer: ['Anagrams', 'Tap an underlined word to rearrange it. Drag to place it.'],
  bridge: ['Island crossings', 'Join the banks with one long word. Ringed letters stay fixed.'],
  bend: ['Words that bend', 'Words bend along the gold path. Tap to change an underlined letter.'],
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
    folds: corner ? [key(corner)] : [],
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
// The first letters of the five lines in each chapter make a word.
// Read the eight words in order to find the message inside the letter.
function faceOf(word: string) {
  return word.split('/')[0]
}
type Line = [string, number, number, ('down' | number)?]
function sketch(
  kind: Kind,
  title: string,
  line: string,
  lesson: string | null,
  lines: Line[],
  options: Pick<Study, 'open' | 'coach'> & { locks?: [number, number][] } = {},
) {
  const corners: Point[] = []
  const entries: Entry[] = lines.map(([word, x, y, dir]) => {
    const path = run(faceOf(word), x, y, dir === 'down')
    if (typeof dir === 'number') {
      corners.push(path[dir])
      for (let i = dir + 1; i < path.length; i++) path[i] = [x + dir, y + i - dir]
    }
    return [word, path]
  })
  const s = manuscript(kind, title, line, entries)
  const left = Math.min(...entries.flatMap(([, p]) => p.map(([x]) => x)))
  const top = Math.min(...entries.flatMap(([, p]) => p.map(([, y]) => y)))
  s.folds = corners.map(([x, y]) => (y - top) * s.width + x - left)
  s.lesson = lesson
  s.coach = options.coach
  s.open = options.open
  if (options.locks) {
    s.pins = {}
    for (const [i, j] of options.locks) s.pins[s.slots[i].path[j]] = s.words[i][0][j]
  }
  if (kind === 'bridge')
    s.water = s.slots
      .filter(slot => slot.path.length === s.width && slot.path[1] === slot.path[0] + 1)
      .flatMap(slot => slot.path.slice(2, -2))
  return s
}
function tablet(
  title: string,
  line: string,
  lesson: string,
  rows: string,
  options: { locks?: [number, number][]; inside?: Line } = {},
) {
  const lines: Line[] = rows.split(' ').map((word, i) => [word, 0, i])
  if (options.inside) lines.push(options.inside)
  return sketch('square', title, line, lesson, lines, options)
}

// The Sator square can begin with either SATOR or ROTAS. Both readings
// fall out of the ordinary crossing rules, with TENET on both axes.
export const tenet = tablet(
  'The Sator square',
  'I read the last letter first. The whole square read the same.',
  'Each word fills a row and a column. Find the word that reads both ways.',
  'SATOR AREPO TENET OPERA ROTAS',
)
export const tenetPt: Study = {
  ...tenet,
  title: 'O quadrado de Sator',
  line: 'Comecei pela última letra. Li o mesmo texto de trás para a frente.',
  lesson: 'Cada palavra ocupa uma linha e uma coluna. Qual delas se lê nos dois sentidos?',
}

export const studies: Study[] = [
  sketch(
    'nest',
    'A listening heart',
    'Somewhere inside a shell, I heard your laugh.',
    'Drag HEART across the middle, or tap it and then a dot.',
    [
      ['HEART', 0, 1],
      ['SHORE', 0, 0, 'down'],
      ['TIDE', 4, 1, 'down'],
      ['EAR', 1, 1],
    ],
    {
      coach: ([heart, shore, tide, ear]) => {
        if (heart.slot === 1 || shore.slot === 0)
          return 'Tap a word on the board to lift it. Try HEART across and SHORE down.'
        if (heart.slot < 0) return ear.slot >= 0 ? 'Slide HEART over EAR. The three middle letters match.' : undefined
        if (ear.slot < 0) return 'Tuck EAR inside HEART. Match the three middle letters.'
        if (shore.slot < 0 && tide.slot < 0) return 'Now cross the H and T with your two remaining words.'
        return shore.slot < 0 ? 'Match the H in SHORE with the H in HEART.' : 'Let TIDE flow down from the T.'
      },
    },
  ),
  sketch(
    'nest',
    'Low water',
    'My shoe caught on a stone at low tide.',
    'Two little words can share a letter inside a longer one.',
    [
      ['STONE', 0, 2],
      ['SAND', 0, 2, 'down'],
      ['SEA', 4, 1, 'down'],
      ['TON', 1, 2],
      ['ONE', 2, 2],
    ],
  ),
  sketch(
    'nest',
    'Pressed petals',
    'A crushed blue flower lay underneath.',
    'Look for a word inside a word inside a word.',
    [
      ['CRUSHED', 0, 2],
      ['CLOUD', 0, 2, 'down'],
      ['SHIP', 4, 1, 'down'],
      ['DAWN', 6, 2, 'down'],
      ['RUSH', 1, 2],
      ['US', 2, 2],
    ],
  ),
  sketch(
    'nest',
    'The small hours',
    'Long ago we picked those flowers before sunrise.',
    'A word can hide upright, too. Find the star and the rain.',
    [
      ['STARTING', 0, 2],
      ['SEA', 0, 2, 'down'],
      ['TRAIN', 3, 1, 'down'],
      ['GLOW', 7, 2, 'down'],
      ['STAR', 0, 2],
      ['RAIN', 3, 2, 'down'],
    ],
  ),
  sketch(
    'nest',
    'In the lining',
    'Little creases ran across the map you’d folded into a boat.',
    'Look for shorter words inside both long words.',
    [
      ['SEASHELL', 0, 2],
      ['SHELTER', 3, 2, 'down'],
      ['SHELL', 3, 2],
      ['SHE', 3, 2, 'down'],
      ['SEA', 0, 2],
      ['SALT', 7, 0, 'down'],
      ['TREE', 3, 6],
    ],
  ),
  sketch(
    'reverse',
    'Upstream',
    'Here was the wolf we drew where the river bends.',
    'Tap FLOW to make WOLF. Match its W with WAVE.',
    [
      ['WOLF/FLOW', 0, 0],
      ['WAVE', 0, 0, 'down'],
      ['LEAF', 3, -3, 'down'],
    ],
    {
      coach: ([wolf]) => {
        if (wolf.face === 1) return wolf.slot >= 0 ? 'Tap FLOW on the board to lift it, then reverse it.' : undefined
        if (wolf.slot < 0) return 'Drag WOLF into the frame. Look for a W and an F.'
        return 'The two ends of WOLF must meet the other words.'
      },
    },
  ),
  sketch(
    'reverse',
    'After dark',
    'And the star we followed when the path went dark.',
    'An underlined word can stay as it is.',
    [
      ['STAR/RATS', 0, 2],
      ['DUSK', 0, 0, 'down'],
      ['RISE', 3, 2, 'down'],
      ['SEAL', 3, 4],
    ],
    { open: [0] },
  ),
  sketch(
    'reverse',
    'Borrowed hour',
    'Neither of us wore a watch that summer.',
    'Two words can read backwards. Check where they cross.',
    [
      ['TIME/EMIT', 0, 3],
      ['TIDE', 0, 3, 'down'],
      ['MOON', 2, 3, 'down'],
      ['DOOR', 0, 5],
      ['LIVE/EVIL', 3, 0, 'down'],
    ],
    { open: [4] },
  ),
  sketch(
    'reverse',
    'High tide',
    'Down by the docks the masts drew lines across the sky.',
    'A short word fits inside a word you can reverse.',
    [
      ['TOPS/SPOT', 2, 1],
      ['STERN', 2, 0, 'down'],
      ['ROPE', 3, 0, 'down'],
      ['SAIL', 5, 1, 'down'],
      ['TOP', 2, 1],
      ['LIVE/EVIL', 5, 4],
    ],
    { open: [0] },
  ),
  sketch(
    'reverse',
    'Return address',
    'Someone had added an arrow in fresh red ink.',
    'Three words can reverse. Check their first and last letters.',
    [
      ['REWARD/DRAWER', 0, 2],
      ['RAIN', 0, 2, 'down'],
      ['WAIT', 2, 2, 'down'],
      ['MAP', 3, 1, 'down'],
      ['DOCK', 5, 2, 'down'],
      ['NET/TEN', 0, 5],
      ['KEEL/LEEK', 5, 5],
    ],
    { open: [5] },
  ),
  sketch(
    'mirror',
    'Still water',
    'Still as glass, the inlet held a second sky.',
    'Place LEVEL across the line. Other words appear on both sides.',
    [
      ['LEVEL', 0, 2],
      ['GLOW', 0, 1, 'down'],
      ['SEAS', 1, 1, 'down'],
    ],
  ),
  sketch(
    'mirror',
    'A signal',
    'Two small boats blinked in and out of the fog.',
    'The little word fits inside a longer one on both sides.',
    [
      ['RADAR', 0, 1],
      ['RAIN', 0, 1, 'down'],
      ['MAST', 1, 0, 'down'],
      ['IN', 0, 3, 'down'],
    ],
  ),
  sketch(
    'mirror',
    'The clock tower',
    'In the water the town clock ran backwards.',
    'Reverse a word to connect the two longer words.',
    [
      ['REVIVER', 0, 2],
      ['ROAD', 0, 2, 'down'],
      ['ECHO', 1, 2, 'down'],
      ['DOG/GOD', 0, 5],
    ],
  ),
  sketch(
    'mirror',
    'Two paddles',
    'Light slipped between the strokes of a paddle.',
    'Two little words fit inside the mirrored words.',
    [
      ['KAYAK', 0, 2],
      ['SKIFF', 0, 1, 'down'],
      ['WATER', 1, 1, 'down'],
      ['SKI', 0, 1, 'down'],
      ['ATE', 1, 2, 'down'],
    ],
  ),
  sketch(
    'mirror',
    'The long way round',
    'Looping back, I found our tracks beside the pier.',
    'Place a short word on one side. Its reflection fills the other.',
    [
      ['RACECAR', 0, 2],
      ['REED/DEER', 0, 2, 'down'],
      ['RAIN', 1, 1, 'down'],
      ['CODE', 2, 2, 'down'],
      ['END', 0, 4],
      ['ODE', 2, 3, 'down'],
    ],
  ),
  tablet(
    'First stone',
    'Granite steps. A ball bounced down them in the dusk.',
    'Start at the B. Each word fills a row and a column at once.',
    'BALL AREA LEAD LADY',
    { locks: [[0, 0]] },
  ),
  tablet(
    'Postmarked',
    'Under a loose tile, a postcard waited.',
    'Read down as well as across. Every letter is a crossing.',
    'CARD AREA REAR DART',
  ),
  tablet(
    'The gate',
    'I knew the rusty gate by its squeak.',
    'One word can reverse. Check the last letter in its row.',
    'GRID RISE ISLE DEER/REED',
  ),
  tablet(
    'The hollow tree',
    'Deep in the branches, a raven stirred.',
    'The short word fits inside the last row and column.',
    'RAVEN ALIVE VINES EVENT NESTS',
    { inside: ['NEST', 0, 4] },
  ),
  tablet(
    'A fork in the road',
    'Even now I could find that road in my sleep.',
    'Find a home for OWL inside a longer word.',
    'ROADS OWLET ALONE DENSE STEEL',
    { inside: ['OWL', 0, 1] },
  ),
  sketch(
    'shimmer',
    'The window',
    'Past the open window, I stopped to listen.',
    'Tap LISTEN to turn it into SILENT.',
    [
      ['SILENT/LISTEN', 0, 2],
      ['SUN', 0, 2, 'down'],
      ['GLOW', 2, 1, 'down'],
      ['STAR', 5, 1, 'down'],
    ],
    {
      coach: ([silent]) => {
        if (silent.slot >= 0)
          return silent.face
            ? 'Tap LISTEN to lift it, then tap it again to change it.'
            : 'Match the letters in SILENT to the words that cross it.'
        if (!silent.face) return 'The same letters now spell SILENT. Try it across.'
      },
    },
  ),
  sketch(
    'shimmer',
    'A handful',
    'A handful of earth still held our marbles.',
    'Rearrange a word to make room for a shorter one.',
    [
      ['EARTH/HEART', 0, 1],
      ['SEA', 0, 0, 'down'],
      ['RAIN', 2, 1, 'down'],
      ['HOME', 4, 1, 'down'],
      ['EAR', 0, 1],
      ['ART', 1, 1],
    ],
  ),
  sketch(
    'shimmer',
    'One bright thing',
    'Pinned to the fence was a scrap of red silk.',
    'Three words can change. One already fits.',
    [
      ['NIGHT/THING', 0, 1],
      ['NEST', 0, 1, 'down'],
      ['GULL', 2, 1, 'down'],
      ['STAR/RATS', 4, 0, 'down'],
      ['TALE/LATE', 0, 4],
    ],
    { open: [3] },
  ),
  sketch(
    'shimmer',
    'Below the bend',
    'Every gust pulled it toward the river.',
    'Two words have anagrams. Try changing one at a time.',
    [
      ['BELOW/ELBOW', 0, 2],
      ['BOAT', 0, 2, 'down'],
      ['LEAST/STEAL', 2, 2, 'down'],
      ['WAVE', 4, 2, 'down'],
      ['TASTE', 0, 5],
      ['EAST', 2, 3, 'down'],
    ],
    { open: [0] },
  ),
  sketch(
    'shimmer',
    'The garden',
    'Round the garden wall, a red thread ran to the gate.',
    'Tap an underlined word to change it. Some read backwards.',
    [
      ['GARDEN/DANGER', 0, 2],
      ['GLOW', 0, 2, 'down'],
      ['NIGHT/THING', 5, 2, 'down'],
      ['ROAD', 2, 2, 'down'],
      ['DASH', 2, 5],
      ['FLOW/WOLF', -3, 5],
      ['LOW', 0, 3, 'down'],
    ],
    { open: [5] },
  ),
  sketch(
    'bridge',
    'The ferry',
    'By the landing, the ferry bell rang once.',
    'Drag a long word across the water. The ringed O stays put.',
    [
      ['BRIDGE', 0, 2],
      ['BOAT', 0, 2, 'down'],
      ['EAST', 5, 2, 'down'],
      ['RAIN', 1, 2, 'down'],
    ],
    { locks: [[1, 1]] },
  ),
  sketch(
    'bridge',
    'Gull flight',
    'Overhead a gull traced our route to the island.',
    'A short word fits inside another on the right bank.',
    [
      ['ISLAND', 0, 2],
      ['TIDE', 0, 1, 'down'],
      ['DARK', 5, 2, 'down'],
      ['SAND', 1, 2, 'down'],
      ['NEST', 4, 2, 'down'],
      ['ARK', 5, 3, 'down'],
    ],
    { locks: [[2, 0]] },
  ),
  sketch(
    'bridge',
    'A lantern',
    'A lantern swung from the rail of the last boat.',
    'Tap an underlined word to change it before you cross.',
    [
      ['LANTERN', 0, 2],
      ['GLOW', 0, 1, 'down'],
      ['NIGHT/THING', 6, 2, 'down'],
      ['SAND', 1, 1, 'down'],
      ['RATS/STAR', 5, 2, 'down'],
      ['LOW', 0, 2, 'down'],
    ],
    { locks: [[1, 0]] },
  ),
  sketch(
    'bridge',
    'Two crossings',
    'The two bridges hummed different notes in the wind.',
    null,
    [
      ['STREAM/MASTER', 0, 0],
      ['SALT', 0, 0, 'down'],
      ['MOON', 5, 0, 'down'],
      ['TAVERN', 0, 3],
      ['TUNA', 1, 0, 'down'],
      ['AJAR', 4, 0, 'down'],
    ],
    { locks: [[1, 1]], open: [0] },
  ),
  sketch(
    'bridge',
    'The footpath',
    'Something red was caught beneath the planks.',
    'Look for a short word on a bridge and another on the bank.',
    [
      ['FOOTPATH', 0, 0],
      ['FROST', 0, 0, 'down'],
      ['HEART/EARTH', 7, 0, 'down'],
      ['TWILIGHT', 0, 4],
      ['PATH', 4, 0],
      ['ART', 7, 2, 'down'],
    ],
    { locks: [[1, 0]] },
  ),
  sketch(
    'bend',
    'Round the cape',
    'Each knot in the string was one of yours.',
    'Tap TOAST to change its first letter. Words bend to fit the gold path.',
    [
      ['COAST/TOAST', 0, 0, 2],
      ['CLOUD', 0, 0, 'down'],
      ['STAR', 1, 2],
      ['OASIS', 1, 0, 'down'],
    ],
    {
      coach: ([coast, ...others]) => {
        if (coast.slot >= 0) return coast.face ? 'Tap TOAST to lift it. Tap it again to change its T.' : ''
        if (others.some(p => p.slot === 0)) return 'Tap a word on the board to lift it.'
        if (!coast.face) return 'Drag COAST onto the gold path. It bends to fit.'
      },
    },
  ),
  sketch(
    'bend',
    'One letter',
    'Very gently, I eased the wet knot loose.',
    'The two words on the left start with the same letter.',
    [
      ['RIVER/DIVER', 0, 1, 2],
      ['RAIN', 0, 1, 'down'],
      ['ROPE', 2, 3],
      ['ECHO', 3, 0, 'down'],
      ['OAR', 3, 3, 'down'],
    ],
    { open: [0] },
  ),
  sketch(
    'bend',
    'In the reeds',
    'Every reed bent as I pulled.',
    'One word changes a letter. Another reads backwards.',
    [
      ['CRANE/CRATE', 0, 0, 2],
      ['COLD', 0, 0, 'down'],
      ['NEST', 2, 1],
      ['EATS', 2, 2],
      ['STAR/RATS', 4, 1, 'down'],
    ],
  ),
  sketch(
    'bend',
    'A change of air',
    'Red paper rose from the reeds, dripping silver.',
    'The two gold paths share a letter where they meet.',
    [
      ['BREEZE/FREEZE', 0, 0, 3],
      ['BOAT', 0, 0, 'down'],
      ['EARTH/HEART', 3, 2, 2],
      ['RISE', 1, 0, 'down'],
      ['TENT', 0, 3],
      ['HILL', 5, 4],
    ],
    { open: [2] },
  ),
  sketch(
    'bend',
    'Safe passage',
    'You were on the far shore, holding the other end.',
    'A shorter word fits inside one of the bends.',
    [
      ['LIGHT/NIGHT', 0, 1, 2],
      ['LAKE', 0, 1, 'down'],
      ['TOWER/POWER', 2, 3, 2],
      ['TIDE', 1, 0, 'down'],
      ['OWE', 3, 3, 1],
      ['RATS/STAR', 4, 5],
    ],
    { open: [0] },
  ),
]
export const brasil = [
  weave('nest', 'À beira-mar', 'Guardo o mar dentro de uma concha.', 'AMAR', '0Asa 3Rio', 'MAR'),
  weave('reverse', 'Carta', 'De Roma veio uma carta de amor.', 'AMOR/ROMA', '0Asa 3Rio'),
  weave('mirror', 'Passos', 'Na areia, o osso de uma velha canoa.', 'OSSO', '0Onda 1Sol'),
  weave('shimmer', 'O barco', 'A vela virou ave ao vento.', 'VELA/LEVA', '0Vento 3mAr'),
  weave('bend', 'Na noite', 'Um gato dorme no cais.', 'GATO/PATO', '0Gelo 3Onda', '', 1),
]
export function startPage(s: Study): Page {
  return s.words.map((w, i) => ({ slot: -1, face: s.open?.includes(i) ? 0 : w.length - 1 }))
}
export function impressions(s: Study, page: Page) {
  const ink = new Map<number, { letter: string; writers: number[] }>()
  if (!Array.isArray(page) || page.length !== s.words.length) return
  const used = new Set<number>()
  for (const [i, { slot, face }] of page.entries()) {
    if (!Number.isInteger(face) || !Number.isInteger(slot)) return
    const word = s.words[i][face]
    if (!word) return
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
export function bendIndex(path: number[]) {
  return path.findIndex((n, k) => k > 0 && k < path.length - 1 && n - path[k - 1] !== path[k + 1] - n)
}
export function changeKind(faces: string[]) {
  const [a, b] = faces
  if (!b) return
  if ([...a].reverse().join('') === b) return 'reverse'
  if ([...a].sort().join('') === [...b].sort().join('')) return 'shimmer'
  return 'bend'
}

// Search by word, pruning at each new crossing. Hints preserve a player's
// alternative solution, even if two equal-length strips trade places.
export function solutions(s: Study) {
  const answers: Page[] = []
  function visit(p: Page, i: number) {
    if (i === p.length) {
      answers.push(p)
      return
    }
    for (const [j, slot] of s.slots.entries()) {
      if (slot.path.length !== s.words[i][0].length) continue
      for (let face = 0; face < s.words[i].length; face++) {
        const next = put(p, i, j, face)
        if (impressions(s, next)) visit(next, i + 1)
      }
    }
  }
  visit(startPage(s), 0)
  return answers
}
export function suggest(s: Study, page: Page) {
  const conflicts = (answer: Page) =>
    page.flatMap((p, i) => (p.slot >= 0 && (p.slot !== answer[i].slot || p.face !== answer[i].face) ? [i] : []))
  const [best] = solutions(s)
    .map(answer => ({ answer, wrong: conflicts(answer) }))
    .sort((a, b) => a.wrong.length - b.wrong.length)
  const i = best.wrong[0] ?? page.findIndex(p => p.slot < 0)
  const { slot, face } = best.answer[i]
  const next = put(page, i, slot, face)
  if (impressions(s, next)) return { i, next, slot }
  return { i, next: put(page, i, -1), slot: -1 }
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
    folds: s.folds.map(flip),
  }
}
