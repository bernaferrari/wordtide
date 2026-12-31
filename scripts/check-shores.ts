import { six, seis, sixHint } from '../src/shores/six.ts'
import { light, luz } from '../src/shores/light.ts'
import assert from 'node:assert/strict'
import { brothers, irmaos, fromBook } from '../src/shores/stories.ts'
import { compile, type Puzzle } from '../src/shores/compile.ts'
import {
  analyze,
  canPlace,
  cells,
  filled,
  samePlacement,
  slotMoves,
  slotsFor,
  swapped,
  visibleSlots,
} from '../src/game/rules.ts'
import { intact } from '../src/game/pieces.ts'
import { getHint } from '../src/game/hints.ts'
import { alignedTurn, applyMove, turn } from '../src/game/movement.ts'
import { contour } from '../src/game/contour.ts'
import { shapeFor } from '../src/game/shapes.ts'
import type { Level, Placement } from '../src/game/types.ts'

// Count finishes from visible letters and slot lengths alone.
function unique(level: Level) {
  const { words, title } = level
  const b: Placement[] = []
  let wins = 0
  function assign(i: number) {
    if (i === words.length) {
      if (analyze(level, b).won) wins++
      return
    }
    for (const to of slotsFor(level, i)) {
      if (!canPlace(level, b, i, to)) continue
      b.push(to)
      assign(i + 1)
      b.pop()
    }
  }
  assign(0)
  assert.equal(wins, 1, title + ' must have one solution')
}

function checkLight(level: Level, words: string[], page: number) {
  const { solution, start, title } = level
  assert(analyze(level, solution).won, title + ' target')
  assert.deepEqual(level.words, words)
  assert.equal(!!level.stars, page >= 6)
  assert.equal(new Set(level.words.join('')).size <= 26, true)
  if (level.stars) return
  const slots = contour(shapeFor(level)).split('M').length - 1
  assert.equal(slots, page < 3 ? 1 : 2)
  if (level.rings?.length) {
    assert(!filled(level, start, []))
    const { index, at } = level.rings[0]
    const c = cells(words[index], solution[index])[at]
    assert(
      !filled(
        level,
        solution,
        analyze(level, solution).crossings.filter(t => t.x !== c.x || t.y !== c.y),
      ),
    )
  }
  unique(level)
  if (page >= 3) {
    const { groups } = analyze(level, solution)
    assert.equal(groups.length, 2)
    assert(
      groups.every(group =>
        group.some(i => slotMoves(level, start, i).some(({ to }) => !group.includes(solution.indexOf(to)))),
      ),
      title + ' shared pool',
    )
  }
}

const sixBoards = new Set([...six.pages, ...seis.pages].map(p => p.layout))

function finish(puzzle: Puzzle, board: Placement[], collected?: Placement[][]) {
  const seen = new Set<string>()
  for (let n = 0; n < 25; n++) {
    const l = puzzle.level
    assert(intact(l, board) && board.every((p, i) => canPlace(l, board, i, p)), l.title + ' invalid board')
    if (analyze(l, board).won) {
      return board
    }
    const key = JSON.stringify(board)
    assert(!seen.has(key), l.title + ' hint cycle ' + key)
    seen.add(key)
    const h = sixBoards.has(l) ? sixHint(l, board) : getHint(l, board, collected)
    assert(h, l.title + ' missing hint')
    const next = applyMove(l, board, h)
    assert(next, l.title + ' invalid hint')
    board = next
  }
  throw Error(puzzle.level.title + ' did not finish')
}

