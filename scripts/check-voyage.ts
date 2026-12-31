import { riddles } from '../src/voyage/riddles.ts'
import { titles } from '../src/voyage/titles.ts'
import { clueFor } from '../src/game/clues.ts'
import assert from 'node:assert/strict'
import { stops, stopLevel, seaAt, targetMoves } from '../src/voyage/index.ts'
import { cardSize, distance, seas } from '../src/voyage/route.ts'
import { analyze, canPlace, cells, samePlacement } from '../src/game/rules.ts'
import { dragTargets, getDrag } from '../src/game/drag.ts'
import type { Level, Placement } from '../src/game/types.ts'
import { shapeFor } from '../src/game/shapes.ts'
import { getHint } from '../src/game/hints.ts'
import { contour } from '../src/game/contour.ts'
import { applyMove, sameCell, type Move } from '../src/game/movement.ts'
import { difficulty } from './difficulty.ts'
import { vocabulary } from './vocabulary.ts'

assert.equal(stops.length, distance)
assert.equal(riddles.length, distance / cardSize)
assert.equal(titles.length, riddles.length)
for (const i of [0, 1]) assert.equal(new Set(titles.map(t => t[i])).size, titles.length)
for (const n of [1, 3]) {
  const answers = riddles.map(r => r[n])
  assert.equal(answers.length, new Set(answers).size)
  for (const a of answers) assert.match(a, /^\p{Lu}{4,10}$/u)
}
const profile = Array.from({ length: seas }, () => vocabulary.map(() => [] as number[]))
const unique = new Set<string>()
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
// A legal placement may be inaccessible when other pieces obscure the
// grip or a crossing snaps elsewhere. Require a usable drag for every
// step of the move target, including the multi-word exchanges.
let drags = 0
function canDrag(level: Level, board: Placement[], { index, to, swap }: Move) {
  const word = level.words[index]
  const reachable = cells(word, board[index]).some((start, pivot) => {
    if (board.some((p, j) => j !== index && cells(level.words[j], p).some(c => sameCell(start, c)))) return false
    const gesture = {
      pointer: 1,
      index,
      pivot,
      dragging: true,
      origin: { x: 0, y: 0 },
      size: 1,
      x: start.x,
      y: start.y,
      targets: dragTargets(level, board, index, pivot),
    }
    return cells(word, to).some(
      end =>
        !sameCell(start, end) &&
        ['mouse', 'touch'].every(pointerType => {
          const drop = getDrag(gesture, { clientX: end.x, clientY: end.y, pointerType }, level, board)
          return drop.valid && drop.swap === swap && samePlacement(drop.target, to)
        }),
    )
  })
  if (reachable) drags++
  return reachable
}
for (const [id, stop] of stops.entries()) {
  const scores: number[] = []
  for (const pack of vocabulary.keys()) {
    const l = stopLevel(id, pack)
    const label = [id + 1, pack, l.title, l.words.join(' ')].join(' · ')
    assert.deepEqual(
      l.words.map(w => w.length),
      stop.fills[0].split(' ').map(w => w.length),
      label,
    )
    assert.equal(l.words.length, new Set(l.words).size, label)
    assert(
      l.words.every(w => vocabulary[pack].includes(w)),
      label,
    )
    assert(!analyze(l, l.start).won, label)
    assert(
      l.start.every((p, i) => canPlace(l, l.start, i, p)),
      label,
    )
    const solved = analyze(l, l.solution)
    assert(solved.won, label)
    assert.equal(solved.groups.length, stop.rule === 'islands' ? 2 : 1, label)
    assert(!l.stars || l.stars.length === solved.crossings.length)
    for (const [i, p] of l.solution.entries()) {
      const letters = cells(l.words[i], p)
      assert(
        letters.every(c => c.x >= 0 && c.x < 9 && c.y >= 0 && c.y < 9),
        label,
      )
      assert(
        letters.some(c => !solved.crossings.some(d => c.x === d.x && c.y === d.y)),
        label,
      )
    }
    if (!pack) {
      const path = contour(shapeFor(l))
      assert(!unique.has(path), label)
      unique.add(path)
    }
    const classic = { ...l, fog: false, linked: undefined, stars: undefined }
    const info = difficulty(classic)
    assert(info.score >= 0, label)
    if ((id + 1) % cardSize === 0) assert(info.decisions > 0, label + ' postcard finale has no decision')
    scores.push(info.score)
    profile[seaAt(id)][pack].push(info.score)
    let board = l.start
    const hints: Move[] = []
    while (!analyze(l, board).won) {
      const move = getHint(l, board)
      assert(move && hints.length < 24, label + ' hint path blocked')
      hints.push(move)
      if (!l.stars) {
        const { focus } = clueFor(l, board, move, pack >= vocabulary.length / 2)
        assert(!focus.end || !sameCell(focus.start, focus.end), label + ' hint repeats a crossing')
      }
      const next = applyMove(l, board, move)
      assert(next, label)
      board = next
    }
    // Classic routes include direct swaps. Special modes use their own
    // hint logic, so prove that the budget holds under the actual rule.
    const route = l.stars || l.linked || l.fog ? hints : info.route
    assert(route.length <= targetMoves(id), label + ' budget ' + targetMoves(id) + ' vs ' + route.length)
    let tested = l.start
    for (const move of route) {
      assert(canDrag(l, tested, move), label + ' unreachable drag')
      const next = applyMove(l, tested, move)
      assert(next, label)
      tested = next
    }
    assert(analyze(l, tested).won, label)
  }
  assert(Math.max(...scores) - Math.min(...scores) <= 8, 'Difficulty gap at ' + (id + 1))
}
for (const [sea, packScores] of profile.entries()) {
  const averages = packScores.map(mean)
  assert(Math.max(...averages) - Math.min(...averages) < 2, 'Vocabulary imbalance in sea ' + sea)
  if (sea)
    for (const [i, avg] of averages.entries())
      assert(avg > mean(profile[sea - 1][i]) + 2, 'Difficulty plateau in sea ' + sea)
}
console.table(profile.map(group => group.map(v => +mean(v).toFixed(2))))
console.log(
  unique.size,
  'unique outlines,',
  distance * vocabulary.length,
  'verified puzzles,',
  drags,
  'mouse and touch moves',
)
