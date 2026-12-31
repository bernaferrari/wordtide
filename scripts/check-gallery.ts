import { solve } from './solve-glass.ts'
import { deal, stamp } from '../src/gallery/schedule.ts'
import assert from 'node:assert/strict'
import { brasil, studies, transpose, impressions, put, startPage, suggest } from '../src/gallery/words.ts'
import { cleared, decode, encode, playable, replay, stroke, windows } from '../src/gallery/glass.ts'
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
for (const { start, title } of windows) {
  assert(playable(start), title)
  const path = solve(start)
  assert(path, title)
  assert(cleared(replay(start, path)!))
  assert.equal(encode(start, path.slice(1)), undefined)
  const proof = encode(start, path)!
  assert.deepEqual(decode(proof), start)
  assert.equal(decode(proof + 'x'), undefined)
}
const thread = windows[10].start
assert(!stroke(thread, [6, 18]))
assert.deepEqual(
  stroke(thread, [6, 11])!
    .next.pieces.filter(p => p.tie)
    .map(p => p.at)
    .sort(),
  [11, 13],
)
assert(!stroke(windows[8].start, [2, 22]))
assert(!decode('!'))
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
console.log('Checked all 40 word studies, 18 glass windows, solution links, glass, threads and connected drags.')

const calendar = Array.from({ length: 50 }, (_, i) => stamp(new Date(2026, 11, 27 + i, 12)))
assert.equal(new Set(calendar.slice(0, 35).map(d => deal(d, false))).size, studies.length)
assert.equal(new Set(calendar.slice(0, 18).map(d => deal(d, true))).size, windows.length)
assert.equal(
  new Set(
    calendar
      .filter((_, i) => i % 7 === 0)
      .slice(0, 7)
      .map(d => studies[deal(d, false)].kind),
  ).size,
  7,
)
