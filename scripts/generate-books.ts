import type { Level, Placement, Pos } from '../src/game/types.ts'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { bibleBoards, verifyJourney, type Deal } from './bible-boards.ts'
import { books, type Step, type Page } from '../src/books/catalog.ts'
import { layout } from '../src/game/layout.ts'
import { layouts } from '../src/game/layouts.ts'
import { verses } from '../src/game/verses.ts'
import { deal } from '../src/game/deal.ts'
import { storyGraph } from './story-graph.ts'
import { code, crosswords, designs, validate } from './generate-layouts.ts'
import { getHint } from '../src/game/hints.ts'
import { analyze, canPlace, cells, samePlacement, slotMoves } from '../src/game/rules.ts'

// Same sequence of decisions across translations, with room for the
// geometry to vary. A shared outline is introduced before an empty pair.
// Keep this baseline independent of rewrites to the story. A chapter can
// still explicitly opt into a numbered scene's live profile.
const introduction: Step[] = [
  { moves: 2, forks: 0 },
  { moves: 2, forks: 1 },
  { moves: 3, forks: 2 },
  { moves: 3, forks: 1, split: true },
  { moves: 3, forks: 2, solutions: 2 },
  { moves: 4, forks: 3, subtle: 2 },
  { moves: 4, forks: 4, split: true, subtle: 4 },
  { moves: 4, forks: 3, solutions: 2 },
]
function profile(step: Step): Exclude<Step, number> {
  if (typeof step !== 'number') return step
  assert(layouts[step - 1], 'Unknown story level ' + step)
  const level = { ...verses[step - 1], ...layouts[step - 1] }
  const { loose, forks, subtle, solutions } = storyGraph(level)
  return { moves: loose, forks, solutions, subtle, split: analyze(level, level.solution).groups.length > 1 }
}

function subsets(ids: number[], n: number): number[][] {
  if (!n) return [[]]
  return ids.flatMap((i, k) => subsets(ids.slice(k + 1), n - 1).map(rest => [i, ...rest]))
}

// Combine two independent crosses, leaving a full cell of air between them.
function pairs(words: string[]) {
  const shapes: Placement[][] = []
  const ids = words.map((_, i) => i)
  for (const j of [1, 2, 3]) {
    const a = [0, j],
      b = ids.filter(i => !a.includes(i))
    const options = (indices: number[]) => crosswords(indices.map(i => words[i]))
    for (const left of options(a))
      for (const right of options(b)) {
        const points = (shape: Placement[], group: number[]) => shape.flatMap((p, i) => cells(words[group[i]], p))
        const l = points(left, a),
          r = points(right, b)
        for (let x = -8; x <= 8; x++)
          for (let y = -8; y <= 8; y++) {
            const shifted = r.map(p => ({ x: p.x + x, y: p.y + y }))
            const all = [...l, ...shifted]
            const bounds = (key: keyof Pos) => Math.max(...all.map(p => p[key])) - Math.min(...all.map(p => p[key]))
            if (
              bounds('x') > 8 ||
              bounds('y') > 8 ||
              l.some(p => shifted.some(q => Math.abs(p.x - q.x) < 2 && Math.abs(p.y - q.y) < 2))
            )
              continue
            shapes.push(
              ids.map(i => {
                const p = a.includes(i) ? left[a.indexOf(i)] : right[b.indexOf(i)]
                return {
                  x: p.x + (a.includes(i) ? 0 : x) - Math.min(0, x),
                  y: p.y + (a.includes(i) ? 0 : y) - Math.min(0, y),
                  vertical: p.vertical,
                }
              }),
            )
          }
      }
  }
  return shapes
}

