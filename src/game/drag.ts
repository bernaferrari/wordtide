import { clampPair, partner } from './pieces.ts'
import { canPlace, cells, slotMoves } from './rules.ts'
import { bounded, keyOf, sameCell } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

type Target = { to: Placement; grip: Pos; crossings: Pos[] }
export type Gesture = {
  index: number
  pointer: number
  x: number
  y: number
  origin: Pos
  pivot: number
  size: number
  targets: Target[]
  dragging: boolean
  locked?: Placement
}
export type Drag = {
  index: number
  position: Placement
  target: Placement
  valid: boolean
  snapped: boolean
}

export function dragTargets(level: Level, board: Placement[], index: number, pivot: number): Target[] {
  // Only the visible geometry and letters on the board determine eligibility.
  return slotMoves(level, board, index).map(({ to, crossings }) => ({
    to,
    crossings,
    grip: cells(level.words[index], to)[pivot],
  }))
}

type Pointer = { clientX: number; clientY: number; pointerType: string }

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
  const gripX = (x - origin.x) / size - start.x
  const gripY = (y - origin.y) / size - start.y
  const keepOffset = Math.max(Math.abs(gripX), Math.abs(gripY)) <= 0.51
  const letter = { x: pointer.x - (keepOffset ? gripX : 0), y: pointer.y - (keepOffset ? gripY : 0) }
  const floating = clampPair(
    level,
    index,
    bounded(word, {
      x: letter.x - (from.vertical ? 0 : pivot),
      y: letter.y - (from.vertical ? pivot : 0),
      vertical: from.vertical,
    }),
  )
  let best = Infinity
  let insideSlot = false
  const free = level.openWater || level.stars
  let snapped: Placement | undefined
  for (const { to, grip, crossings } of targets) {
    const turns = to.vertical !== from.vertical
    // Pulling a hinge letter into its own slot also works with a short
    // stroke. Elsewhere, ignore small wobbles near perpendicular slots.
    if (turns && !locked && !sameCell(grip, start) && Math.hypot(event.clientX - x, event.clientY - y) < size * 0.5)
      continue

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
    const aligned = Math.min(
      Math.hypot(grip.x - pointer.x, grip.y - pointer.y),
      turns ? Math.hypot(grip.x - letter.x, grip.y - letter.y) : Math.hypot(to.x - floating.x, to.y - floating.y),
    )
    const matching = crossings.some(c => sameCell(c, grip))
    const held = locked === to
    const reach = held ? (touch ? 1.12 : 1) : touch ? 0.78 : 0.67
    const near = Math.min(direct, visible)
    // Make a lit placement slightly sticky on lift, but allow a deliberate
    // pull into another slot. Exact letter joins win at intersections.
    let score = near <= reach ? Math.min(direct, visible + 0.09) : Infinity
    if (aligned <= reach + (matching ? 0.08 : 0) && (!free || !turns || matching || near <= reach)) {
      score = Math.min(score, aligned - (matching ? 0.44 : turns ? 0.22 : 0.31))
    }
    if (held) score -= 0.16
    if ((inside && !insideSlot) || score < best) {
      best = score
      insideSlot = inside
      snapped = to
    }
  }
  const target = snapped ?? { ...from, x: Math.round(floating.x), y: Math.round(floating.y) }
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
