// Offline compiler for the crossword campaign. Run from the project root:
//   node scripts/generate-layouts.ts
// Add --preview to inspect the layouts without changing the generated file.
// Add --level=12 to inspect just one puzzle. No random seed is needed.
import { writeFile } from 'node:fs/promises'
import type { Level, Placement, Pos } from '../src/game/types.ts'
import { layout as board, type Layout } from '../src/game/layout.ts'
import { conflicts, samePlacement as equal } from '../src/game/rules.ts'
import { storyGraph } from './story-graph.ts'
import { verses } from '../src/game/verses.ts'
import assert from 'node:assert/strict'

type Verse = Pick<Level, 'title' | 'line' | 'words'>
type Target = { solution: Placement[]; bits: bigint; silhouette: bigint; cost: number }
type Strip = { p: Placement; bits: bigint; buffer: bigint; cx: number; cy: number }

const arg = (name: string) => process.argv.find(s => s.startsWith('--' + name + '='))?.split('=')[1]
const levelFilter = Number(arg('level'))
const preview = process.argv.includes('--preview') || levelFilter
const N = 9
const cells = (word: string, { x, y, vertical }: Placement) =>
  [...word].map((letter, i) => ({
    x: x + (vertical ? 0 : i),
    y: y + (vertical ? i : 0),
    letter,
  }))
const code = (p: Placement) => String.fromCharCode(65 + p.x) + (p.y + 1) + (p.vertical ? 'V' : 'H')
// During construction coordinates can be negative on both axes. This
// padded stride leaves room to probe either end of an unbounded run.
const key = (x: number, y: number) => y * 32 + x
const mask = (ps: Pos[]) => ps.reduce((m, p) => m | (1n << BigInt(p.x + p.y * N)), 0n)
const valid = (p: Pos) => p.x >= 0 && p.x < N && p.y >= 0 && p.y < N
const neighbors = ({ x, y }: Pos) =>
  [
    { x: x - 1, y },
    { x: x + 1, y },
    { x, y: y - 1 },
    { x, y: y + 1 },
  ].filter(valid)
