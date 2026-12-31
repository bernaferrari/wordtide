import { samePlacement } from '../game/rules.ts'
import type { Placement } from '../game/types.ts'
import type { Move } from '../game/movement.ts'

// Source positions use column numbers and rows 0–5. The bottom board uses
// actual cells. Every change to either part is one ordinary undoable move.
export type Echo = {
  sources: string[]
  beams: number[] // A negative row reads back from the right.
  goals: string[]
  slots: Placement[]
  anchor?: { word: string; at: Placement }
  start: Placement[]
}

export function limits(e: Echo, i: number) {
  const length = e.sources[i].length
  const low = Math.max(0, Math.abs(e.beams.at(-1)!) - length + 1)
  const high = Math.min(6 - length, Math.abs(e.beams[0]))
  return { low, high }
}
export function tray(e: Echo, j: number, vertical = false): Placement {
  const length = e.goals[0].length
  if (vertical) return { x: j ? 8 : 0, y: 8, vertical }
  return { x: e.beams.length === 1 ? (9 - length) / 2 : j ? 5 : 4 - length, y: 6, vertical }
}

export function readEcho(e: Echo, b: Placement[], j: number) {
  const beam = e.beams[j]
  const letters: string[] = []
  for (let i = 0; i < e.sources.length; i++) {
    const p = b[i]
    if (p.x < e.goals[0].length) letters[p.x] = e.sources[i][Math.abs(beam) - p.y]
  }
  return (beam < 0 ? letters.reverse() : letters).join('')
}

export function inspectEcho(e: Echo, b: Placement[]) {
  const echoes = e.beams.map((_, j) => readEcho(e, b, j))
  const docks = echoes.map((_, j) => e.slots.findIndex(p => samePlacement(p, b[e.sources.length + j])))
  const won = echoes.every((w, j) => w === e.goals[docks[j]])
  const ready = echoes.every(w => e.goals.includes(w)) && new Set(echoes).size === echoes.length
  return { echoes, docks, won, ready }
}

export function validEcho(e: Echo, b: Placement[]) {
  if (b.length !== e.sources.length + e.beams.length) return false
  const lanes = new Set<number>(),
    occupied = new Set<number>()
  return b.every((p, i) => {
    if (!p || typeof p.vertical !== 'boolean') return false
    const j = i - e.sources.length
    if (j < 0) {
      const { low, high } = limits(e, i)
      if (
        !p.vertical ||
        !Number.isInteger(p.x) ||
        !Number.isInteger(p.y) ||
        p.y < low ||
        p.y > high ||
        p.x < 0 ||
        p.x >= e.sources.length ||
        lanes.has(p.x)
      )
        return false
      lanes.add(p.x)
      return true
    }
    if (samePlacement(p, tray(e, j, p.vertical))) return true
    const slot = e.slots.findIndex(t => samePlacement(t, p))
    if (slot < 0 || occupied.has(slot)) return false
    occupied.add(slot)
    return true
  })
}

// A swap carries each word's vertical offset with it. A seated echo stays
// put even when a new letter disagrees with the other half of a crossing.
export function echoMove(e: Echo, b: Placement[], m: Move) {
  const { index, to } = m
  const n = e.sources.length
  const from = b[index]
  if (!from || samePlacement(from, to)) return
  const next = b.slice()
  next[index] = to
  if (index < n) {
    const other = b.findIndex((p, k) => k < n && p.x === to.x)
    if (other !== -1 && other !== index) next[other] = { ...b[other], x: from.x }
  } else {
    const other = b.findIndex((p, k) => k >= n && samePlacement(p, to))
    if (other >= 0) next[other] = e.slots.some(p => samePlacement(p, from)) ? from : tray(e, other - n)
  }
  if (validEcho(e, next)) return next
}

// Match visible letters only. A lane contributes one letter to each
// readout. Both orders of the two readouts are legal.
const cache = new WeakMap<Echo, Placement[][]>()
export function echoSolutions(e: Echo) {
  const old = cache.get(e)
  if (old) return old
  const result: Placement[][] = []
  const size = e.goals[0].length
  for (const order of e.beams.length === 1
    ? [[0]]
    : [
        [0, 1],
        [1, 0],
      ]) {
    const used = new Map<number, Placement>()
    function fit(x: number) {
      if (x === size) {
        const top = e.sources.map((_, i) => used.get(i) ?? { x: size, y: limits(e, i).low, vertical: true })
        result.push([...top, ...order.map(j => e.slots[j])])
        return
      }
      for (const [i, word] of e.sources.entries()) {
        if (used.has(i)) continue
        const { low, high } = limits(e, i)
        for (let y = low; y <= high; y++) {
          if (!e.beams.every((beam, j) => word[Math.abs(beam) - y] === e.goals[order[j]][beam < 0 ? size - 1 - x : x]))
            continue
          used.set(i, { x, y, vertical: true })
          fit(x + 1)
          used.delete(i)
        }
      }
    }
    fit(0)
  }
  cache.set(e, result)
  return result
}

export function echoHint(e: Echo, b: Placement[]): Move | null {
  const n = e.sources.length
  const cost = (plan: Placement[]) =>
    plan.reduce(
      (total, p, i) =>
        total +
        (i < n
          ? Number(p.x !== b[i].x) + Number(p.x < e.goals[0].length && p.y !== b[i].y)
          : Number(!samePlacement(b[i], p))),
      0,
    )
  const [plan] = echoSolutions(e).toSorted((a, z) => cost(a) - cost(z))
  if (!plan) return null
  for (let i = 0; i < n; i++) {
    const p = plan[i]
    if (p.x === b[i].x) continue
    return { index: i, to: { ...b[i], x: p.x }, swap: b.findIndex((v, j) => j < n && v.x === p.x) }
  }
  for (let i = 0; i < n; i++) {
    if (plan[i].x < e.goals[0].length && b[i].y !== plan[i].y) return { index: i, to: plan[i] }
  }
  for (let i = n; i < b.length; i++) if (!samePlacement(plan[i], b[i])) return { index: i, to: plan[i] }
  return null
}

// Read both beams back. Keep the palindrome in place and slide the
// horizontal strip so its original crossing letter still meets it.
export function readBack(e: Echo, board: Placement[]) {
  const [across, down] = e.slots
  const goals = e.goals.map(w => [...w].reverse().join(''))
  const other = { ...across, x: down.x - (goals[0].length - 1 - (down.x - across.x)) }
  const rack = { ...e, beams: e.beams.map(b => -b), goals, slots: [other, down] }
  const positions = board.map((p, i) => (i >= e.sources.length && samePlacement(p, across) ? other : p))
  return { rack, positions }
}
