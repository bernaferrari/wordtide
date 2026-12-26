import { getHint } from './hints.ts'
import { cells, samePlacement, slotMoves } from './rules.ts'
import { alignedTurn, sameCell, turn } from './movement.ts'
import type { Move } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

export type Guide = { index: number; start: Pos; end?: Pos; text: string; outline?: Move; whole?: boolean }

function nameLetter(word: string, i: number) {
  const letter = word[i]
  if (word.indexOf(letter) === word.lastIndexOf(letter)) return 'the ' + letter
  const which = word.indexOf(letter) === i ? 'first' : word.lastIndexOf(letter) === i ? 'last' : 'middle'
  return 'the ' + which + ' ' + letter
}

// Suggest only gestures that reach the intended slot in one move. Use a
// tappable outline for a free-standing placement or a temporary parking spot.
export function guideMove(level: Level, board: Placement[]): Guide | null {
  const next = getHint(level, board)
  if (!next) return null
  const { index, to } = next
  const word = level.words[index]
  const from = board[index]
  const here = cells(word, from)
  const there = cells(word, to)
  const turning = from.vertical !== to.vertical
  const visible = (p: Pos) =>
    !board.some(
      (q, i) => i > index && !level.fixed.includes(i) && cells(level.words[i], q).some(cell => sameCell(cell, p)),
    )

  if (turning) {
    const aligned = alignedTurn(level, board, index)
    if (aligned && samePlacement(aligned, to)) {
      return {
        index,
        start: here.find(visible) ?? here[0],
        whole: true,
        text: 'Tap ' + word + ' to turn it, or drag it into place.',
      }
    }
    const pivot = here.findIndex((p, i) => sameCell(p, there[i]) && visible(p))
    if (pivot !== -1) {
      const rotated = turn(level, board, index, pivot)
      if (rotated && samePlacement(rotated, to)) {
        return { index, start: here[pivot], text: 'Tap ' + nameLetter(word, pivot) + ' in ' + word + ' to turn it.' }
      }
    }
  }
  const slot = slotMoves(level, board, index).find(move => samePlacement(move.to, to))
  for (const end of slot?.crossings ?? []) {
    const k = there.findIndex(p => sameCell(p, end))
    if (!visible(here[k])) continue
    const other = board.findIndex((p, i) => i !== index && cells(level.words[i], p).some(c => sameCell(c, end)))
    const anchor = level.words[other]
    const j = cells(anchor, board[other]).findIndex(p => sameCell(p, end))
    const text =
      'Drag ' + nameLetter(word, k) + ' in ' + word + ' onto ' + nameLetter(anchor, j) + ' in ' + anchor + '.'
    return { index, start: here[k], end, text }
  }
  const text = turning ? 'Tap the outline to turn and place ' + word + '.' : 'Move ' + word + ' into the outline.'
  return { index, start: here.find(visible) ?? here[0], outline: next, text }
}
