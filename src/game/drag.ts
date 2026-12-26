import { canPlace, cells, slotMoves } from './rules.ts'
import { bounded, keyOf } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

type Target = { to: Placement; grip: Pos; crossings: Pos[] }
export type Gesture = {
  index: number
  pointer: number
  x: number
  y: number
  pivot: number
  size: number
  targets: Target[]
  dragging: boolean
}
export type Drag = {
  index: number
  position: Placement
  target: Placement
  valid: boolean
}

export function dragTargets(level: Level, board: Placement[], index: number, pivot: number): Target[] {
  // Only the visible geometry and letters on the board determine eligibility.
  // A grab anywhere on the strip can reach every legal slot of its length.
  return slotMoves(level, board, index).map(({ to, crossings }) => ({
    to, crossings, grip: cells(level.words[index], to)[pivot],
  }))
}

type Pointer = { clientX: number; clientY: number; pointerType: string }

export function getDrag(gesture: Gesture, event: Pointer, level: Level, board: Placement[]): Drag {
  const { x, y, size, index, pivot, targets } = gesture
  const from = board[index]
  const word = level.words[index]
  const dx = (event.clientX - x) / size
  const dy = (event.clientY - y) / size
  const floating = bounded(word, { x: from.x + dx, y: from.y + dy, vertical: from.vertical })
  const finger = cells(word, from)[pivot]
  const px = finger.x + dx, py = finger.y + dy
  const touch = event.pointerType === 'touch'
  let best = Infinity
  let snapped: Placement | undefined
  for (const { to, grip, crossings } of targets) {
    const turns = to.vertical !== from.vertical
    // Keep taps and small wobbles separate from intentional drags.
    if (turns && Math.hypot(dx, dy) < .5) continue

    // Distance to the whole slot, including the gaps between its dots.
    const along = to.vertical ? py - to.y : px - to.x
    const across = to.vertical ? px - to.x : py - to.y
    const distance = Math.hypot(across, Math.max(0, -along, along - word.length + 1))
    const aligned = turns ? Math.hypot(px - grip.x, py - grip.y) : Math.hypot(to.x - floating.x, to.y - floating.y)
    const matching = crossings.some(c => c.x === grip.x && c.y === grip.y)
    const tolerance = matching ? (touch ? .83 : .75) : (touch ? .7 : .62)
    // Prefer a deliberate letter-to-letter join where two slots intersect.
    // Keep a tighter capture area when grabbing by an unrelated letter.
    const score = Math.min(aligned <= tolerance ? aligned - (matching ? .35 : .18) : Infinity,
      distance <= (touch ? .65 : .55) ? distance : Infinity)
    if (score < best) {
      best = score
      snapped = to
    }
  }
  const target = snapped ?? { ...from, x: Math.round(floating.x), y: Math.round(floating.y) }
  return { index, position: snapped ?? floating, target, valid: canPlace(level, board, index, target) }
}

export function litCells(targets: Target[]) {
  return new Set(targets.flatMap(t => t.crossings.map(keyOf)))
}
