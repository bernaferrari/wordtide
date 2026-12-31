import { writeFile } from 'node:fs/promises'
import { difficulty } from './difficulty.ts'
import { vocabulary } from './vocabulary.ts'
import { cardSize, distance, type Rule, type Stop } from '../src/voyage/route.ts'
import { cells, conflicts } from '../src/game/rules.ts'
import { partner } from '../src/game/pieces.ts'
import type { Placement } from '../src/game/types.ts'

// Seed the compiler, never the player's device. Each group builds on the
// previous one, with a lighter opening and a harder eighth puzzle.
let seed = 310479
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const int = (n: number) => Math.floor(rand() * n)
function shuffled<T>(values: T[]) {
  const list = values.slice()
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(i + 1)
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
const pick = <T>(values: T[]) => values[int(values.length)]
function plan(id: number) {
  const card = Math.floor(id / cardSize)
  const step = id % cardSize
  const sea = Math.floor(card / 10)
  const choices: Rule[] = ['classic', 'exchange', 'islands', 'classic', 'fog', 'exchange', 'islands', 'tangle']
  if (card >= 2) choices[card % 2 ? 1 : 4] = 'linked'
  if (card >= 4) choices[card % 2 ? 3 : 5] = 'stars'
  if (card >= 7) choices[card % 2 ? 2 : 0] = 'fog'
  // Later postcards recall earlier skills in new orders.
  if (card >= 10) {
    const shift = card % 6
    const middle = [...choices.slice(1 + shift, 7), ...choices.slice(1, 1 + shift)]
    choices.splice(1, 6, ...middle)
  }
  if (card >= 10 && card % 3 === 0) choices[0] = 'linked'
  if (card >= 12 && card % 3 === 1) choices[0] = 'tangle'
  if (card >= 1) choices[7] = (['tangle', 'islands', 'classic'] as const)[card % 3]
  if (card % 10 === 9) choices[7] = card % 20 === 9 ? 'islands' : 'classic'
  const rule: Rule =
    id < 8
      ? (['classic', 'classic', 'classic', 'exchange', 'classic', 'islands', 'exchange', 'classic'] as const)[step]
      : choices[step]
  const base = [4, 5, 5, 6, 6, 7][sea]
  let count = Math.min(8, base + Number(step > 1) + Number(step === 7 || (step >= 4 && card % 10 >= 5)))
  if (id < 8) count = [3, 3, 4, 4, 4, 4, 5, 5][step]
  if (rule === 'stars') count = Math.min(7, 4 + Math.floor(card / 14))
  if (rule === 'linked') count = Math.max(5, Math.min(7, count))
  if (rule === 'tangle') count = Math.max(5, count)
  let common = Math.min(
    count,
    Math.max(2, count - (sea < 2 ? 2 : sea < 4 ? 1 : 0) - Number(step === 0) + Number(step === 7)),
  )
  if (sea >= 2 && step > 0 && step < 7 && (card + step) % 3 !== 0) common = Math.max(3, count - 2 - ((card + step) % 2))
  return { rule, count, common, sea, step }
}

type Slot = Placement & { length: number }
const cellsOf = (p: Slot) => cells('X'.repeat(p.length), p)
const key = ({ x, y }: Placement | { x: number; y: number }) => x + y * 16
const encode = (p: Placement) => p.x + 9 * p.y + (p.vertical ? 99 : 0)
type Edge = { a: number; b: number; i: number; j: number }
function intersections(slots: Slot[]) {
  const seen = new Map<number, number[]>()
  const edges: Edge[] = []
  slots.forEach((p, b) =>
    cellsOf(p).forEach((c, j) => {
      const prev = seen.get(key(c))
      if (prev) edges.push({ a: prev[0], i: prev[1], b, j })
      seen.set(key(c), [b, j])
    }),
  )
  return edges
}
// Grow a crossword in either direction. Every run of cells in the
// silhouette must represent one actual word, with no touching ends.
function outline(lengths: number[], split: boolean) {
  const slots: Slot[] = []
  const mask = new Map<number, number>()
  const divide = split ? Math.floor(lengths.length / 2) : -1
  for (const [i, length] of lengths.entries()) {
    let best: Slot | undefined,
      score = Infinity
    const fresh = i === 0 || i === divide
    const centers = slots
      .slice(i >= divide && split ? divide : 0)
      .flatMap(p => cellsOf(p).map(c => ({ ...c, vertical: !p.vertical })))
    for (let trial = 0; trial < (fresh ? 35 : 110); trial++) {
      const vertical = rand() > 0.5
      const point = fresh
        ? { x: int(vertical ? 9 : 10 - length), y: int(vertical ? 10 - length : 9), vertical }
        : pick(centers)
      const n = fresh ? 0 : int(length)
      const x = point.x - (point.vertical ? 0 : n),
        y = point.y - (point.vertical ? n : 0)
      if (x < 0 || y < 0 || x + (point.vertical ? 1 : length) > 9 || y + (point.vertical ? length : 1) > 9) continue
      const p = { x, y, length, vertical: point.vertical }
      const step = p.vertical ? 16 : 1,
        side = p.vertical ? 1 : 16
      const start = key(p)
      if (mask.has(start - step) || mask.has(start + length * step)) continue
      let joins = 0,
        bad = false
      for (let k = 0; k < length; k++) {
        const t = start + k * step
        if (mask.has(t)) {
          if (
            mask.get(t) !== (p.vertical ? 1 : 2) ||
            fresh ||
            (split && i > divide && !centers.some(c => key(c) === t))
          ) {
            bad = true
            break
          }
          joins++
        } else if (mask.has(t + side) || mask.has(t - side)) {
          bad = true
          break
        }
        for (const sign of [-side, side]) {
          if (
            !mask.has(t + sign) &&
            !mask.has(t) &&
            ((mask.has(t + sign + step) && (!mask.has(t + step) || k === length - 1)) ||
              (mask.has(t + sign - step) && (!mask.has(t - step) || k === 0)))
          ) {
            bad = true
            break
          }
        }
        if (bad) break
      }
      if (bad || joins === length) continue
      const cx = x + (p.vertical ? 0 : (length - 1) / 2),
        cy = y + (p.vertical ? (length - 1) / 2 : 0)
      const aim = split ? (i < divide ? 2 : 6) : 4
      const cost = Math.hypot(cx - aim, cy - 4) + rand() * 4 - joins * 1.2
      if (cost < score) {
        score = cost
        best = p
      }
    }
    if (!best) return
    slots.push(best)
    for (const c of cellsOf(best)) mask.set(key(c), (mask.get(key(c)) ?? 0) | (best.vertical ? 2 : 1))
  }
  const edges = intersections(slots)
  if (slots.some((s, i) => edges.filter(e => e.a === i || e.b === i).length >= s.length)) return
  const sig = [...mask.keys()]
    .sort((a, b) => a - b)
    .map(k => k - Math.min(...mask.keys()))
    .join(',')
  return { slots, edges, sig }
}

function opening(slots: Slot[], edges: Edge[], rule: Rule, id: number) {
  const words = slots.map(s => 'X'.repeat(s.length))
  const solution = slots.map(({ x, y, vertical }) => ({ x, y, vertical }))
  const start: Placement[] = Array(words.length)
  const fixed: number[] = []
  let pair: [number, number] | undefined
  const indices = shuffled(words.map((_, i) => i))
  if (rule === 'exchange' || rule === 'tangle') {
    const cycle = rule === 'exchange' ? 2 : id >= 240 ? 4 : 3
    const exchange = indices.filter(i => indices.filter(j => words[i] === words[j]).length >= cycle)
    if (!exchange.length) return
    // Misplaced pieces must not cross each other in the opening. Leave
    // at least one crossing for each so their true homes can be inferred.
    const pool = exchange.filter(
      i => words[i] === words[exchange[0]] && slots[i].vertical === slots[exchange[0]].vertical,
    )
    if (pool.length < cycle) return
    // In later exchanges, leave a convincing third word in place.
    // Its matching length prevents the opening from giving away the pair.
    if (id >= 80 && rule === 'exchange' && id % 3 !== 0) {
      const still = indices.find(
        i =>
          !pool.slice(0, cycle).includes(i) &&
          words[i] === words[pool[0]] &&
          !edges.some(e => [e.a, e.b].includes(i) && pool.slice(0, cycle).some(j => [e.a, e.b].includes(j))),
      )
      if (still === undefined) return
      start[still] = solution[still]
    }
    // Sometimes the word that belongs here is still loose. The exchange
    // must reach outside the outline instead of reversing a seated pair.
    if (id > 30 && rule === 'exchange' && id % 3 === 0) {
      const i = pool[0],
        j = pool[1]
      start[i] = solution[j]
      const still = indices.find(
        k =>
          k !== i &&
          k !== j &&
          words[k] === words[i] &&
          !edges.some(e => [e.a, e.b].includes(k) && [e.a, e.b].includes(j)),
      )
      if (still === undefined) return
      start[still] = solution[still]
    } else for (let i = 0; i < cycle; i++) start[pool[i]] = solution[pool[(i + 1) % cycle]]
  } else if (rule === 'linked') {
    const { a, b } = pick(edges)
    pair = [a, b]
  } else if (rule === 'stars' || rule === 'fog' || id <= 1 || (id < 160 && id % 8 === 0)) {
    const anchor = indices.find(i => edges.filter(e => e.a === i || e.b === i).length >= 2) ?? indices[0]
    fixed.push(anchor)
    start[anchor] = solution[anchor]
  }
  const inside = new Set(slots.flatMap(p => cellsOf(p).map(key)))
  const around = (k: number) => [k - 16, k + 16, k + 1, k - 1]
  const used = new Set(start.flatMap((p, i) => cells(words[i], p).map(key)))
  const rows = rule === 'stars' ? 9 : 11
  const loose = indices
    .filter(i => !start[i] && i !== pair?.[1])
    .sort((a, b) => Number(b === pair?.[0]) - Number(a === pair?.[0]) || words[b].length - words[a].length)
  const level = { solution, linked: pair }
  for (const index of loose) {
    let best: Placement | undefined,
      bestKeys: number[] = [],
      score = Infinity
    for (const vertical of [false, true]) {
      for (let y = 0; y <= rows - (vertical ? words[index].length : 1); y++)
        for (let x = 0; x <= 9 - (vertical ? 1 : words[index].length); x++) {
          const p = { x, y, vertical }
          const pts = cells(words[index], p)
          const mate = partner(level, index, p)
          if (mate) pts.push(...cells(words[mate.index], mate.to))
          if (pts.some(c => c.x < 0 || c.x >= 9 || c.y < 0 || c.y >= rows || inside.has(key(c)) || used.has(key(c))))
            continue
          const keys = pts.map(key)
          const fringe = keys.flatMap(around)
          const neighbors = fringe.filter(k => used.has(k)).length
          const a = pts[0],
            b = pts.at(-1)!
          const cost =
            neighbors * 6 +
            fringe.filter(k => inside.has(k)).length +
            Math.abs(4.65 - Math.hypot((a.x + b.x) / 2 - 4, (a.y + b.y) / 2 - 4)) +
            rand() * 2
          if (cost < score) {
            score = cost
            best = p
            bestKeys = keys
          }
        }
    }
    if (!best || score > 28) return
    for (const k of bestKeys) used.add(k)
    start[index] = best
    const mate = partner(level, index, best)
    if (mate) start[mate.index] = mate.to
  }
  return { solution, start, fixed, pair }
}

const previous = vocabulary.map(() => new Map<string, number>())
function fill(pack: number, slots: Slot[], edges: Edge[], id: number) {
  // Pick the most constrained remaining slot first. Favor words that
  // have not appeared recently, including under another orientation.
  const choices = slots.map(s => vocabulary[pack].filter(w => w.length === s.length))
  const words: string[] = Array(slots.length)
  const related = slots.map((_, i) =>
    edges.flatMap(e => (e.a === i ? [[e.i, e.b, e.j]] : e.b === i ? [[e.j, e.a, e.i]] : [])),
  )
  let budget = 125
  function visit(depth: number): boolean {
    if (depth === slots.length) return true
    if (--budget < 0) return false
    let best = Infinity,
      pool: string[] = [],
      index = -1
    for (const i of slots.keys()) {
      if (words[i]) continue
      const constraints = related[i].filter(([, j]) => words[j])
      const available = choices[i].filter(
        w => constraints.every(([a, j, b]) => w[a] === words[j][b]) && !words.includes(w),
      )
      if (!available.length) return false
      const cost = available.length / (1 + related[i].length * 0.5)
      if (cost < best) {
        pool = available
        best = cost
        index = i
      }
    }
    const weight = (w: string) => Math.max(0, 10 - id + (previous[pack].get(w) ?? -100)) * 0.22 + rand()
    const ranked = pool.map(w => ({ w, n: weight(w) })).sort((a, b) => a.n - b.n)
    for (const { w } of ranked) {
      words[index] = w
      if (visit(depth + 1)) return true
      words[index] = ''
      if (budget <= 0) break
    }
    return false
  }
  if (visit(0)) return words
}

const used = new Set<string>()
function build(id: number) {
  const { rule, count, common, step, sea } = plan(id)
  for (let tries = 0; tries < 4000; tries++) {
    const main = pick([4, 4, 4, 5, 5, 3])
    const same = Math.min(
      count,
      rule === 'tangle'
        ? Math.max(common, sea >= 3 ? 6 : 4)
        : rule === 'exchange' && id > 30
          ? Math.max(common, 3)
          : common,
    )
    const second = pick([3, 4, 5, 6].filter(l => l !== main))
    const lengths = shuffled(
      Array.from({ length: count }, (_, i) =>
        i < same ? main : sea >= 2 ? second : pick([3, 4, 5, 6].filter(l => l !== main)),
      ),
    )
    if (lengths.every(n => n === 3) && id > 40 && tries < 60) continue
    if (lengths.reduce((s, l) => s + l, 0) > 32) continue
    const shape = outline(lengths, rule === 'islands')
    if (!shape || used.has(shape.sig)) continue
    const { slots, edges } = shape
    const deal = opening(slots, edges, rule, id)
    if (!deal) continue
    const { start, solution, fixed, pair } = deal
    const fills: string[] = [],
      scores: number[] = []
    for (const pack of vocabulary.keys()) {
      for (let test = 0; test < 10; test++) {
        const words = fill(pack, slots, edges, id)
        if (!words) break
        if (words.some((w, i) => words.some((v, j) => i < j && conflicts(w, start[i], v, start[j])))) continue
        const stats = difficulty({ words, solution, start, fixed, title: '', line: '' })
        if (stats.score < 0 || stats.solutions > 2) continue
        if (
          (rule === 'exchange' || rule === 'tangle') &&
          stats.blockers < (rule === 'exchange' ? (id > 30 && id % 3 === 0 ? 1 : 2) : 3)
        )
          continue
        if (step === 7 && stats.decisions < 1) continue
        if (scores.length && Math.max(...scores, stats.score) - Math.min(...scores, stats.score) > 8) continue
        fills.push(words.join(' '))
        scores.push(stats.score)
        break
      }
      if (fills.length !== pack + 1) break
    }
    if (fills.length !== vocabulary.length) continue
    used.add(shape.sig)
    fills.forEach((row, pack) => row.split(' ').forEach(w => previous[pack].set(w, id)))
    return { stop: { rule, start: start.map(encode), solution: solution.map(encode), fixed, pair, fills }, scores }
  }
  throw Error('no suitable board at ' + (id + 1) + ' ' + JSON.stringify(plan(id)))
}

const stops: Stop[] = []
const limit = Number(process.argv[2] ?? distance)
for (let id = 0; id < limit; id++) {
  const { stop, scores } = build(id)
  stops.push(stop)
  if (id < 16 || id % 8 === 7) console.log(id + 1, stop.rule, scores.join(' '), stop.fills[0])
}
if (limit === distance) await writeFile('src/voyage/boards.json', JSON.stringify(stops) + '\n')
