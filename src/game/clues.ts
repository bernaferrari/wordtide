import { closestReading } from './hints.ts'
import { sameCell, type Move } from './movement.ts'
import { cells, samePlacement, slotsFor } from './rules.ts'
import type { Guide } from './guide.ts'
import type { Level, Placement } from './types.ts'

export type Clue = { question: string; focus: Guide }
export type Assistance = { move: Move } & ({ step: 'question' | 'focus'; clue: Clue } | { step: 'preview' })

// A nudge describes a relationship the player can verify. The second tap
// points at letters in their current positions, never at a destination.
export function clueFor(level: Level, board: Placement[], move: Move, pt: boolean): Clue {
  const { index, to } = move
  const { words } = level
  const word = words[index]
  const here = cells(word, board[index])
  const slots = slotsFor(level, index)
  const whole = (question: string, text: string) => ({
    question,
    focus: { index, text, whole: true, start: here[0] },
  })
  const fitted = slots.some(p => samePlacement(p, board[index]))
  if (!slots.some(p => samePlacement(p, to))) {
    return whole(
      pt ? 'Que palavra pode sair por um instante?' : 'Which word could you set aside for a moment?',
      pt ? `Afaste ${word} para abrir espaço.` : `Try sliding ${word} clear of the outline.`,
    )
  }
  if (fitted) {
    return whole(
      pt ? 'Uma palavra já encaixada pode mudar de lugar?' : 'Could a word that fits belong somewhere else?',
      pt ? `Procure outro lugar para ${word}.` : `Look for another space for ${word}.`,
    )
  }

  const target = closestReading(level, board)!
  const there = cells(word, to)
  const joins = target.flatMap((p, i) => {
    if (i === index) return []
    const other = cells(words[i], p)
    const a = there.findIndex(c => other.some(q => sameCell(c, q)))
    if (a === -1) return []
    const b = other.findIndex(c => sameCell(c, there[a]))
    return [{ name: words[i], a, partner: cells(words[i], board[i])[b], ready: samePlacement(p, board[i]) }]
  })
  // Show two crossings when they form a bridge. With an empty outline,
  // point out just one pair so there's still a decision to make.
  const ready = joins.filter(j => j.ready)
  const [first, second] = ready.length ? ready : joins.slice(0, 1)
  if (!first) {
    return whole(
      pt ? `Onde cabem ${word.length} letras?` : `Where could ${word.length} letters fit?`,
      pt ? `Conte as letras de ${word}.` : `Count the letters in ${word}.`,
    )
  }
  const { name, a, partner } = first
  const letter = word[a]
  const question = second
    ? pt
      ? `Que palavra liga ${name} a ${second.name}?`
      : `Which word can link ${name} and ${second.name}?`
    : first.ready
      ? pt
        ? `Que palavra pode cruzar ${name} na letra ${letter}?`
        : `What could cross ${name} at ${letter}?`
      : words.filter(w => w.length === word.length).length === 1
        ? pt
          ? `Qual é a única palavra de ${word.length} letras?`
          : `Which word has exactly ${word.length} letters?`
        : pt
          ? `Que palavra pode cruzar ${name} no contorno?`
          : `Which word could meet ${name} inside the outline?`
  const text = second
    ? letter === word[second.a]
      ? pt
        ? `Use a letra ${letter} duas vezes em ${word}.`
        : `Use the letter ${letter} twice in ${word}.`
      : pt
        ? `Use as letras ${letter} e ${word[second.a]} de ${word}.`
        : `Use the ${letter} and ${word[second.a]} in ${word}.`
    : pt
      ? `${word} e ${name} podem se cruzar na letra ${letter}.`
      : `${word} and ${name} can meet at ${letter}.`
  return {
    question,
    focus: { index, text, start: here[a], end: partner, also: second && [here[second.a], second.partner] },
  }
}