const count = (bits: bigint) => {
  let n = 0
  while (bits) {
    n++
    bits &= bits - 1n
  }
  return n
}
// These arrangements depend on a particular gesture or story image.
// Keep them authored. The same geometry checks apply to all 48 boards.
const composed: Partial<Record<number, Layout>> = {
  1: board('A1H E3V F9H', 'C3H E3V E6H'),
  2: board('D5H F2H A9H', 'D5H F2V D5V'),
  // The date is out of place. FROM fits immediately, but THREE has
  // to leave the top bar before the two five-letter words can cross.
  4: board('C1H C3H C9H', 'C3H E3V D5H'),
  // Both words turn in place. Either order works.
  5: board('D3V G4H B3V', 'B5H G4V B3V'),
  // Leave KITE exactly where the player last saw it. It now belongs
  // across the water. The two remaining arms accept LOST and LAST either way.
  6: board('C1H C9H B3V D7H', 'D4H D4V G2V D7H'),
  // One end of the call is already in place. YEARS fits either outline
  // until FIRST claims the long vertical slot.
  7: board('G2V A1V C1H I5V', 'G2V C4V C8H E3H'),
  // A ring closes around two empty squares. Every loose word has
  // two plausible seats. Only RING can complete the top right corner.
  8: board('A3V C4H I4V C1H', 'F4V C4H C6H C3V'),
  // Give the first empty board a single long spine. On the platform,
  // even the order of the two long pieces is an open question.
  10: board('A1H I3V B9H', 'F2V D3V B5H'),
  // The anchor on the train becomes movable on the platform. Put HANDS
  // where TRAIN was and the two sides of the handshake connect.
  13: board('E3V A1V I3V D9H', 'C4H A6H E3V G2V'),
  // MINE is still where it was on the platform. Give it to the larger
  // half of the pear, leaving the smaller one for HALF.
  14: board('C7H A2H A6V I4V G2V', 'C7H E3H G2V C4V B5H', 0),
  // STILL and SMALL look alike. COAT needs the A, not the I.
  11: board('C1H C9H I3V D5H', 'B7H B3H F3V D5H'),
  // The key starts in the pot's place. The E in BENEATH gives it away.
  16: board('I2V C5V F2V C9H', 'B5H E3H F2V C5V', 2),
  // Move WHOLE to free the first letter of SNOWS.
  18: board('I4V C3V C9H C1H', 'G4V C6H E4V C3V'),
  19: board('E7H C5H B9H F1V', 'G5V C5H D3V D3H'),
  // The first ring returns as a moon map, the beach and finally a window.
  // MAP closes the top of a tiny square. On the next page its three
  // letters cover RED precisely, until the player lifts it.
  20: board('C1H A3V I3V D9H', 'D4V C6H D4H F4V'),
  31: board('B9H C1H A3H I5V', 'F3V D4H D4V C6H'),
  // After the three-way exchange, TIP and TAP can stay either way round.
  46: board('I7V A3H E7H A5V B9H B1H', 'D5V B5V B7H G3H H3V B5H'),
  // Lift the map to uncover RED.
  21: board('C1H D4H D6H A3V', 'F2V H5V D6H D4H'),
  // The little corner can take TORN and TAIL in either order.
  22: board('D3H C1H D9H A1V G2V D7H', 'D3H B5H H5V B5V G2V G5H'),
  // Revisit the key's discovery. FIGHT can turn on its F, PAPER on its E.
  23: board('E9H F1H A2V D3H', 'D3H H3V B7H D3V'),
  38: board('I3V A7V D9H F1H F3V', 'C3H C6V F3V D1V C6H'),
  // A single shared pool. Which of the three four-letter words can
  // complete THOUGHT without stranding the other half?
  24: board('H2V A1H A9H F3V A7H', 'H2V D8H B5H B3V E2H', 0),
  // The map survives the repair. Three short pieces compete for the other arms.
  25: board('A3V I5V C1H F4H', 'F4V C6H C4V F4H'),
  // PAIR gives the A and TIE gives the E. Either clue alone fits two words.
  26: board('C1H D9H A3H I5V E4V', 'B6H G3V E4H C5V E4V', 4),
  // SORRY is in the wrong place. The first attempt at an apology
  // goes sideways, echoing the much earlier date on the envelope.
  27: board('I5V E3V C1H C9H', 'E7H D4H E3V B6H'),
  // Leave SORRY exactly where the player just put it. Turn it back around
  // the same O, this time to let SAY meet it at Y and RIGHT reach right.
  28: board('A5V D4H C1H C9H', 'C7H E3V D4H E6H'),
  // Let the player finish the hug in one gesture before the exchange
  // on the beach. STUCK bridges both pairs at the same instant.
  29: board('A3H E6H D1H C2V G5V', 'A3H E6H E3V C2V G5V'),
  // REACH and BEACH cross perfectly at C, but the R belongs at the top.
  30: board('C6H F3V I7V A1V', 'F3V C6H D5V C3H'),
  // Three steps into the air. Either long word can end at the shared S.
  32: board('C1H A1V E3H A5H A7H I4V', 'G1V C3V E3H A5H C9H G5V'),
  // The kite takes off with the same turn that unfolded the instructions.
  33: board('E2V B4V I3V G4V', 'E2V B4H E2H D7H'),
  34: board('A3V E1H I4V D2V', 'D2V F5V D3H C6H'),
  // SEA fits the S and ONE fits the E. Only SEE has both.
  // SEE starts where SEA goes. Two crossings can tell them apart here.
  35: board('A7H E7H A2V C9H B1H', 'E7H H3V F5V D5H B3H'),
  // LOOK and GONE appear to agree on O, just like REACH and BEACH.
  37: board('A6H B1H F5V H5V B5V', 'B5V D4H D3V I3V A6H'),
  // Both versions of the kitchen work. ONE and SEE each end in E.
  // Leave ONE and SEE hanging from their windows. This time only
  // their final E matters, so they can trade seats at the table.
  36: board('F5V H3V B1H D9H', 'F2V A8H A4H C4V'),
  // LOOKS, GIVES and SMALL can change places in three valid arrangements.
  39: board('A3V D6H I5V A1H A9H H1V', 'E4H F2V C8H B2H C4V H1V'),
  40: board('A4H A1H I4V G6V A9H B7H', 'A4H G1V A8H C3V A4V F2H', 0),
  // Four words vie for the smaller outline. BOTH and EACH share a final H.
  41: board('C2H F2V I7V B6V I1V D4V D9H', 'C2H F2V A3H A2V E8H H5V C2V', 0),
  // GONE has to leave before HERE can arrive.
  42: board('H6V D3H A3V I2V', 'D5H C7H F2V D3H'),
  // The E of BITE and the T of LAST together identify SWEET.
  43: board('C1H C9H A1V I1V I6V', 'H4V A6H E5H E3V C3V'),
  44: board('B1H C9H I4V D4V A2V', 'D5H B3V B7H D4V H1V'),
  // After two exchanges, three summers rotate through three places.
  45: board('B5H B7H H1V A1H B9H', 'H1V B5H B7H C3V C3H'),
  // One piece of blue paper becomes two letters, four words on each side.
  47: board('D1H G7H I2V C2V E9H A9H A1V E3V', 'D1H F5H A6H B3V F3V A6V H1V D4V', 0),
  // At the other end of the story, the whole first puzzle fits inside the last.
  48: board('I5V C1H A1V I1V F4H A9H D4V', 'C3H E3V E6H C5V C7H G5V A6H'),
}

