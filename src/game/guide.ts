import { portuguese } from '../books/index.ts'
import { getHint } from './hints.ts'
import { cells, samePlacement, slotMoves, slotsFor } from './rules.ts'
import { alignedTurn, sameCell, turn } from './movement.ts'
import type { Move } from './movement.ts'
import type { Level, Placement, Pos } from './types.ts'

export type Guide = {
  index: number
  start: Pos
  end?: Pos
  also?: Pos[]
  text: string
  outline?: Move
  whole?: boolean
}

function nameLetter(word: string, i: number) {
  const letter = word[i]
  if (portuguese) {
    if (word.indexOf(letter) === word.lastIndexOf(letter)) return 'o ' + letter
    return (
      (word.indexOf(letter) === i ? 'o primeiro ' : word.lastIndexOf(letter) === i ? 'o último ' : 'o do meio, ') +
      letter
    )
  }
  if (word.indexOf(letter) === word.lastIndexOf(letter)) return 'the ' + letter
  const which = word.indexOf(letter) === i ? 'first' : word.lastIndexOf(letter) === i ? 'last' : 'middle'
  return 'the ' + which + ' ' + letter
}

// The preview already shows where to put the word. Use the one line of
// space underneath it to explain what the player can see on this board.
export function explainFit(level: Level, board: Placement[], { index, to }: Move) {
  const word = level.words[index]
  const slots = slotsFor(level, index)
  const here = cells(word, board[index])
  const there = cells(word, to)
  const pivot = there.findIndex((c, i) => sameCell(c, here[i]))
  if (pivot !== -1 && board[index].vertical !== to.vertical) {
    if (portuguese) return 'Gire ' + word + ' em torno da letra ' + word[pivot] + '.'
    return 'Turn ' + word + ' around ' + nameLetter(word, pivot) + '.'
  }

  const matches = board.flatMap((p, i) => {
    if (i === index) return []
    const tiles = cells(level.words[i], p)
    const k = there.findIndex(c => tiles.some(t => sameCell(t, c)))
    return k === -1 ? [] : [{ word: level.words[i], letter: word[k] }]
  })
  if (portuguese) {
    if (matches.length > 2) return word + ' cruza ' + matches.length + ' palavras de uma vez.'
    if (matches.length === 2) return word + ' une ' + matches[0].word + ' e ' + matches[1].word + '.'
    if (matches.length) return word + ' cruza ' + matches[0].word + ' na letra ' + matches[0].letter + '.'
    if (slots.length === 1) return 'Só ' + word + ' tem ' + word.length + ' letras.'
    return 'Mova ' + word + ' para o contorno ou toque em Colocar.'
  }
  if (matches.length > 2) return word + ' crosses ' + matches.length + ' words at once.'
  if (matches.length === 2) return word + ' links ' + matches[0].word + ' and ' + matches[1].word + '.'
  if (matches.length) return word + ' crosses ' + matches[0].word + ' at ' + matches[0].letter + '.'
  if (slots.length === 1) return 'Only ' + word + ' has ' + word.length + ' letters.'
  return 'Move ' + word + ' to the dotted outline, or tap Place.'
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
        text: portuguese
          ? 'Toque em ' + word + ' para girar ou arraste até o lugar.'
          : 'Tap ' + word + ' to turn it, or drag it into place.',
      }
    }
    const pivot = here.findIndex((p, i) => sameCell(p, there[i]) && visible(p))
    if (pivot !== -1) {
      const rotated = turn(level, board, index, pivot)
      if (rotated && samePlacement(rotated, to)) {
        return {
          index,
          start: here[pivot],
          text: portuguese
            ? 'Toque em ' + word + ' para girar.'
            : 'Tap ' + nameLetter(word, pivot) + ' in ' + word + ' to turn it.',
        }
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
    const text = portuguese
      ? 'Arraste ' + nameLetter(word, k) + ' de ' + word + ' até ' + nameLetter(anchor, j) + ' de ' + anchor + '.'
      : 'Drag ' + nameLetter(word, k) + ' in ' + word + ' onto ' + nameLetter(anchor, j) + ' in ' + anchor + '.'
    return { index, start: here[k], end, text }
  }
  if (!slot && !level.openWater && !level.stars) {
    return {
      index,
      start: here.find(visible) ?? here[0],
      outline: next,
      text: portuguese ? 'Toque no contorno para afastar ' + word + '.' : 'Tap the outline to set ' + word + ' aside.',
    }
  }
  const text = portuguese
    ? 'Leve ' + word + ' até o contorno.'
    : turning
      ? 'Tap the outline to turn and place ' + word + '.'
      : 'Move ' + word + ' into the outline.'
  return { index, start: here.find(visible) ?? here[0], outline: next, text }
}
