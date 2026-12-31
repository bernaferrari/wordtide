import { clampPair, partner, playRows } from './pieces.ts'
import { canPlace, cells, samePlacement, slotMoves, slotsFor, swapped } from './rules.ts'
import { bounded, keyOf, sameCell } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

type Target = { to: Placement; grip: Pos; crossings: Pos[] }
export type Gesture = {
  index: number
  pointer: number
  x: number
  y: number
  origin: Pos
  offset?: Pos
  started?: number
  pivot: number
  size: number
  targets: Target[]
  dragging: boolean
  swaps?: number[]
  locked?: Placement
  contact?: Pos
}
export type Drag = {
  index: number
  position: Placement
  target: Placement
  valid: boolean
  snapped: boolean
  swap?: number
}

export function dragTargets(level: Level, board: Placement[], index: number, pivot: number): Target[] {
  // Only the visible geometry and letters on the board determine eligibility.
  return slotMoves(level, board, index).map(({ to, crossings }) => ({
    to,
    crossings,
    grip: cells(level.words[index], to)[pivot],
  }))
}

export function swapTargets(level: Level, board: Placement[], index: number) {
  return board.flatMap((_, i) => (swapped(level, board, index, i) ? [i] : []))
}

type Pointer = { clientX: number; clientY: number; pointerType: string; timeStamp?: number }

// Distance to the entire run of dots, including its rounded ends.
function distance(point: Pos, to: Placement, length: number) {
  const along = to.vertical ? point.y - to.y : point.x - to.x
  const across = to.vertical ? point.x - to.x : point.y - to.y
  return Math.hypot(across, Math.max(0, -along, along - length + 1))
}