// Make one proposal per meeting between a new word and an existing letter.
// Keeping coordinates relative to one fixed word removes translations from
// the search. The transpose then accounts for its other possible direction.
function crosswords(words: string[], allowCycles = false) {
  const seen = new Set<string>()
  const result: Placement[][] = []
  const root = words.reduce((a, w, i) => (w.length > words[a].length ? i : a), 0)
  const board = new Map<number, Placement & { letter: string; crossed?: boolean }>()
  const placed = Array<Placement | null>(words.length).fill(null)
  const start = { x: 0, y: 0, vertical: false }
  placed[root] = start
  for (const p of cells(words[root], start)) board.set(key(p.x, p.y), { ...p, vertical: false })
  function visit(left: number, x0: number, x1: number, y0: number, y1: number) {
    if (!left) {
      // A diagonal-only touch makes the silhouette branch at a point.
      for (const k of board.keys()) {
        if (board.has(k + 32)) continue
        if ((board.has(k + 31) && !board.has(k - 1)) || (board.has(k + 33) && !board.has(k + 1))) return
      }
      const shape = placed.map(p => {
        assert(p)
        return { ...p, x: p.x - x0, y: p.y - y0 }
      })
      result.push(
        shape,
        shape.map(p => ({ x: p.y, y: p.x, vertical: !p.vertical })),
      )
      return
    }
    // Recursive placements temporarily add cells. Snapshot this board once
    // for all the remaining words so each search starts from the same anchors.
    const anchors = [...board.values()]
    for (let index = 0; index < words.length; index++) {
      if (placed[index]) continue
      const word = words[index]
      for (const anchor of anchors) {
        if (anchor.crossed) continue
        const vertical = !anchor.vertical
        const step = vertical ? 32 : 1
        const side = vertical ? 1 : 32
        for (let k = word.indexOf(anchor.letter); k !== -1; k = word.indexOf(anchor.letter, k + 1)) {
          const x = anchor.x - (vertical ? 0 : k)
          const y = anchor.y - (vertical ? k : 0)
          const loX = Math.min(x0, x),
            loY = Math.min(y0, y)
          const hiX = Math.max(x1, x + (vertical ? 0 : word.length - 1))
          const hiY = Math.max(y1, y + (vertical ? word.length - 1 : 0))
          if (hiX - loX >= N || hiY - loY >= N) continue
          const first = key(x, y)
          if (board.has(first - step) || board.has(first + word.length * step)) continue
          const matches = []
          const empty = []
          let fits = true
          for (let i = 0; i < word.length; i++) {
            const id = first + i * step
            const other = board.get(id)
            if (other) {
              if (other.vertical === vertical || other.crossed || other.letter !== word[i]) {
                fits = false
                break
              }
              matches.push(other)
            } else {
              if (board.has(id - side) || board.has(id + side)) {
                fits = false
                break
              }
              empty.push(i)
            }
          }
          if (!fits || (!allowCycles && matches.length > 1)) continue
          placed[index] = { x, y, vertical }
          const signature = placed.map(p => (p ? key(p.x, p.y) * 2 + Number(p.vertical) : '')).join(',')
          if (!seen.has(signature)) {
            seen.add(signature)
            for (const p of matches) p.crossed = true
            for (const i of empty)
              board.set(first + step * i, {
                x: x + (vertical ? 0 : i),
                y: y + (vertical ? i : 0),
                letter: word[i],
                vertical,
              })
            visit(left - 1, loX, hiX, loY, hiY)
            for (const i of empty) board.delete(first + step * i)
            for (const p of matches) p.crossed = false
          }
          placed[index] = null
        }
      }
    }
  }
  visit(words.length - 1, 0, words[root].length - 1, 0, 0)
  return result
}