function compile(page: Page, index: number, used: Set<bigint>, step: Step, positions?: Deal) {
  const [title, line, pieces] = page
  const words = pieces.split(' ')
  assert.equal(line, line.normalize('NFC'), title)
  const tokens = line.toUpperCase().match(/\p{L}+/gu) ?? []
  assert.equal(new Set(words).size, words.length, title)
  for (const word of words) {
    assert.match(word, /^[A-ZÀ-ÖØ-Þ]{2,8}$/, title)
    assert.equal(tokens.filter(t => t === word).length, 1, title + ' must contain ' + word + ' once')
  }
  if (positions) {
    const level = { title, line, words, ...layout(...positions) }
    const g = storyGraph(level)
    const bits = level.solution
      .flatMap((p, i) => cells(words[i], p))
      .reduce((m, c) => m | (1n << BigInt(c.x + 9 * c.y)), 0n)
    return verify({ level, g, bits }, used)
  }
  const goal = profile(step)
  assert(!goal.split || words.length === 4 || goal.outline, title + ' needs an authored outline for larger splits')
  assert(goal.moves >= 1 && goal.moves <= words.length, title + ' has too few pieces')
  const starters = subsets(
    words.map((_, i) => i),
    words.length - goal.moves,
  )
  let candidates
  if (goal.outline) {
    // Large or specially staged shapes can be drawn by hand and checked
    // against exactly the same playability and difficulty requirements.
    const { solution } = layout(goal.outline, goal.outline)
    assert.equal(solution.length, words.length, title)
    const bits = solution.flatMap((p, i) => cells(words[i], p)).reduce((m, c) => m | (1n << BigInt(c.x + 9 * c.y)), 0n)
    candidates = [{ solution, bits, cost: 0 }]
  } else {
    const shapes = goal.split ? pairs(words) : crosswords(words, true)
    candidates = designs(words, shapes, index + 1).slice(0, 240)
  }
  let best: (Candidate & { score: number }) | undefined
  for (const target of candidates) {
    if (best && best.score <= target.cost) break
    if (used.has(target.bits)) continue
    for (const seats of starters) {
      const level = { title, line, words, solution: target.solution, fixed: [] }
      const start = deal(level, seats)
      if (!start) continue
      if (
        index === 0 &&
        goal.moves === 2 &&
        words.some(
          (_, k) => !seats.includes(k) && !slotMoves({ ...level, start }, start, k).some(m => m.crossings.length),
        )
      )
        continue
      const g = storyGraph({ ...level, start })
      if (g.loose !== goal.moves || g.park || (goal.split && !g.shared)) continue
      const score =
        target.cost +
        Math.abs(g.forks - goal.forks) * 50 +
        Math.abs(g.solutions - (goal.solutions ?? 1)) * 150 +
        Math.abs(g.subtle - (goal.subtle ?? 0)) * 2
      if (!best || best.score > score) best = { score, level: { ...level, start }, g, bits: target.bits }
    }
  }
  assert(best, 'No playable layout for ' + title)
  const { g } = best
  assert.equal(g.solutions, goal.solutions ?? 1, title + ' has the wrong number of solutions')
  assert(Math.abs(g.forks - goal.forks) <= 1, title + ' needs different opening choices')
  return verify(best, used)
}

type Candidate = { level: Level; g: ReturnType<typeof storyGraph>; bits: bigint }
function verify({ level, g, bits }: Candidate, used: Set<bigint>): { g: Candidate['g']; deal: Deal } {
  const { title } = level
  assert(!used.has(bits), title + ' repeats an outline')
  used.add(bits)
  validate(level, level)
  assert(
    level.start.every((p, i) => canPlace(level, level.start, i, p)),
    title,
  )
  assert(g.finishes.length > 0, title)
  assert(
    analyze(level, level.solution).groups.every(group => group.length >= 2),
    title,
  )
  for (const finish of g.finishes) {
    assert(analyze(level, finish).won, title)
    // Check the alternate finishes against real occupied cells. A loose
    // strip in the way could make a graph solution physically unreachable.
    if (g.solutions === 1) continue
    let board = level.start
    for (let i = 0; i < g.loose; i++) {
      const k = finish.findIndex((p, j) => !samePlacement(board[j], p) && canPlace(level, board, j, p))
      assert(k >= 0, title + ' has a blocked alternative')
      board = board.with(k, finish[k])
    }
    assert(analyze(level, board).won, title)
  }
  let board = level.start
  for (let i = 0; i < g.loose; i++) {
    const move = getHint(level, board)
    assert(move && canPlace(level, board, move.index, move.to), title)
    board = board.with(move.index, move.to)
  }
  assert(analyze(level, board).won, title)
  console.log(title, g.loose, g.forks, g.shared, g.subtle, g.solutions)
  return { g, deal: [level.start.map(code).join(' '), level.solution.map(code).join(' ')] }
}

const output: Record<string, Deal[]> = {}
for (const book of books) {
  assert.match(book.id, /^[a-z][a-z0-9-]+$/)
  assert(!Object.hasOwn(output, book.id), 'Duplicate collection ID')
  console.log(book.title, '· moves / forks / shared / subtle / solutions')
  const used = new Set<bigint>()
  for (const chapter of book.chapters) {
    assert(chapter.art >= 0 && chapter.art < 6 && Number.isInteger(chapter.art))
    assert(chapter.pages.length >= 2 && chapter.pages.length === book.chapters[0].pages.length)
    assert.equal(chapter.pages.length, (chapter.progression ?? introduction).length, chapter.title)
  }
  const staged = bibleBoards.get(book.id)
  const compiled = book.chapters.flatMap((chapter, c) =>
    chapter.pages.map((page, i) => {
      return compile(page, i, used, (chapter.progression ?? introduction)[i], staged?.[c]?.[i])
    }),
  )
  if (staged) verifyJourney(book, compiled)
  output[book.id] = compiled.map(x => x.deal)
}
const file = 'src/books/deals.json'
if (process.argv.includes('--check'))
  assert.deepEqual(output, JSON.parse(await readFile(file, 'utf8')), 'Run npm run books to update the deals')
else await writeFile(file, JSON.stringify(output, null, 2) + '\n')