export function getDrag(gesture: Gesture, event: Pointer, level: Level, board: Placement[]): Drag {
  const { x, y, size, index, origin, pivot, targets, locked } = gesture
  const from = board[index]
  const word = level.words[index]
  const touch = event.pointerType === 'touch'
  const pointer = { x: (event.clientX - origin.x) / size, y: (event.clientY - origin.y) / size }
  const start = cells(word, from)[pivot]
  // Preserve the exact grip while sliding. If caught mid-animation, bring
  // the visible letter under the pointer instead of using its destination.
  const gripX = gesture.offset?.x ?? (x - origin.x) / size - start.x
  const gripY = gesture.offset?.y ?? (y - origin.y) / size - start.y
  const keepOffset = Math.max(Math.abs(gripX), Math.abs(gripY)) <= 0.51
  const letter = { x: pointer.x - (keepOffset ? gripX : 0), y: pointer.y - (keepOffset ? gripY : 0) }
  const floating = clampPair(
    level,
    index,
    bounded(
      word,
      {
        x: letter.x - (from.vertical ? 0 : pivot),
        y: letter.y - (from.vertical ? pivot : 0),
        vertical: from.vertical,
      },
      playRows(level),
    ),
  )
  const travel = Math.hypot(event.clientX - x, event.clientY - y) / size
  const elapsed =
    event.timeStamp !== undefined && gesture.started !== undefined ? event.timeStamp - gesture.started : Infinity
  // A quick stroke may arrive as just down and up. Give its endpoint the
  // same forgiveness as a preview held over a slot, even without a move event.
  const quick = elapsed <= 220 && travel >= 1.1 && travel * 100 >= elapsed
  const settled =
    gesture.contact && Math.hypot(event.clientX - gesture.contact.x, event.clientY - gesture.contact.y) < size * 0.1
  const fitted = slotsFor(level, index).some(slot => samePlacement(slot, from))
  let best = Infinity
  let insideSlot = false
  const free = level.openWater || level.stars
  let snapped: Placement | undefined
  // A deliberate pull below the last row must beat a fast snap to the
  // bottom of the outline, even if the strip still overlaps it.
  const parking = !free && pointer.y >= 8.75 && letter.y >= 8.65
  for (const { to, grip, crossings } of targets) {
    if (parking) break
    const turns = to.vertical !== from.vertical
    // Pulling a hinge letter into its own slot also works with a short
    // stroke. Elsewhere, ignore small wobbles near perpendicular slots.
    if (turns && !locked && !sameCell(grip, start) && travel < 0.5) continue

    // A finger can be nearly half a tile away from the letter's center.
    // Accept either a pointer in the outline or a visibly aligned strip.
    // On open water the other word's letter is the visible destination.
    // Don't attract the pointer to an invisible extension of that word.
    const pair = partner(level, index, to)
    const proximity = (point: Pos) =>
      free
        ? Math.min(...crossings.map(c => Math.hypot(c.x - point.x, c.y - point.y)))
        : Math.min(
            distance(point, to, word.length),
            pair ? distance(point, pair.to, level.words[pair.index].length) : Infinity,
          )
    const direct = proximity(pointer)
    // Once the pointer is inside a slot, only another slot under that
    // same pointer can compete. A previous snap on a nearby arm must yield.
    const inside = direct <= 0.5
    if (insideSlot && !inside) continue
    const visible = proximity(letter)
    const gripDistance = Math.hypot(grip.x - pointer.x, grip.y - pointer.y)
    const aligned = Math.min(
      gripDistance,
      turns ? Math.hypot(grip.x - letter.x, grip.y - letter.y) : Math.hypot(to.x - floating.x, to.y - floating.y),
    )
    const matching = crossings.some(c => sameCell(c, grip))
    const held = locked === to
    const incoming = (quick || (held && settled)) && !free && !fitted && proximity(start) > 1.25
    const reach = incoming ? 1.1 : held ? 0.94 : touch ? 0.78 : 0.67
    // Once both finger and letter have cleared a full cell, a clamped
    // board edge must not pull the strip back to a distant snap.
    const near = Math.min(direct, visible)
    if (!free && near > Math.max(0.99, reach)) continue
    // Make a lit placement slightly sticky on lift, but allow a deliberate
    // pull into another slot. Exact letter joins win at intersections.
    let score = near <= reach ? Math.min(direct, visible + 0.09) : Infinity
    if (aligned <= reach + (matching ? 0.08 : 0) && (!free || !turns || matching || near <= reach)) {
      score = Math.min(score, aligned - (matching ? 0.44 : turns ? 0.22 : 0.31))
    }
    if (held) score -= 0.16
    // At an edge a clamped strip can look perfectly aligned with a
    // perpendicular slot even though the grabbed cell is two places off.
    if (!free && inside && gripDistance < 0.32) score -= 0.32
    if ((inside && !insideSlot) || score < best) {
      best = score
      insideSlot = inside
      snapped = to
    }
  }
  // Only a direct hit on a word can trade places. An open slot under
  // the finger still wins at a crossing. Never magnetize a passing drag
  // to a neighbour, or exchange two words at their original shared cell.
  if (!insideSlot && travel >= 0.45 && distance(pointer, from, word.length) > 0.5) {
    gesture.swaps ??= swapTargets(level, board, index)
    let swap: number | undefined
    let nearest = Infinity
    for (const i of gesture.swaps) {
      const to = board[i]
      const gap = distance(pointer, to, word.length)
      const held = locked === to
      if (gap > (held ? 0.61 : 0.5)) continue
      const score = gap - (held ? 0.09 : 0) - (to.vertical === from.vertical ? 0.03 : 0)
      if (score < nearest) {
        nearest = score
        swap = i
      }
    }
    if (swap !== undefined) {
      const target = board[swap]
      return { index, position: target, target, valid: true, snapped: true, swap }
    }
  }
  let target = snapped ?? { ...from, x: Math.round(floating.x), y: Math.round(floating.y) }
  // Pulling a fitted word into open space can leave its far end on the
  // crossing. Show a nearby clear landing in the outline before release.
  // Never rescue an explicit drop onto a mismatched letter.
  if (
    !snapped &&
    !free &&
    fitted &&
    !canPlace(level, board, index, target) &&
    !board.some((p, i) => i !== index && distance(pointer, p, level.words[i].length) <= 0.5)
  ) {
    // Score whole cells so fractional touch coordinates cannot break a
    // tie differently from frame to frame. Prefer the direction of travel.
    const rounded = target
    const dx = rounded.x - from.x
    const dy = rounded.y - from.y
    let closest = Infinity
    for (let x = rounded.x - 2; x <= rounded.x + 2; x++) {
      for (let y = rounded.y - 2; y <= rounded.y + 2; y++) {
        const error = (x - rounded.x) ** 2 + (y - rounded.y) ** 2
        const forward = (x - from.x) * dx + (y - from.y) * dy
        if (error > 4 || forward <= 0) continue
        const cost = error - forward * 0.01
        if (cost >= closest) continue
        const candidate = { x, y, vertical: from.vertical }
        if (!canPlace(level, board, index, candidate)) continue
        closest = cost
        target = candidate
      }
    }
  }
  return {
    index,
    position: snapped ?? floating,
    target,
    valid: canPlace(level, board, index, target),
    snapped: !!snapped,
  }
}

export function litCells(targets: Target[]) {
  return new Set(targets.flatMap(t => t.crossings.map(keyOf)))
}
