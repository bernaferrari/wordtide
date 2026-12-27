import { discoveries, storyGraph } from './story-graph.ts'
import { getHint } from '../src/game/hints.ts'
import { placed } from '../src/game/pieces.ts'
import assert from 'node:assert/strict'
import { chapters, directorsCut, levels, otherReadings, reading } from '../src/game/levels.ts'
import { layouts } from '../src/game/layouts.ts'
import { contour } from '../src/game/contour.ts'
import { alignedTurn, keyOf, turn } from '../src/game/movement.ts'
import { analyze, canPlace, cells, samePlacement, slotMoves } from '../src/game/rules.ts'
import { colorClass } from '../src/game/tones.ts'
import { shapeFor } from '../src/game/shapes.ts'
import type { Level, Placement, Pos } from '../src/game/types.ts'

// Verify there is a path from the actual opening without hints, parking moves
// or moving a word twice. A turn followed by a drag counts as one placement.
function reachable(level: Level, board: Placement[]): boolean {
  if (analyze(level, board).won) return true
  return level.solution.some((target, index) => {
    const from = board[index]
    if (samePlacement(from, target) || !canPlace(level, board, index, target)) return false
    if (target.vertical !== from.vertical && !turn(level, board, index, 0)) return false
    const next = placed(level, board, index, target)
    return reachable(level, next)
  })
}

const slotKey = (p: Placement, length: number) => [p.x, p.y, p.vertical, length].join(',')

// Recover every apparent slot from the silhouette alone. A stray two-letter
// run or two words running side by side would otherwise suggest a false slot.
function readSlots(mask: boolean[][]) {
  const runs: string[] = []
  mask.forEach((row, y) =>
    row.forEach((inside, x) => {
      if (!inside) return
      for (const vertical of [false, true]) {
        const dx = vertical ? 0 : 1
        const dy = vertical ? 1 : 0
        if (mask[y - dy]?.[x - dx]) continue
        let length = 1
        while (mask[y + dy * length]?.[x + dx * length]) length++
        if (length > 1) runs.push(slotKey({ x, y, vertical }, length))
      }
    }),
  )
  return runs.sort()
}

function checkShape(level: Level) {
  const { title, words, solution } = level
  const mask = shapeFor(level)
  assert(mask.length === 9 && mask.every(row => row.length === 9), title)
  const filled = new Set(solution.flatMap((p, i) => cells(words[i], p).map(keyOf)))
  for (const [y, row] of mask.entries()) {
    for (const [x, inside] of row.entries()) {
      assert.equal(inside, filled.has(keyOf({ x, y })), title + ' has a stray or missing square')
      if (!x || !y) continue
      const diagonal = mask[y - 1][x - 1]
      const above = mask[y - 1][x]
      const left = row[x - 1]
      assert(!(inside === diagonal && above === left && inside !== above), title + ' has a diagonal pinch')
    }
  }
  const expected = solution.map((p, i) => slotKey(p, words[i].length)).sort()
  assert.deepEqual(readSlots(mask), expected, title + ' has misleading slots')
  const path = contour(mask)
  assert(path.startsWith('M') && path.endsWith('Z') && !path.includes('NaN'), title + ' has a broken path')
  return path
}

