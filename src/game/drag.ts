import { canPlace, cells, joiningMoves } from './rules.ts'
import { shapeFor } from './shapes.ts'
import { bounded, keyOf } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

type Target = { to: Placement; cell: Pos; letter: number }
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
  targets: Target[]
}

export function dragTargets(level: Level, board: Placement[], index: number, pivot: number): Target[] {
  const targets: Target[] = []
  for (const { to, cell } of joiningMoves(level, board, index)) {
    if (level.frame && !cells(level.words[index], to).every(p => shapeFor(level)[p.y][p.x])) continue
    const letter = to.vertical ? cell.y - to.y : cell.x - to.x
    // Only offer an automatic turn for the letter actually held. This keeps
    // an unrelated repeated letter from swinging a word out of the hand.
    if (to.vertical === board[index].vertical || letter === pivot) {
      targets.push({ to, cell, letter })
    }
  }
  return targets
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
  const touch = event.pointerType === 'touch'
  let best = Infinity
  let snapped: Placement | undefined
  for (const { to, cell, letter } of targets) {
    const held = letter === pivot
    const distance = held ? Math.hypot(cell.x - finger.x - dx, cell.y - finger.y - dy)
      : Math.hypot(to.x - floating.x, to.y - floating.y)
    const tolerance = held ? (touch ? .86 : .77) : (touch ? .68 : .56)
    const score = distance + (held ? 0 : .15)
    if (distance <= tolerance && score < best) {
      best = score
      snapped = to
    }
  }
  const target = snapped ?? { ...from, x: Math.round(floating.x), y: Math.round(floating.y) }
  return { index, position: snapped ?? floating, target, valid: canPlace(level, board, index, target), targets }
}

export function litCells(targets: Target[]) {
  return new Set(targets.map(({ cell }) => keyOf(cell)))
}