// Cache every straight run of a given length and its one-cell buffer.
const stripCache = new Map<number, Strip[]>()
function strips(length: number) {
  const cached = stripCache.get(length)
  if (cached) return cached
  const all: Strip[] = []
  for (const vertical of [false, true])
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const p = { x, y, vertical }
        const points = cells('x'.repeat(length), p)
        if (!valid(points[length - 1])) continue
        const bits = mask(points)
        all.push({
          p,
          bits,
          buffer: bits | mask(points.flatMap(neighbors)),
          cx: x + (vertical ? 0 : (length - 1) / 2) - 4,
          cy: y + (vertical ? (length - 1) / 2 : 0) - 4,
        })
      }
  stripCache.set(length, all)
  return all
}

const used = new Set<bigint>()
const center = (points: Pos[], axis: keyof Pos) => points.reduce((sum, p) => sum + p[axis], 0) / points.length
// Rank silhouettes by visual balance and density. Later puzzles may shift
// one cell off center when doing so leaves more room around the loose words.
function designs(words: string[], shapes: Placement[][], number: number) {
  const offsets = (size: number) => {
    const mid = (N - size) / 2
    const bound = number >= 18 && Number.isInteger(mid) && size > 4 ? 1 : 0.5
    return Array.from({ length: N - size + 1 }, (_, i) => i).filter(i => Math.abs(i - mid) <= bound)
  }
  const targets: Target[] = []
  for (const shape of shapes) {
    const ps = shape.map((p, i) => cells(words[i], p))
    const all = ps.flat()
    const w = 1 + Math.max(...all.map(p => p.x)),
      h = 1 + Math.max(...all.map(p => p.y))
    const mx = center(all, 'x') - (w - 1) / 2,
      my = center(all, 'y') - (h - 1) / 2
    const skew = Math.abs(w - h)
    const complexity = (Math.max(0, w - 7) ** 2 + Math.max(0, h - 7) ** 2) * 13
    const size = Math.abs(w * h - (all.length - words.length + 1) * 1.75)
    const silhouette = mask(all)
    const score =
      complexity +
      1.8 * skew +
      size * 0.33 +
      3 * (mx ** 2 + my ** 2) +
      (used.has(silhouette) ? 24 : 0) +
      (w < h === (number % 2 === 0) ? 0 : 1.2)
    for (const dx of offsets(w)) {
      for (const dy of offsets(h)) {
        const solution = shape.map(p => ({ ...p, x: p.x + dx, y: p.y + dy }))
        const bits = silhouette << BigInt(dx + dy * N)
        const cost =
          score +
          4 * ((dx - (N - w) / 2) ** 2 + (dy - (N - h) / 2) ** 2) +
          1.4 * (Math.abs(mx + dx - (N - w) / 2) + Math.abs(my + dy - (N - h) / 2))
        targets.push({ solution, bits, silhouette, cost })
      }
    }
  }
  return targets.sort((a, b) => a.cost - b.cost)
}