// A convincing swap may simply lead to another dead end. Try every
// arrangement reachable without parking words outside the outline.
function checkExchanges(puzzle: Puzzle) {
  const l = puzzle.level
  const boards = [l.start]
  const seen = new Set<string>()
  for (const b of boards) {
    const key = JSON.stringify(b)
    if (seen.has(key)) continue
    seen.add(key)
    if (analyze(l, b).won) continue
    finish(puzzle, b)
    for (const [i] of b.entries()) {
      for (let j = 0; j < i; j++) {
        const swap = swapped(l, b, i, j)
        if (swap) boards.push(swap)
      }
      for (const { to } of slotMoves(l, b, i)) boards.push(b.with(i, to))
    }
  }
  assert(seen.has(JSON.stringify(l.solution)), l.title + ' requires parking')
}
for (const story of [brothers, irmaos, fromBook('genesis'), fromBook('genesis-pt'), light, luz, six, seis]) {
  const puzzles = compile(story)
  assert.equal(puzzles.length, story.id === 'six' ? 3 : 8)
  for (const [i, p] of puzzles.entries()) {
    const b = p.level.start,
      l = p.level
    assert(!analyze(l, b).won)
    const done = finish(p, b)
    if (story.id === 'six') {
      assert.equal(l.words.length, 6)
      assert.deepEqual(l.words, puzzles[0].level.words)
      assert(analyze(l, l.solution).won)
      unique(l)
      const tokens = story.pages
        .map(p => p.line)
        .join(' ')
        .toLocaleUpperCase(story.language)
        .match(/\p{L}+/gu)!
      assert(l.words.every(w => tokens.includes(w)))
      if (i === 0) assert.equal(l.fixed.length, 1)
      if (i === 1)
        assert.deepEqual(
          analyze(l, l.solution).groups.map(g => g.length),
          [3, 3],
        )
      if (i === 2) {
        checkExchanges(p)
        assert(sixHint(l, b)?.swap !== undefined)
        assert.equal(b.filter((p, j) => slotsFor(l, j).some(q => samePlacement(p, q))).length, 5)
        assert(analyze(l, b).crossings.length >= 3)
        assert(b.filter((p, j) => !samePlacement(p, l.solution[j])).length >= 4)
        assert(b.every((_, j) => !slotMoves(l, b, j).length))
      }
    }
    if (story.id === 'light') {
      const words = story.pages[i].pieces.split(' ')
      const tokens = l.line.toLocaleUpperCase(story.language).match(/\p{L}+/gu)!
      for (const word of words) assert(tokens.includes(word), l.title + ' ' + word)
      checkLight(l, words, i)
      if (i === 7) {
        const skies = [done]
        const count = story === light ? 4 : 5
        while (skies.length < count) {
          const next = finish(p, b, skies)
          assert(
            !skies.some(known => known.every((pos, k) => samePlacement(pos, next[k]))),
            'A replay should suggest another shape',
          )
          skies.push(next)
        }
        finish(p, b, skies)
      }
    }
    if (story.id === 'brothers') {
      for (const word of l.words) assert(l.line.toLocaleUpperCase(story.language).includes(word), l.title + ' ' + word)
      if (i === 1) {
        assert(visibleSlots(l, b).length < l.words.length)
        assert(b.some((_, k) => !l.fixed.includes(k) && alignedTurn(l, b, k)))
      }
      if (i === 2 || i === 3 || i === 7) {
        assert(l.linked)
        assert.deepEqual(l.fixed, [])
        const path = contour(shapeFor(l))
        assert.equal(path.split('M').length - 1, 1, l.title + ' one outline')
        assert(!/A(?!50 50 )/.test(path), l.title + ' outline radius')
        const [a, z] = l.linked
        assert.equal(b[a].vertical !== l.solution[a].vertical, i === 3)
        assert.deepEqual(visibleSlots(l, b).length, i === 7 ? 2 : l.words.length)
        for (const index of [a, z]) {
          const to = l.solution[index]
          assert(slotMoves(l, b, index).some(m => samePlacement(m.to, to)))
          const after = applyMove(l, b, { index, to })
          assert(after && intact(l, after))
          for (const k of [a, z]) assert.deepEqual(after[k], l.solution[k])
          if (i === 7) assert(visibleSlots(l, after).length > 2)
          const rotation = turn(l, b, index, 0)
          assert(rotation)
          const rotated = applyMove(l, b, { index, to: rotation })
          assert(rotated && intact(l, rotated))
          for (const k of [a, z]) assert.notEqual(rotated[k].vertical, b[k].vertical)
          finish(p, rotated)
        }
      }
      if (i === 4)
        assert(
          b.some((_, j) =>
            b.some((_, k) =>
              swapped(l, b, j, k)?.every((q, n) => (n !== j && n !== k) || samePlacement(q, l.solution[n])),
            ),
          ),
        )
      if (i === 5) {
        assert(p.alternate)
        const reversed = swapped(l, done, 0, 1)
        assert(reversed && analyze(l, reversed).won)
      }
      if (i === 6) assert(b.filter((q, k) => samePlacement(q, l.solution[k])).length === 2)
      if (i === 7) assert(l.fog)
    }
    // Try every legal opening, including tempting wrong crossings.
    for (const [j] of b.entries()) {
      if (l.fixed.includes(j)) continue
      for (const { to } of slotMoves(l, b, j)) {
        const after = applyMove(l, b, { index: j, to })
        assert(after)
        finish(p, after)
      }
    }
  }
  console.log(
    story.title + ' · ' + story.language + ' — ' + puzzles.length + ' puzzles and their opening moves verified.',
  )
}
