import {
  homecoming,
  choices,
  guide,
  kiteSpace,
  shape,
  replay,
  turned,
  turnGroup,
  turnHint,
  type State,
} from '../src/gallery/islands.ts'
import { deal, stamp } from '../src/gallery/schedule.ts'
import assert from 'node:assert/strict'
import { message, journey, resume } from '../src/gallery/journey.ts'
import {
  brasil,
  studies,
  tenet,
  changeKind,
  solutions,
  transpose,
  impressions,
  put,
  startPage,
  suggest,
} from '../src/gallery/words.ts'
import { applyMove, shiftGroup } from '../src/game/movement.ts'
import { story } from '../src/game/levels.ts'
import { analyze } from '../src/game/rules.ts'

assert.equal(message, 'SMALL HANDS STILL GUIDE PAPER BOATS EVERY NIGHT')
assert.equal(journey.length, 40)
assert.equal(new Set(journey.map(p => p.title)).size, 40)
assert.equal(resume(new Set(['words.0']), 0), 1)
assert.equal(resume(new Set(), 13), 13)
assert.deepEqual(
  solutions(tenet).map(p => p.map(w => w.slot)),
  [
    [0, 1, 2, 3, 4],
    [4, 3, 2, 1, 0],
  ],
)
for (const study of [...studies, ...brasil, tenet]) {
  const { kind, words, slots, title } = study
  const solved = words.map((_, slot) => ({ slot, face: 0 }))
  const printed = impressions(study, solved)
  assert(printed, title)
  assert(impressions(transpose(study), solved), title)
  for (const [i, slot] of slots.entries()) {
    assert.equal(slot.path.length, words[i][0].length)
    for (const n of slot.path) assert(Number.isInteger(n) && n >= 0 && n < study.width * study.height)
    const [a, b] = words[i]
    if (b) {
      if (changeKind(words[i]) === 'reverse') assert.equal([...a].reverse().join(''), b)
      if (changeKind(words[i]) === 'shimmer') assert.deepEqual([...a].sort(), [...b].sort())
      if (changeKind(words[i]) === 'bend') assert.equal([...a].filter((c, j) => c !== b[j]).length, 1)
      assert(!impressions(study, put(solved, i, i, 1)), title + ' allows the unchanged face')
    }
  }
  if (kind === 'square') assert([...printed.values()].every(p => p.writers.length >= 2))
  if (kind === 'mirror') assert.equal([...words[0][0]].reverse().join(''), words[0][0])
  if (kind === 'nest') assert(slots.some((s, i) => i && s.path.every(n => slots[0].path.includes(n))))
  let page = startPage(study)
  for (let i = 0; i < words.length; i++) {
    page = suggest(study, page).next
    assert(impressions(study, page), title)
  }
  assert.deepEqual(page, solved)
  assert(study.height <= 9 && study.width <= 9, title)
  const reached = new Set(slots[0].path)
  for (let pass = 0; pass < slots.length; pass++) {
    for (const slot of slots) {
      const cells = slot.path.concat(slot.echo ?? [])
      if (cells.some(n => reached.has(n))) cells.forEach(n => reached.add(n))
    }
  }
  assert.equal(reached.size, printed.size, title)
  for (const answer of solutions(study)) {
    for (let j = 0; j < answer.length; j++) {
      const partial = put(answer, j, -1)
      assert.deepEqual(suggest(study, partial).next, answer, title)
    }
  }
  for (const [i, faces] of words.entries())
    for (const [slot] of slots.entries())
      for (const [face] of faces.entries()) {
        let trial = put(startPage(study), i, slot, face)
        if (!impressions(study, trial)) continue
        for (let j = 0; j <= words.length && trial.some(p => p.slot < 0); j++) {
          trial = suggest(study, trial).next
          assert(impressions(study, trial), title)
        }
        assert(
          trial.every(p => p.slot >= 0),
          title,
        )
      }
}
assert.deepEqual(
  homecoming.map(s => s.words.length),
  [4, 5, 6, 8, 12],
)
// STARRY can end at either Y in MAYDAY, even where YES starts below it.
const finale = homecoming.at(-1)!
assert.equal(replay(finale, [[4]]), undefined)
assert.equal(replay(homecoming[0], [[2]]), undefined)
assert.deepEqual(turned(turned(turned([], 0), 1), 0), [[1]])
// NET and TIMBER both run down at first. A turn makes the Es playable.
assert.equal(replay(finale, [['2-1', '3-4']]), undefined)
const across: State = [[0], ['2-1', '3-4']]
const six = replay(finale, across)!
assert.equal(six[0].words.length, 6)
assert(guide(finale, six))
const needsTurn = replay(finale, [[3], ['4-1', '8-1']])!
assert.equal(guide(finale, needsTurn), undefined)
const rotate = turnHint(finale, needsTurn)
assert.equal(rotate, 0)
assert(guide(finale, turnGroup(finale, needsTurn, rotate)))
const rotated = replay(finale, turned(across, rotate))!
assert(guide(finale, rotated))
assert.deepEqual(turnGroup(finale, rotated, rotate), six)
assert.deepEqual(
  rotated[0].tiles.map(t => [t.id, t.y, t.x]),
  six[0].tiles.map(t => [t.id, t.x, t.y]),
)
// SUN ends where NET starts. Turning either group opens the same N.
// Without a turn the other words collide, and cannot be offered as a match.
assert.equal(replay(finale, [['2-0', '10-2']]), undefined)
for (const group of [0, 3]) {
  const joined = replay(finale, [[group], ['2-0', '10-2']])!
  assert(guide(finale, joined))
  const n = joined[0].tiles.find(t => t.id === '2-0')!
  assert.deepEqual(n.writers, [2, 10])
  for (const i of [2, 10]) assert.equal(joined[0].words.find(w => w.i === i)!.at.vertical, group === 3)
}
assert.equal(replay(finale, [[3], ['6-5', '9-5']]), undefined, 'Parallel Ys overlap on the left')
for (const y of ['6-2', '6-5']) {
  const joined = replay(finale, [[y, '9-5']])
  assert(joined && guide(finale, joined), 'Finishable after crossing STARRY at ' + y)
  const shared = joined[2].tiles.find(t => t.id === y)!
  assert.deepEqual(shared.writers, y === '6-2' ? [6, 9] : [6, 8, 9])
}
for (const s of homecoming) {
  assert(shape(s, s.groups.flat()), s.title)
  assert.equal(replay(s, [['0-0', '0-0']]), undefined)
  const deal = replay(s, s.start)!
  assert(choices(s, deal).length, 'Every deal offers an immediate join')
  if (s.start.length) assert(!guide(s, deal), 'The turned deals require at least one turn')
  // Every initial orientation can be recovered with at most two turn hints.
  for (let mask = 0; mask < 1 << s.groups.length; mask++) {
    let state: State = []
    for (const i of s.groups.keys()) if (mask & (1 << i)) state = turned(state, i)
    let groups = replay(s, state)!
    for (let n = 0; n < 2 && !guide(s, groups); n++) {
      const index = turnHint(s, groups)
      assert(index !== undefined, s.title)
      state = turned(state, index)
      groups = replay(s, state)!
    }
    assert(guide(s, groups), s.title)
  }
  const explore = (state: State): boolean => {
    const parts = replay(s, state)!
    if (parts.length > 1) {
      for (const index of parts.keys()) {
        const rotated = replay(s, turned(state, index))!
        assert.deepEqual(rotated, turnGroup(s, parts, index))
        assert.deepEqual(turnGroup(s, rotated, index), parts)
      }
    }
    assert.equal(parts.length, s.groups.length - state.length)
    assert.equal(parts.flatMap(g => g.words).length, s.words.length)
    if (parts.length === 1) {
      if (s.ring) assert(kiteSpace(parts[0]), 'Every ending has room for the kite')
      return true
    }
    const moves = choices(s, parts)
    let finishable = false
    for (const { u, v, next } of moves) {
      const path: State = [...state, [u.id, v.id]]
      assert.deepEqual(replay(s, path), next)
      if (explore(path)) finishable = true
    }
    assert.equal(!!guide(s, parts), finishable, s.title)
    return finishable
  }
  assert(explore([]))
  let hinted = replay(s, [])!
  while (hinted.length > 1) {
    if (s.ring && hinted.length === 2)
      assert.deepEqual(
        hinted.map(g => g.words.length),
        [6, 6],
      )
    hinted = guide(s, hinted)!.next
  }
  if (s.ring) assert.equal(hinted[0].tiles.filter(t => t.writers.length === 2).length, 12)
}
let checked = false
for (const level of story) {
  if (level.fixed.length || level.linked) continue
  const b = level.solution
  if (analyze(level, b).groups.length !== 1) continue
  for (const x of [-1, 1])
    for (const y of [0, 1]) {
      const to = { ...b[0], x: b[0].x + x, y: b[0].y + y }
      const next = applyMove(level, b, { index: 0, to, cluster: true })
      if (!next) continue
      assert.deepEqual(
        next,
        b.map(p => ({ ...p, x: p.x + x, y: p.y + y })),
      )
      assert.equal(analyze(level, next).groups.length, 1)
      assert(!shiftGroup({ ...level, fixed: [1] }, b, 0, to))
      checked = true
    }
}
assert(checked)
console.log('Checked 40 word studies, every Homecoming merge path and connected drags.')

const calendar = Array.from({ length: 50 }, (_, i) => stamp(new Date(2026, 11, 27 + i, 12)))
assert.equal(new Set(calendar.slice(0, 35).map(d => deal(d))).size, studies.length)
assert.equal(
  new Set(
    calendar
      .filter((_, i) => i % 7 === 0)
      .slice(0, 7)
      .map(d => studies[deal(d)].kind),
  ).size,
  7,
)
