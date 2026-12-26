import { levels } from './levels.ts'
import { cells, samePlacement } from './rules.ts'
import type { Level, Placement } from './types.ts'

// Derive the whole deal from its round number, including the order of
// pieces in the staging area. A save only needs the round and player moves.
function random(seed: number) {
  let n = Math.imul(seed ^ 0x6d2b79f5, 0x9e3779b1) >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

// Deal the long boards as one climb and descent between ordinary
// four-move games. Crossing the deck boundary never jumps from 8 to 3.
function sequence() {
  // A stride coprime to the collection size visits every level once.
  const stride = levels.length % 13 === 0 ? levels.length - 1 : 13
  const shuffled = levels.map((_, i) => levels[(i * stride) % levels.length])
  const order = shuffled.filter(l => l.words.length <= 5)
  const longer = shuffled.filter(l => l.words.length > 5).sort((a, b) => a.words.length - b.words.length)
  const middle = order.findIndex(
    (l, i) => i >= order.length / 2 && l.words.length >= 4 && order[i + 1]?.words.length >= 4,
  )
  order.splice(
    middle + 1,
    0,
    ...longer.filter((_, i) => i % 2 === 0),
    ...longer.filter((_, i) => i % 2 === 1).reverse(),
  )
  return order
}
const order = sequence()

function source(round: number) {
  // The order interleaves the chapters. Keep those word counts
  // but reshuffle the titles in each size class for every pass through the book.
  const rand = random(Math.floor(round / levels.length))
  const index = round % levels.length
  const size = order[index].words.length
  const group = levels.filter(l => l.words.length === size)
  for (let i = group.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[group[i], group[j]] = [group[j], group[i]]
  }
  const rank = order.slice(0, index).filter(l => l.words.length === size).length
  return group[rank]
}

const transpose = ({ x, y, vertical }: Placement) => ({ x: y, y: x, vertical: !vertical })

// A padded stride lets us test adjacent squares across a row boundary.
const keys = (word: string, p: Placement) => cells(word, p).map(({ x, y }) => x + 11 * y)
const neighbors = (k: number) => [k, k + 1, k - 1, k + 11, k - 11]

function layout(round: number): Level {
  // Remix linked stories as loose pieces, since the new deal can anchor either half.
  const original = source(round)
  const base = original.linked ? { ...original, linked: undefined } : original
  const rand = random(round)
  const { words } = base
  const flip = rand() < 0.5
  const solution = flip ? base.solution.map(transpose) : base.solution
  const stars = flip ? base.stars?.map(({ x, y }) => ({ x: y, y: x })) : base.stars
  const inside = new Set(solution.flatMap((p, i) => keys(words[i], p)))
  const near = new Set([...inside].flatMap(neighbors))
  // Deal the longer pieces first, but rotate priority among pieces that
  // compete for the same spaces on crowded boards.
  const priority = words.map(() => rand())
  const indices = words.map((_, i) => i).sort((a, b) => words[b].length - words[a].length || priority[a] - priority[b])
  const choices = words.map((word, i) => {
    const choices = []
    const span = word.length - 1
    for (const vertical of [false, true]) {
      for (let y = 0; y < 9 - (vertical ? span : 0); y++) {
        for (let x = 0; x < 9 - (vertical ? 0 : span); x++) {
          const p = { x, y, vertical }
          const points = keys(word, p)
          if (points.some(k => inside.has(k))) continue
          const dx = x - 4 + (vertical ? 0 : span / 2)
          const dy = y - 4 + (vertical ? span / 2 : 0)
          const cost =
            points.filter(k => near.has(k)).length * 3 +
            Math.abs(Math.hypot(dx, dy) - 4.25) +
            rand() * 8 +
            Number(samePlacement(p, base.start[i]))
          choices.push({ p, points, dx, dy, cost })
        }
      }
    }
    return choices
  })

  // Large puzzles get one starting word. Try the longest pieces first,
  // favoring open space across the board from pieces already dealt.
  const start: Placement[] = []
  const first = Math.floor(rand() * words.length)
  const lock = words.length >= 5
  const starter = !!stars || lock
  for (let i = 0; i < (starter ? words.length : 1); i++) {
    const anchor = starter ? (first + i) % words.length : -1
    const loose = indices.filter(j => j !== anchor)
    if (starter) start[anchor] = solution[anchor]
    let budget = 200
    function place(n: number, blocked: Set<number>, x: number, y: number): boolean {
      if (n === loose.length) return start.some((p, j) => !samePlacement(p, base.start[j]))
      if (--budget < 0) return false
      const j = loose[n]
      const score = (opt: (typeof choices)[number][number]) => opt.cost + Math.hypot(x + opt.dx, y + opt.dy) * 0.75
      const available = choices[j].filter(opt => opt.points.every(k => !blocked.has(k)))
      available.sort((a, b) => score(a) - score(b))
      for (const opt of available) {
        start[j] = opt.p
        const next = new Set([...blocked, ...opt.points.flatMap(neighbors)])
        if (place(n + 1, next, x + opt.dx, y + opt.dy)) return true
        if (budget <= 0) break
      }
      return false
    }
    const blocked = starter ? keys(words[anchor], start[anchor]).flatMap(neighbors) : []
    if (place(0, new Set(blocked), 0, 0)) return { ...base, start, solution, stars, fixed: lock ? [anchor] : [] }
  }
  // Preserve a known playable deal even if a future shape has no free margin.
  return {
    ...base,
    start: base.start.map(transpose),
    solution: base.solution.map(transpose),
    stars: base.stars?.map(({ x, y }) => ({ x: y, y: x })),
  }
}

let last: { round: number; level: Level } | undefined

export function freePlay(round: number): Level {
  if (last?.round !== round) last = { round, level: layout(round) }
  return last.level
}