assert.equal(chapters.length, 6)
assert.equal(levels.length, chapters.length * 8)
assert.equal(layouts.length, levels.length)
assert.equal(new Set(levels.map(level => level.title)).size, levels.length)
const exchanges = ['Eleven Fifty', 'Older', 'Three Summers']
const split = ['Long Silence', 'Peace Offering', 'The Wreck', 'The Wait', 'Look Up', 'Landing', 'Our Turn']
const paths = new Set<string>()
for (const level of levels) {
  const { title, words, start, solution, fixed } = level
  assert(words.length >= 3, title)
  assert.equal(new Set(words).size, words.length, title)
  assert.equal(start.length, words.length, title)
  assert.equal(solution.length, words.length, title)
  assert(
    fixed.every(i => Number.isInteger(i) && i >= 0 && i < words.length),
    title,
  )
  const reveal = level.line.toUpperCase().match(/[A-Z]+/g) ?? []
  const occupied: (Pos & { index: number })[] = []
  for (const [i, word] of words.entries()) {
    assert.match(word, /^[A-Z]{3,7}$/, title)
    assert.equal(reveal.filter(token => token === word).length, 1, title + ' must highlight ' + word + ' once')
    assert(canPlace(level, start, i, start[i]), title + ' starts with an invalid placement')
    assert(canPlace(level, solution, i, solution[i]), title + ' has an invalid solution')
    const tiles = cells(word, start[i])
    if (level.linked?.[1] === i) {
      const other = level.linked[0]
      const otherTiles = cells(words[other], start[other])
      assert(tiles.some(c => otherTiles.some(q => keyOf(q) === keyOf(c))))
    }
    const joined = new Set(occupied.filter(p => tiles.some(t => keyOf(p) === keyOf(t))).map(p => p.index))
    for (const { x, y } of tiles) {
      assert(
        occupied.every(p => joined.has(p.index) || Math.abs(x - p.x) + Math.abs(y - p.y) > 1),
        title + ' starts with touching words',
      )
    }
    occupied.push(...tiles.map(t => ({ ...t, index: i })))
    if (solution.some((p, j) => words[j].length === word.length && samePlacement(start[i], p))) continue
    const overlaps = tiles.filter(p => shapeFor(level)[p.y][p.x])
    if (overlaps.length) {
      // A partial overlap must be an actual tap-to-fit pivot.
      const rotated = turn(level, start, i, tiles.indexOf(overlaps[0]))
      assert(overlaps.length === 1 && rotated && samePlacement(rotated, solution[i]), title + ' obscures a slot')
    }
  }

  assert(!analyze(level, start).won, title + ' starts solved')
  const result = analyze(level, solution)
  assert(result.won, title + ' has no valid solution')
  assert.equal(result.groups.length, title === 'The Run' ? 3 : split.includes(title) ? 2 : 1, title)
  assert(
    result.groups.every(group => group.length >= 2),
    title + ' has an isolated word',
  )
  if (exchanges.includes(title)) {
    assert(!reachable(level, start))
    // There must be room to slide one strip clear without rotating it.
    const mask = shapeFor(level)
    assert(
      start.some((p, i) =>
        Array.from({ length: 9 }, (_, x) => x).some(n => {
          const to = p.vertical ? { ...p, x: n } : { ...p, y: n }
          return (
            canPlace(level, start, i, to) &&
            cells(words[i], to).every(c => !mask[c.y][c.x]) &&
            reachable(level, start.with(i, to))
          )
        }),
      ),
    )
  } else assert(reachable(level, start), title + ' requires clearing a blocker before play')
  const path = checkShape(level)
  assert(!paths.has(path), title + ' repeats an earlier outline')
  paths.add(path)
}
console.log(`Checked ${levels.length} playable puzzles and distinct outlines in ${chapters.length} chapters.`)

// Keep the opening easy. Check difficulty with two things a player actually
// sees: how many pieces are loose, and how many same-size slots compete.
const loose = levels.map(({ start, solution }) => start.filter((p, i) => !samePlacement(p, solution[i])).length)
assert.deepEqual(loose.slice(0, 8), [2, 2, 2, 3, 2, 3, 3, 3])
// The hug is the single interlude. Keep the boards immediately before
// and after it within the same difficulty band.
const interlude = 28
assert.equal(loose[interlude], 1)
const regular = loose.filter((_, i) => i !== interlude)
assert(regular.every((n, i) => !i || Math.abs(n - regular[i - 1]) <= 1))
assert.equal(loose.at(-1), 7)
const totals = chapters.map((_, i) => loose.slice(i * 8, i * 8 + 8).reduce((a, b) => a + b))
const means = totals.map((sum, i) => (i === Math.floor(interlude / 8) ? (sum - 1) / 7 : sum / 8))
assert(means.every((n, i) => !i || (n > means[i - 1] && n <= means[i - 1] + 1)))
for (const [i, level] of levels.entries()) {
  const { start, solution, words } = level
  const ambiguous = words.filter((_, j) => !samePlacement(start[j], solution[j]))
  for (const word of ambiguous) {
    const competing = ambiguous.filter(w => w.length === word.length)
    assert(
      competing.length <= (i < 7 && i !== 5 ? 2 : i < 25 ? 3 : 4),
      'Too many equal-length choices in ' + level.title,
    )
  }
}
console.log('Loose words per eight-puzzle chapter:', totals.join(', '))

