import { homecoming, choices, shape, replay, type State } from '../src/gallery/islands.ts'
import { deal, stamp } from '../src/gallery/schedule.ts'
import assert from 'node:assert/strict'
import { brasil, studies, transpose, impressions, put, startPage, suggest } from '../src/gallery/words.ts'
import { applyMove, shiftGroup } from '../src/game/movement.ts'
import { story } from '../src/game/levels.ts'
import { analyze } from '../src/game/rules.ts'

for (const study of [...studies, ...brasil]) {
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
      if (kind === 'reverse') assert.equal([...a].reverse().join(''), b)
      if (kind === 'shimmer') assert.deepEqual([...a].sort(), [...b].sort())
      if (kind === 'bend') assert.equal([...a].filter((c, j) => c !== b[j]).length, 1)
      assert(!impressions(study, put(solved, i, i, 1)), title + ' allows the unchanged face')
    }
  }
  if (kind === 'square') assert([...printed.values()].every(p => p.writers.length === 2))
  if (kind === 'mirror') assert.equal([...words[0][0]].reverse().join(''), words[0][0])
  if (kind === 'nest') assert(slots.some((s, i) => i && s.path.every(n => slots[0].path.includes(n))))
  let page = startPage(study)
  for (let i = 0; i < words.length; i++) {
    page = suggest(page).next
    assert(impressions(study, page), title)
  }
  assert.deepEqual(page, solved)
}
assert.deepEqual(
  homecoming.map(s => s.words.length),
  [4, 5, 6, 8, 12],
)
for (const s of homecoming) {
  assert(shape(s, s.groups.flat()), s.title)
  assert.equal(replay(s, [['0-0', '0-0']]), undefined)
  const explore = (state: State) => {
    const parts = replay(s, state)!
    assert.equal(parts.length, s.groups.length - state.length)
    assert.equal(parts.flatMap(g => g.words).length, s.words.length)
    if (parts.length === 1) {
      if (s.ring) assert.equal(parts[0].tiles.filter(t => t.writers.length === 2).length, 12)
      return
    }
    if (s.ring && parts.length === 2)
      assert.deepEqual(
        parts.map(g => g.words.length),
        [6, 6],
      )
    const moves = choices(s, parts)
    assert(moves.length, s.title)
    for (const { u, v, next } of moves) {
      const path: State = [...state, [u.id, v.id]]
      assert.deepEqual(replay(s, path), next)
      explore(path)
    }
  }
  explore([])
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
