import assert from 'node:assert/strict'
import { echo, eco, mirror, espelho } from '../src/shores/echoStory.ts'
import {
  echoHint,
  echoMove,
  echoSolutions,
  inspectEcho,
  limits,
  readBack,
  tray,
  validEcho,
  type Echo,
} from '../src/shores/echo.ts'
import type { Placement } from '../src/game/types.ts'

function finish(e: Echo, b: Placement[]) {
  for (let i = 0; i < 18; i++) {
    assert(validEcho(e, b))
    if (inspectEcho(e, b).won) {
      assert.equal(echoHint(e, b), null)
      return
    }
    const hint = echoHint(e, b)
    assert(hint)
    const next = echoMove(e, b, hint)
    assert(next)
    b = next
  }
  assert.fail('Hint cycle')
}

for (const story of [echo, eco]) {
  assert.equal(story.pages.length, 10)
  let openings = 0
  for (const [page, entry] of story.pages.entries()) {
    const e = entry.echo!
    const n = e.sources.length,
      b = e.start
    const initial = inspectEcho(e, b)
    assert(!initial.won)
    assert.equal(initial.ready, [0, 3, 7].includes(page))
    assert(!!e.anchor === page < 3)
    assert.equal(
      e.beams.some(r => r < 0),
      page === 6 || page === 9,
    )
    assert.equal(e.goals[0].length + (page === 5 || page === 8 || page === 9 ? 1 : 0), n)
    assert(echoSolutions(e).length > 0)
    for (const target of echoSolutions(e)) {
      assert(validEcho(e, target))
      assert(inspectEcho(e, target).won)
    }
    if (page === 8) {
      assert.deepEqual(initial.echoes, story === echo ? ['WHAT', 'RATE'] : ['CASA', 'DOIS'])
      assert.deepEqual(initial.docks, [0, 1])
      const solution = echoSolutions(e)[0]
      assert.deepEqual(solution.slice(n), b.slice(n))
      assert.deepEqual(inspectEcho(e, solution).echoes, story === echo ? ['WHAT', 'TAME'] : ['CASA', 'DUAS'])
    }
    finish(e, b)
    for (const [index, from] of b.entries()) {
      const options: Placement[] = []
      if (index < n) {
        const { low, high } = limits(e, index)
        for (let y = low; y <= high; y++) options.push({ ...from, y })
        for (let x = 0; x < n; x++) options.push({ ...from, x })
      } else options.push(...e.slots, tray(e, index - n), tray(e, index - n, true))
      for (const to of options) {
        const next = echoMove(e, b, { index, to })
        if (!next) continue
        if (index < n) assert.deepEqual(next.slice(n), b.slice(n))
        finish(e, next)
        openings++
      }
    }
    assert(!validEcho(e, b.with(0, b[1])))
    assert(!validEcho(e, b.with(0, { ...b[0], y: 7 })))
  }
  console.log(story.title + ' · ten pages, ' + openings + ' openings and live crossings verified.')
}

for (const story of [mirror, espelho]) {
  const e = story.pages[0].echo!
  const {
    echoes: [constant, other],
  } = inspectEcho(e, e.start)
  assert.equal(constant, [...constant].reverse().join(''))
  assert.notEqual(other, e.goals[0])
  assert.equal([...other].reverse().join(''), e.goals[0])
  const [solution] = echoSolutions(e)
  assert.equal(echoSolutions(e).length, 1)
  let b = e.start
  for (const index of [0, 1]) {
    b = echoMove(e, b, { index, to: solution[index] })!
    assert.equal(inspectEcho(e, b).echoes[0], constant)
  }
  finish(e, b)
  assert(inspectEcho(e, b).ready)
  const { rack, positions } = readBack(e, solution)
  assert(validEcho(rack, positions))
  assert(inspectEcho(rack, positions).won)
  assert.deepEqual(inspectEcho(rack, positions).echoes, [constant, other])
  assert.deepEqual(readBack(rack, positions).positions, solution)
  console.log(story.title + ' · both readings verified.')
}
