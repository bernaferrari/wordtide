import { canPlace, cells, slotMoves } from './rules.ts'
import { bounded, keyOf } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

type Target = { to: Placement; cell: Pos; letter: number; empty?: boolean }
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
  for (const { to, crossings } of slotMoves(level, board, index)) {
    const turns = to.vertical !== board[index].vertical
    if (!turns && !crossings.length) {
      targets.push({ to, letter: pivot, cell: cells(level.words[index], to)[pivot], empty: true })
    }
    for (const cell of crossings) {
      const letter = to.vertical ? cell.y - to.y : cell.x - to.x
      // A turn needs a real matching letter under the finger. Never swing a
      // word around just because an unrelated letter would happen to fit.
      if (!turns || letter === pivot) targets.push({ to, cell, letter })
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
  for (const { to, cell, letter, empty } of targets) {
    const held = letter === pivot && !empty
    // A small wobble while pressing a word must not turn it onto an
    // adjacent matching tile before the pointer even leaves its own cell.
    if (to.vertical !== from.vertical && Math.max(Math.abs(dx), Math.abs(dy)) < .5) continue
    const distance = held ? Math.hypot(cell.x - finger.x - dx, cell.y - finger.y - dy)
      : Math.hypot(to.x - floating.x, to.y - floating.y)
    const tolerance = held ? (touch ? .83 : .75) : (touch ? .7 : .62)
    const score = distance + (held ? 0 : .12)
    if (distance <= tolerance && score < best) {
      best = score
      snapped = to
    }
  }
  const target = snapped ?? { ...from, x: Math.round(floating.x), y: Math.round(floating.y) }
  return { index, position: snapped ?? floating, target, valid: canPlace(level, board, index, target), targets }
}

export function litCells(targets: Target[]) {
  return new Set(targets.filter(t => !t.empty).map(({ cell }) => keyOf(cell)))
}