// Arrange the unplaced words in the negative space around the silhouette.
// Beam search keeps the most legible, evenly distributed partial layouts.
function stage(words: string[], target: Target, number: number, seated: number) {
  const { solution, bits } = target
  const indices = words
    .map((_, i) => i)
    .filter(i => i !== seated)
    .sort((a, b) => words[b].length - words[a].length)
  // The first empty board in the attic has one turn.
  const firstEmpty = number === 17
  const desiredTurns = firstEmpty ? 1 : Math.min(indices.length - 1, Math.floor((number + 3) / 10) + 1)
  // Each unseated index is overwritten as its strip enters the beam.
  const start = solution.slice()
  let base = 0,
    buffer = 0n
  if (seated !== -1) {
    const anchor = solution[seated]
    start[seated] = anchor
    const ps = cells(words[seated], anchor)
    buffer = mask(ps.flatMap(neighbors))
    const links = solution.reduce((sum, p, i) => sum + (i !== seated && mask(cells(words[i], p)) & mask(ps) ? 1 : 0), 0)
    base = 1.1 * Math.hypot(center(ps, 'x') - 4, center(ps, 'y') - 4) - 1.5 * links
  }
  let beam = [{ start, buffer, score: base, cx: 0, cy: 0, rotations: 0, sites: 0 }]
  for (const i of indices) {
    const options = strips(words[i].length)
      .filter(s => !(bits & s.bits))
      .map(s => {
        const distance = Math.hypot(s.cx, s.cy)
        const touching = count(s.buffer & bits)
        const sector = Math.round((Math.atan2(s.cy, s.cx) * 4) / Math.PI) + 4
        const site = 1 << (sector % 8)
        const rotation = Number(s.p.vertical !== solution[i].vertical)
        const score =
          (firstEmpty && i === indices[0] ? 25 * rotation : 0) +
          touching * 9 +
          Math.abs(distance - 4.25) * 1.5 +
          (s.p.vertical ? 0.45 : 0)
        return { ...s, score, rotation, site }
      })
    const next = []
    for (const b of beam) {
      for (const s of options) {
        if (b.buffer & s.bits) continue
        const cx = b.cx + s.cx,
          cy = b.cy + s.cy
        const rotations = b.rotations + s.rotation
        const sites = b.sites | s.site
        const score = b.score + s.score + (sites === b.sites ? 5 : 0)
        const rank = score + Math.hypot(cx, cy) * 0.55 + 2 * Math.max(0, rotations - desiredTurns)
        next.push({ start: b.start, s, buffer: b.buffer | s.buffer, score, cx, cy, rotations, sites, rank })
      }
    }
    if (!next.length) return null
    next.sort((a, b) => a.rank - b.rank)
    beam = next.slice(0, 65).map(b => ({ ...b, start: b.start.with(i, b.s.p) }))
  }
  let best = null
  for (const b of beam) {
    const cost = target.cost + b.score + Math.abs(b.rotations - desiredTurns) * 3 + Math.hypot(b.cx, b.cy) * 1.2
    if (!best || cost < best.cost) best = { cost, start: b.start, solution, silhouette: target.silhouette }
  }
  return best
}

// Shape a few key discoveries without changing the rules. On the train,
// two words can trade places. Shortcut brings that idea back with no
// false openings.
const openings: Partial<Record<number, { seat: string; falseStarts: number; solutions: number }>> = {
  12: { seat: 'TRAIN', falseStarts: 1, solutions: 2 },
  15: { seat: 'EVEN', falseStarts: 0, solutions: 2 },
}

function makeLayout(verse: Verse, number: number) {
  if (composed[number]) return composed[number]
  const words = verse.words
  const plain = crosswords(words)
  const shapes = plain.length ? plain : crosswords(words, true)
  if (!shapes.length) return null
  const candidates = designs(words, shapes, number)
  // The first chapter teaches crossings with a movable word already in
  // place. Occasional fixed words break up the loose-board challenges.
  const lock = [9, 12, 27, 32].includes(number)
  const seated = number <= 16 || lock || [21, 25].includes(number)
  const opening = openings[number]
  const anchors = opening ? [words.indexOf(opening.seat)] : seated ? words.map((_, i) => i) : [-1]
  let best = null
  for (const target of candidates.slice(0, 80)) {
    if (best && target.cost > best.cost + 5) break
    for (const i of anchors) {
      const layout = stage(words, target, number, i)
      if (layout && opening) {
        const graph = storyGraph({ ...verse, ...layout, fixed: [] })
        if (graph.solutions !== (opening.solutions ?? 1) || graph.falseStarts !== opening.falseStarts) continue
      }
      if (layout && (!best || layout.cost < best.cost)) best = { ...layout, fixed: lock ? [i] : [] }
    }
  }
  if (!best) return null
  used.add(best.silhouette)
  return best
}

