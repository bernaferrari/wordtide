import type { Level } from './types.ts'

const inks: Partial<Record<string, number>> = { RED: 0, BLUE: 5, GOLD: 7 }

// A piece keeps its ink when it travels out of one sentence and into
// the next board. Never reorder the pieces: saves and hints use their IDs.
export function colorChapters(levels: Level[], size: number): Level[] {
  const previous = new Map<string, number>()
  return levels.map((level, id) => {
    if (id % size === 0) previous.clear()
    const tones = level.words.map(word => previous.get(word) ?? inks[word] ?? -1)
    const available = Array.from({ length: 8 }, (_, n) => n).filter(n => !tones.includes(n))
    previous.clear()
    for (const [i, word] of level.words.entries()) {
      if (tones[i] === -1) tones[i] = available.shift()!
      previous.set(word, tones[i])
    }
    return { ...level, tones }
  })
}

export function colorClass(level: Level, index: number) {
  return 'color-' + (level.tones?.[index] ?? index)
}
