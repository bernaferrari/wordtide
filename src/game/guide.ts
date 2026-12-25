import { getHint } from './hints.ts'
import { cells, joiningMoves, samePlacement } from './rules.ts'
import type { Move } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

export type Guide = { index: number; start: Pos; end?: Pos; text: string; outline?: Move }

// Convert the solver's next step into a single physical gesture. The same
// guidance also works after an unexpected move or part of an alternate solve.
export function guideMove(level: Level, board: Placement[]): Guide | null {
  const next = getHint(level, board)
  if (!next) return null
  const { index, to } = next
  const word = level.words[index]
  const from = board[index]
  const here = cells(word, from)
  const there = cells(word, to)
  const pivot = here.findIndex((p, i) => p.x === there[i].x && p.y === there[i].y)
  if (pivot !== -1 && from.vertical !== to.vertical) {
    return { index, start: here[pivot], text: 'Tap the ' + word[pivot] + ' in ' + word + ' to turn it.' }
  }
  const crossing = joiningMoves(level, board, index).find(move => samePlacement(move.to, to))
  if (!crossing) {
    // Sometimes a piece has to move into open water before it can be joined.
    const text = from.vertical === to.vertical ? 'Move ' + word + ' into the outline.' : 'Tap the outline to turn and place ' + word + '.'
    return { index, start: here[0], outline: next, text }
  }
  const end = crossing.cell
  const k = to.vertical ? end.y - to.y : end.x - to.x
  const other = board.findIndex((p, i) => i !== index && cells(level.words[i], p).some(c => c.x === end.x && c.y === end.y))
  const letter = word[k]
  const text = 'Drag the ' + letter + ' in ' + word + ' onto the ' + letter + ' in ' + level.words[other] + '.'
  return { index, start: here[k], end, text }
}
