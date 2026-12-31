// Positions are cells in a five-by-five window. Each move is two cell
// numbers, which also makes a shareable proof short enough for a URL.
export const colors = {
  r: ['Vermilion', '#c24734', 'circle'],
  y: ['Ochre', '#e9a82a', 'sun'],
  b: ['Blue', '#266697', 'square'],
  g: ['Leaf', '#198169', 'diamond'],
  o: ['Orange', '#e26c22', 'arch'],
  v: ['Violet', '#815499', 'star'],
  p: ['Prism', '#d2d9db', 'triangle'],
  k: ['Eraser', '#222735', 'cross'],
  w: ['Pearl', '#fffdf3', 'ring'],
} as const
export type Hue = keyof typeof colors
export const pigments = 'rybgov'
export type Piece = { h: Hue; at: number; glass?: Hue; tie?: boolean }
export type Glass = { pieces: Piece[]; petals: Hue[]; filled: boolean[] }
export type WindowPane = { title: string; lesson: string; start: Glass }
export type Stroke = [number, number]
const mixtures: Partial<Record<Hue, string>> = { g: 'by', o: 'ry', v: 'br' }
const plain = (h: Hue) => pigments.includes(h)
export function glassStart(tiles: string, goal: string): Glass {
  return {
    pieces: tiles.split(' ').map(t => ({
      at: Number(t.slice(1, 3)),
      h: t[0] as Hue,
      ...(t[3] === '+' ? { tie: true } : t[3] ? { glass: t[3] as Hue } : {}),
    })),
    petals: [...goal] as Hue[],
    filled: [...goal].map(() => false),
  }
}
export function playable(g: Glass) {
  const taken = new Set(g.pieces.map(p => p.at))
  return (
    g.pieces.length >= 2 &&
    g.pieces.length <= 16 &&
    g.petals.length >= 1 &&
    g.petals.length <= 8 &&
    g.petals.every(plain) &&
    taken.size === g.pieces.length &&
    g.pieces.filter(p => p.tie).length % 2 === 0 &&
    g.pieces.filter(p => p.tie).length <= 2 &&
    g.pieces.every(
      p =>
        Number.isInteger(p.at) &&
        p.at >= 0 &&
        p.at < 25 &&
        Object.hasOwn(colors, p.h) &&
        (!p.glass || (plain(p.glass) && !p.tie)),
    )
  )
}
export const cleared = (g: Glass) => !g.pieces.length && g.filled.every(Boolean)
export function stroke(g: Glass, [from, to]: Stroke) {
  if (!Number.isInteger(to) || to < 0 || to > 24 || from === to) return
  const a = g.pieces.find(p => p.at === from),
    b = g.pieces.find(p => p.at === to)
  if (!a || a.glass || b?.glass || (a.tie && b?.tie)) return
  const mate = a.tie ? g.pieces.find(p => p !== a && p.tie) : undefined
  let rest = g.pieces.filter(p => p !== a && p !== b && p !== mate)
  if (mate) {
    const at = mate.at + to - from
    if (at < 0 || at > 24 || (at % 5) - (mate.at % 5) !== (to % 5) - (from % 5) || rest.some(p => p.at === at)) return
    rest.push({ ...mate, at })
  }
  const filled = [...g.filled]
  let bloom: Hue | undefined
  if (!b) rest.push({ ...a, at: to })
  else {
    if (a.tie || b.tie) rest = rest.map(p => ({ ...p, tie: false }))
    const pair = [a.h, b.h]
    if (pair.includes('k')) {
      // An eraser absorbs one piece without tinting the flower.
    } else if (pair.includes('p')) {
      const parts = mixtures[a.h === 'p' ? b.h : a.h]
      if (!parts) return
      rest.push({ h: parts[0] as Hue, at: from }, { h: parts[1] as Hue, at: to })
    } else {
      const combination = pair.sort().join('')
      const ink =
        a.h === 'w'
          ? b.h
          : b.h === 'w' || a.h === b.h
            ? a.h
            : (Object.keys(mixtures) as Hue[]).find(h => mixtures[h] === combination)
      if (!ink || !plain(ink)) return
      const petal = g.petals.findIndex((p, i) => p === ink && !filled[i])
      if (petal < 0) {
        if (pair.includes('w') || a.h === b.h) return
        rest.push({ h: ink, at: to })
      } else {
        bloom = ink
        filled[petal] = true
        rest = rest.map(p => (p.glass === ink ? { ...p, glass: undefined } : p))
      }
    }
  }
  return { next: { pieces: rest, petals: g.petals, filled }, bloom }
}
function pane(title: string, lesson: string, tiles: string, goal: string): WindowPane {
  return { title, lesson, start: glassStart(tiles, goal) }
}
export const windows = [
  pane('First bloom', 'Slide the two blue squares together to paint the flower.', 'b11 b13', 'b'),
  pane('Two by two', 'Match each pair. Fill every petal and clear the window.', 'r06 y08 y16 r18', 'yr'),
  pane('New leaf', 'Blend blue and yellow to make a green diamond.', 'b10 y14', 'g'),
  pane('Apricot', 'Mix red with yellow for orange. Save a pair for the sun.', 'y02 y10 r14 y22', 'oy'),
  pane('After rain', 'Red and blue make violet. Look for two different blends.', 'b06 r08 b16 y18', 'vg'),
  pane('Cut light', 'Bring green to the prism to split it into blue and yellow.', 'g02 p12 b20 r24', 'bo'),
  pane('Violet hour', 'Split the star. Keep the circles for a second color.', 'v06 p18 y08 r16', 'ov'),
  pane('Two prisms', 'A triangle splits a blend back into its two pigments.', 'o02 p10 g22 p14', 'vy'),
  pane('Thaw', 'Transparent glass wakes when you paint the small symbol on it.', 'b11 y13 r02g r22g', 'rg'),
  pane('Thin ice', 'Use the first bloom to open the next pair.', 'r06 b08 y10v b14v r16g y18g', 'ogv'),
  pane('Parallel', 'A thread moves two shapes together. Leave space for the other end.', 'r06+ b08+ y18 b16', 'ob'),
  pane('The long thread', 'A collision releases the other end of the thread.', 'y01+ r21+ r23 b03 p12 v14', 'grv'),
  pane('Moon milk', 'A white ring takes the color it touches.', 'w12 v02 b21 y23', 'gv'),
  pane('Eclipse', 'The black cross erases one piece without painting.', 'k12 r02 r10 b14 y22 b21', 'vo'),
  pane('Under glass', 'Wake the glass before choosing what to erase.', 'k02 w10 g14v b06 r08 o22g', 'vg'),
  pane('Refraction', 'A prism can divide a blend you make yourself.', 'o02 b20 p12 r24 w04 r22', 'vor'),
  pane('Semaphore', 'Try moving the loose pieces up to the thread.', 'b05+ y09+ r21 r23 w12v v02o', 'vov'),
  pane('Last window', 'Follow the small symbols from bloom to bloom.', 'p12 v02 y05+ r09+ g21o p23o w16g r18g', 'ovgr'),
]
export function replay(start: Glass, path: Stroke[]) {
  let g = start
  for (const move of path) {
    if (!Array.isArray(move) || move.length !== 2) return
    const result = stroke(g, move)
    if (!result) return
    g = result.next
  }
  return g
}
export function encode(start: Glass, path: Stroke[]) {
  const finish = replay(start, path)
  if (!finish || !cleared(finish) || !playable(start)) return
  const tiles = start.pieces.map(p => p.h + String(p.at).padStart(2, '0') + (p.tie ? '+' : (p.glass ?? ''))).join(' ')
  return btoa(JSON.stringify([tiles, start.petals.join(''), path]))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
}
export function decode(text: string): Glass | undefined {
  if (text.length > 12000) return
  try {
    const [tiles, goal, path] = JSON.parse(atob(text.replaceAll('-', '+').replaceAll('_', '/')))
    if (typeof tiles !== 'string' || typeof goal !== 'string' || !Array.isArray(path) || path.length > 900) return
    const g = glassStart(tiles, goal)
    if (playable(g) && encode(g, path) === text) return g
  } catch {
    /* Incomplete or malformed link. */
  }
}
