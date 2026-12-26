import { storyGraph } from './story-graph.ts'
import { placed } from '../src/game/pieces.ts'
import assert from 'node:assert/strict'
import { chapters, levels } from '../src/game/levels.ts'
import { layouts } from '../src/game/layouts.ts'
import { contour } from '../src/game/contour.ts'
import { alignedTurn, keyOf, turn } from '../src/game/movement.ts'
import { analyze, canPlace, cells, samePlacement, slotMoves } from '../src/game/rules.ts'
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
const paths = new Set<string>()
for (const level of levels) {
  const { title, words, start, solution, fixed } = level
  assert(words.length >= 3 && words.length <= 6, title)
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
    for (const { x, y } of tiles) {
      assert(
        occupied.every(
          p =>
            (level.linked?.includes(i) && level.linked.includes(p.index)) || Math.abs(x - p.x) + Math.abs(y - p.y) > 1,
        ),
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
  assert(analyze(level, solution).won, title + ' does not form a connected crossword')
  assert(reachable(level, start), title + ' requires clearing a blocker before play')
  const path = checkShape(level)
  assert(!paths.has(path), title + ' repeats an earlier outline')
  paths.add(path)
}
console.log(`Checked ${levels.length} playable puzzles and distinct outlines in ${chapters.length} chapters.`)

// Keep the opening easy. Check difficulty with two things a player actually
// sees: how many pieces are loose, and how many same-size slots compete.
const loose = levels.map(({ start, solution }) => start.filter((p, i) => !samePlacement(p, solution[i])).length)
assert(loose.slice(0, 6).every(n => n === 2))
assert(loose.every((n, i) => !i || Math.abs(n - loose[i - 1]) <= 1))
assert.equal(loose.at(-1), 6)
const totals = chapters.map((_, i) => loose.slice(i * 8, i * 8 + 8).reduce((a, b) => a + b))
assert(totals.every((n, i) => !i || (n > totals[i - 1] && n <= totals[i - 1] + 6)))
for (const [i, level] of levels.entries()) {
  const { start, solution, words } = level
  const ambiguous = words.filter((_, j) => !samePlacement(start[j], solution[j]))
  for (const word of ambiguous) {
    const competing = ambiguous.filter(w => w.length === word.length)
    assert(competing.length <= (i < 10 ? 2 : 3), 'Too many equal-length choices in ' + level.title)
  }
}
console.log('Loose words per eight-puzzle chapter:', totals.join(', '))

// The opening repeats a gesture once. Later boards should vary the
// choices, even when a chapter keeps the same number of loose pieces.
const graphs = levels.map(storyGraph)
for (const [i, graph] of graphs.entries()) {
  assert.equal(graph.loose, loose[i], levels[i].title + ' has no direct filling')
  assert(!levels[i].stars && !levels[i].openWater && !levels[i].fog && !levels[i].linked)
  if (i >= 2) {
    assert(
      graph.pattern !== graphs[i - 1].pattern || graph.pattern !== graphs[i - 2].pattern,
      'Three consecutive puzzles have the same decision pattern at ' + levels[i].title,
    )
  }
}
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
for (const n of [20, 31, 46]) {
  const l = levels[n - 1]
  assert.equal(analyze(l, l.solution).crossings.length, l.words.length)
  assert.equal(contour(shapeFor(l)).split('M').length - 1, 2)
}
assert.deepEqual(levels.at(-1)!.words.slice(0, 3), levels[0].words)
assert.deepEqual(levels.at(-1)!.solution.slice(0, 3), levels[0].solution)