// The opening of each scene has to remember what the player just did.
// For a variable ending, the handoff must work in BOTH readings.
for (const [number, word] of [
  [6, 'KITE'],
  [13, 'TRAIN'],
  [14, 'MINE'],
  [21, 'MAP'],
  [28, 'SORRY'],
  [36, 'SEE'],
  [36, 'ONE'],
] as const) {
  const before = levels[number - 2]
  const after = levels[number - 1]
  const from = before.words.indexOf(word)
  const to = after.words.indexOf(word)
  assert(from >= 0 && to >= 0)
  assert.equal(colorClass(before, from), colorClass(after, to))
  for (const finish of storyGraph(before).finishes)
    assert.deepEqual(after.start[to], finish[from], word + ' changed places between pages')
  assert(!samePlacement(after.start[to], after.solution[to]), word + ' must move this time')
}
assert.deepEqual(levels[11].fixed, [levels[11].words.indexOf('TRAIN')])
assert(!levels[12].fixed.length)
assert.deepEqual(levels[20].start[1], levels[20].solution[3])
assert.deepEqual(levels[27].solution[1], levels[26].start[1])
for (const index of [26, 27])
  assert.deepEqual(alignedTurn(levels[index], levels[index].start, 1), levels[index].solution[1])
assert.deepEqual(levels[34].start[1], levels[34].solution[0])
assert.equal(storyGraph(levels[34]).solutions, 1)
assert.equal(storyGraph(levels[35]).solutions, 2)
assert.deepEqual(
  analyze(levels[46], levels[46].solution).groups.map(group => group.length),
  [4, 4],
)

// The opening repeats a gesture once. Later boards should vary the
// choices, even when a chapter keeps the same number of loose pieces.
const graphs = levels.map(storyGraph)
for (const [i, graph] of graphs.entries()) {
  assert.equal(graph.park, exchanges.includes(levels[i].title))
  assert.equal(graph.loose, loose[i] + Number(graph.park), levels[i].title + ' has no direct filling')
  assert(!levels[i].stars && !levels[i].openWater && !levels[i].fog && !levels[i].linked)
  if (i >= 2) {
    assert(
      graph.pattern !== graphs[i - 1].pattern || graph.pattern !== graphs[i - 2].pattern,
      'Three consecutive puzzles have the same decision pattern at ' + levels[i].title,
    )
  }
}
// A wall of forced moves and a genuine choice can have the same
// number of opening moves. Check ambiguity for each individual word.
assert.equal(graphs[0].forks, 0)
assert(graphs.slice(0, 8).every(g => g.subtle === 0))
assert(graphs[46].forks === 7 && graphs[46].subtle >= 4)
assert(graphs[47].forks === 7 && graphs[47].subtle >= 4)
assert(graphs.slice(-8).filter(g => g.subtle > 0).length >= 4)
assert.equal(graphs[11].solutions, 2)
assert.equal(graphs[14].solutions, 2)
assert.equal(graphs[14].falseStarts, 0)
console.log('Distinct patterns of slot choices:', new Set(graphs.map(g => g.pattern)).size)

// Physical arrangements matter too. Two graphs can look alike while one
// board swings shut and the other asks the player to find a bridge.
const key = levels[15]
assert.deepEqual(
  key.words.filter((_, i) => slotMoves(key, key.start, i).length),
  ['KEY'],
)
assert.deepEqual(key.start[key.words.indexOf('KEY')], key.solution[key.words.indexOf('POT')])
for (const [id, word] of [
  [23, 'FIGHT'],
  [38, 'PAPER'],
] as const) {
  const level = levels[id - 1]
  const i = level.words.indexOf(word)
  assert(level.solution.some(p => samePlacement(level.start[i], p)))
  assert.deepEqual(alignedTurn(level, level.start, i), level.solution[i])
}
for (const n of [8, 20, 31, 46]) {
  const l = levels[n - 1]
  assert.equal(analyze(l, l.solution).crossings.length, l.words.length)
  assert.equal(contour(shapeFor(l)).split('M').length - 1, 2)
}
assert.deepEqual(levels.at(-1)!.words.slice(0, 3), levels[0].words)
assert.deepEqual(levels.at(-1)!.solution.slice(0, 3), levels[0].solution)