function validate({ words }: Pick<Level, 'words'>, { start, solution, fixed }: Layout) {
  let occupied = 0n,
    free = 0n
  const grid = new Map<number, string>()
  for (const [i, p] of solution.entries()) {
    const ps = cells(words[i], p)
    assert(ps.every(valid))
    for (const pos of ps) {
      const k = key(pos.x, pos.y)
      assert(!grid.has(k) || grid.get(k) === pos.letter)
      grid.set(k, pos.letter)
    }
    occupied |= mask(ps)
  }
  // Every visible run must correspond to exactly one word. Otherwise an
  // accidental two-letter run can turn an intersection into a false slot.
  const actual = []
  for (const k of grid.keys()) {
    for (const step of [1, 32]) {
      if (grid.has(k - step) || !grid.has(k + step)) continue
      let run = ''
      for (let j = k; grid.has(j); j += step) run += grid.get(j)
      actual.push(run)
    }
  }
  assert.deepEqual(actual.sort(), [...words].sort(), 'ambiguous slot contour')
  for (const [i, p] of start.entries()) {
    const ps = cells(words[i], p)
    assert(ps.every(valid))
    const bits = mask(ps)
    const seated = solution.some((q, j) => equal(p, q) && words[j].length === words[i].length)
    // Already fitted words may form a real, matching crossing. Preserve
    // the breathing room around every loose strip.
    if (bits & free) {
      assert(seated)
      for (const [j, q] of start.slice(0, i).entries()) {
        const other = cells(words[j], q)
        if (!(bits & (mask(other) | mask(other.flatMap(neighbors))))) continue
        assert(bits & mask(other), words[i] + ' touches ' + words[j])
        assert(!conflicts(words[i], p, words[j], q))
        assert(solution.some((slot, k) => equal(slot, q) && words[k].length === words[j].length))
      }
    }
    if (!seated && bits & occupied) {
      // A staged word may rest on one pivot if turning puts it in its slot.
      const target = cells(words[i], solution[i])
      assert.equal(count(bits & occupied), 1)
      assert(p.vertical !== solution[i].vertical && ps.some((c, k) => c.x === target[k].x && c.y === target[k].y))
    }
    free |= bits | mask(ps.flatMap(neighbors))
  }
  for (const i of fixed) assert(equal(start[i], solution[i]))
  return words.join('').length - grid.size - (words.length - 1)
}

function show(verse: Verse, layout: Layout, n: number) {
  const { words, title } = verse
  const { start, solution, fixed } = layout
  const grid = Array.from({ length: N }, () => Array<string>(N).fill('·'))
  for (const [i, p] of solution.entries()) for (const c of cells(words[i], p)) grid[c.y][c.x] = '□'
  for (const [i, p] of start.entries()) for (const c of cells(words[i], p)) grid[c.y][c.x] = c.letter
  console.log(n, title, words.join(' '), fixed)
  console.log(grid.map(r => r.join(' ')).join('\n'))
}

export { code, crosswords, designs, validate }

if (import.meta.main) {
  const rendered = []
  const missing = []
  for (const [i, verse] of verses.entries()) {
    if (levelFilter && i + 1 > levelFilter) break
    const layout = makeLayout(verse, i + 1)
    if (!layout) {
      missing.push([i + 1, verse.title, verse.words.join(' ')])
      continue
    }
    const rings = validate(verse, layout)
    if (rings > 0) console.log('Ring on level', i + 1)
    if (preview && (!levelFilter || levelFilter === i + 1)) show(verse, layout, i + 1)
    const { start, solution, fixed } = layout
    const fixedArg = fixed.length ? ', ' + fixed[0] : ''
    rendered.push(
      `  layout('${start.map(code).join(' ')}', '${solution.map(code).join(' ')}'${fixedArg}), // ${i + 1}. ${verse.title}`,
    )
  }
  if (missing.length) {
    console.log('No clean solution for', missing)
    process.exitCode = 1
  } else if (!preview) {
    const file = `// Generated by scripts/generate-layouts.ts. Coordinates run from A1 to I9.
import { layout, type Layout } from './layout.ts'

export const layouts: Layout[] = [
${rendered.join('\n')}
]
`
    await writeFile('src/game/layouts.ts', file)
    console.log('Wrote', rendered.length, 'layouts')
  }
}
