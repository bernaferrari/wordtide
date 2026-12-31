import { samePlacement, swapped } from '../game/rules.ts'
import type { Level, Placement } from '../game/types.ts'
import type { Move } from '../game/movement.ts'
import { getHint } from '../game/hints.ts'
import { layout } from '../game/layout.ts'
import type { Story } from './stories.ts'

// Keep the word order and colors across the three boards. In the last deal
// five words are in slots, but their local matches don't extend to a finish.
type Scene = [title: string, line: string, start: string, solution: string, fixed?: number]

function story(language: Story['language'], title: string, pieces: string, scenes: Scene[]): Story {
  const words = pieces.split(' ')
  return {
    id: 'six',
    language,
    title,
    pages: scenes.map(([title, line, start, solution, fixed]) => ({
      title,
      line,
      pieces,
      rule: 'plain',
      layout: { title, line, words, ...layout(start, solution, fixed) },
    })),
  }
}

export const six = story('en', 'Six Words', 'HOME HEART EARTH WATER WARM OTHER', [
  [
    'The Pit',
    'On the way home we shared a peach. My brother kept the pit.',
    'F1H C5H I3V A3V D3H B9H',
    'B7H C5H C1V E4V B2H G4V',
    1,
  ],
  [
    'Two Jobs',
    'He dug a hole in the warm earth. I went for water.',
    'I6V C9H E1H A5V C6H E3H',
    'A4H C7H G4V B2H F5H D1V',
  ],
  [
    'The First Peach',
    'Years later, a box arrived. Half a peach and a paper heart. “I ate the other half.”',
    'C1H E5V E6H A8H I1V G2V',
    'I1V E5V E6H G2V F3H A8H',
  ],
])

export const seis = story('pt-BR', 'Seis palavras', 'CASA TERRA PORTA CALOR AMOR OUTRA', [
  [
    'O caroço',
    'No caminho de casa, dividimos um pêssego. Meu irmão guardou o caroço.',
    'A9H D6H E8H A1H G1V I1V',
    'A7H D6H D3V F2V A5H H2V',
    1,
  ],
  [
    'Duas tarefas',
    'Naquele calor, ele cavou um buraco na terra. Eu fui buscar água.',
    'H1V C9H A1H A5V C4H D6H',
    'I4V E5H A3H G1V B7H B3V',
  ],
  [
    'O primeiro fruto',
    'Anos depois, meio pêssego à minha porta. “Comi a outra metade. Com amor, seu irmão.”',
    'B2V E3V A7H C9H B5H G2V',
    'B2V E6H E3V G2V B5H A7H',
  ],
])

// All three outlines have unique finishes. If a word's destination is
// occupied, a legal exchange can free it without a parking move.
export function sixHint(level: Level, board: Placement[]): Move | null {
  for (const [index, to] of level.solution.entries()) {
    const swap = board.findIndex(p => samePlacement(to, p))
    if (swap >= 0 && swapped(level, board, index, swap)) return { index, to, swap }
  }
  return getHint(level, board)
}