// Keep the opening kind. Later chapters should need more than following
// forced fits, with a breather after the double reversal on the beach.
const decisions = levels.map(discoveries)
assert(decisions.slice(0, 3).every(result => result.single))
// The postmark is already in the wrong place. Unfold both arms of the
// instruction, then discover the first two readings of the lost kite.
assert.deepEqual(levels[3].start[1], levels[3].solution[0])
assert(!decisions[3].keep && decisions[4].safe)
assert(graphs[5].solutions === 2 && graphs[5].forks === 3 && graphs[5].subtle === 0)
assert(!decisions[7].single && graphs[7].forks === 3)
assert.deepEqual(levels[26].start[1], levels[26].solution[2])
assert(!decisions[26].keep)
assert(decisions[interlude].safe && graphs[interlude].loose === 1)
assert(decisions.filter(result => result.single).length <= 14)
assert(decisions.filter(result => !result.keep).length >= 12)
assert(decisions[31].safe && decisions[32].safe)
assert.deepEqual(decisions[25].doubleChecks, ['MAKE'])
assert.deepEqual(decisions[34].doubleChecks, ['SEE'])
assert.deepEqual(decisions[42].doubleChecks, ['SWEET'])
assert(graphs.filter(graph => graph.solutions > 1).length >= 11)
assert.equal(graphs[6].shared, 1)
// The little half starts occupied. Lifting MINE opens three choices across the halves.
const pear = levels[13]
assert.equal(graphs[13].decisions().decisions, 2)
assert.equal(storyGraph({ ...pear, start: pear.start.with(4, { x: 4, y: 8, vertical: false }) }).shared, 3)
assert.equal(graphs[46].shared, 5)
assert.equal(graphs[38].solutions, 3)
for (const number of [6, 22, 32, 39, 41, 46]) {
  const puzzle = levels[number - 1]
  const { finishes, forks } = graphs[number - 1]
  assert(finishes.length >= 2 && forks >= 2, puzzle.title)
  // Try every partial filling of every valid ending. Once a player picks
  // a route, hints must finish it without undoing any of their choices.
  for (const target of finishes) {
    assert(analyze(puzzle, target).won, puzzle.title)
    const loose = target.flatMap((p, i) => (samePlacement(p, puzzle.start[i]) ? [] : [i]))
    assert.equal(loose.length, graphs[number - 1].loose, puzzle.title)
    for (let mask = 0; mask < 2 ** loose.length; mask++) {
      const board = puzzle.start.slice()
      for (const [bit, i] of loose.entries()) {
        if (!(mask & (1 << bit))) continue
        assert(canPlace(puzzle, board, i, target[i]), puzzle.title)
        board[i] = target[i]
      }
      if (analyze(puzzle, board).won) continue
      const hint = getHint(puzzle, board)
      assert(hint && canPlace(puzzle, board, hint.index, hint.to), puzzle.title)
      assert(samePlacement(board[hint.index], puzzle.start[hint.index]), puzzle.title)
      board[hint.index] = hint.to
      assert(
        finishes.some(goal => board.every((p, i) => samePlacement(p, puzzle.start[i]) || samePlacement(p, goal[i]))),
        puzzle.title,
      )
    }
  }
}
assert(new Set(decisions.map(result => result.signature)).size >= 38)
assert.equal(otherReadings.filter(Boolean).length, 9)
for (const [i, other] of otherReadings.entries()) {
  if (!other) continue
  assert.equal(graphs[i].solutions, 2)
  assert(analyze(levels[i], other.solution).won)
  assert.equal(reading(i, levels[i].solution), levels[i])
  assert.equal(reading(i, other.solution), other)
  const tokens = other.line.toUpperCase().match(/[A-Z]+/g) ?? []
  for (const word of other.words) assert.equal(tokens.filter(t => t === word).length, 1)
}
for (const i of [4, 9]) assert.equal(levels[i].line.split('“')[1].match(/[a-z]+/gi)?.length, 7)
assert.equal(directorsCut.length, 12)
assert(new Set(directorsCut.map(l => discoveries(l).signature)).size >= 11)
for (const level of directorsCut) {
  let board = level.start
  const words = level.line.toUpperCase().match(/[A-Z]+/g) ?? []
  for (const word of level.words) assert.equal(words.filter(w => w === word).length, 1, level.title + ' ' + word)
  assert(
    board.every((p, i) => canPlace(level, board, i, p)),
    level.title,
  )
  for (let i = 0; i <= level.words.length && !analyze(level, board).won; i++) {
    const hint = getHint(level, board)
    assert(hint && canPlace(level, board, hint.index, hint.to), level.title)
    board = placed(level, board, hint.index, hint.to)
  }
  assert(analyze(level, board).won, level.title)
}
const hug = levels[interlude]
assert.deepEqual(directorsCut[6].start, hug.start)
assert.deepEqual(
  analyze(hug, hug.start)
    .groups.map(g => g.length)
    .sort(),
  [1, 2, 2],
)
assert(analyze(hug, placed(hug, hug.start, 2, hug.solution[2])).won)
