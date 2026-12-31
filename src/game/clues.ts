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
      pt ? 'Que palavra você pode afastar para abrir espaço?' : 'Which word could you set aside for a moment?',
      pt ? `Afaste ${word} para abrir espaço.` : `Try sliding ${word} clear of the outline.`,
    )
  }
  if (fitted) {
    return whole(
      pt ? 'Que palavra já encaixada caberia em outro lugar?' : 'Could a word that fits belong somewhere else?',
      pt ? `Procure outro lugar para ${word}.` : `Look for another space for ${word}.`,
    )
  }

  const target = closestReading(level, board)!
  const there = cells(word, to)
  // A linked pair already shares its crossing even while both words are
  // loose. Point to a new crossing or ask about the shape of the pair.
  const linked = level.linked?.includes(index) ? level.linked.find(i => i !== index) : undefined
  const joins = target.flatMap((p, i) => {
    if (i === index || i === linked) return []
    const other = cells(words[i], p)
    const a = there.findIndex(c => other.some(q => sameCell(c, q)))
    if (a === -1) return []
    const b = other.findIndex(c => sameCell(c, there[a]))
    const partner = cells(words[i], board[i])[b]
    if (sameCell(here[a], partner)) return []
    return [{ name: words[i], a, partner, ready: samePlacement(p, board[i]) }]
  })
  // Show two crossings when they form a bridge. With an empty outline,
  // point out just one pair so there's still a decision to make.
  const ready = joins.filter(j => j.ready)
  const [first, second] = ready.length ? ready : joins.slice(0, 1)
  if (!first) {
    if (linked !== undefined) {
      const other = words[linked]
      return whole(
        pt ? 'Qual cruzamento tem o formato da dupla?' : 'Which crossing matches the shape of the pair?',
        pt ? `Procure espaço para ${word} e ${other} juntas.` : `Look for room for both ${word} and ${other}.`,
      )
    }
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
