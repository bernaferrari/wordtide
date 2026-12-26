import { samePlacement } from './rules.ts'
import type { Level, Placement } from './types.ts'

// The first two pieces can exchange places on a two-reading day. Their
// order on the board determines the sentence, regardless of move order.
function puzzle(
  title: string,
  line: string,
  words: string,
  start: string,
  solution: string,
  nudge: string,
  other?: string,
) {
  const parse = (codes: string) =>
    codes.split(' ').map(t => ({ x: t.charCodeAt(0) - 65, y: Number(t[1]) - 1, vertical: t[2] === 'V' }))
  const level: Level = {
    title,
    line,
    words: words.split(' '),
    start: parse(start),
    solution: parse(solution),
    fixed: [],
  }
  const reverse = other
    ? { ...level, line: other, solution: [level.solution[1], level.solution[0], ...level.solution.slice(2)] }
    : undefined
  return { level, nudge, reverse }
}

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const dayKey = (id: number) => weekdays[id].slice(0, 3).toLowerCase()
export function dayIndex(key: string | null, now = new Date()) {
  const pinned = weekdays.findIndex((_, i) => dayKey(i) === key)
  return pinned >= 0 ? pinned : (now.getDay() + 6) % 7
}

// A pilot week. Each day hands a word to the next, including Sunday
// back to Monday. The whole week is available while we test the pacing.
export const week = [
  puzzle(
    'Wet Paint',
    'At sunset the sea paints the sky.',
    'SEA SKY SUNSET PAINTS',
    'I6V G2H C5H A2V',
    'C5V E7H C5H E2V',
    'Match letters. Who paints whom?',
    'At sunset the sky paints the sea.',
  ),
  puzzle(
    'Paw Prints',
    'Our cat paints the town with four blue feet.',
    'CAT PAINTS TOWN BLUE FEET',
    'A1H C7H A3V I3V E9H',
    'D6V C7H F4V E1V C4H',
    'Which four-letter word touches BLUE?',
  ),
  puzzle(
    'The Trail',
    'The blue trail ends at a red door.',
    'BLUE TRAIL ENDS RED DOOR',
    'E1H C9H D2V I4V A3V',
    'G4V C5H B2H F7H D2V',
    'A word can fit and still need to move.',
  ),
  puzzle(
    'Visitors',
    'We knock. The moon opens the door in her socks.',
    'KNOCK MOON DOOR SOCKS',
    'A3V C9H E1H I3V',
    'F3V C4H D2V C7H',
    'Which O do the two short words share?',
  ),
  puzzle(
    'On Loan',
    'The moon lends us a wolf and a very long leash.',
    'MOON WOLF LENDS LEASH',
    'A3V I4V C1H C9H',
    'E3V C4V C6H G3V',
    'One word touches all three others.',
  ),
  puzzle(
    'In Pursuit',
    'The moon follows the wolf to the sea.',
    'MOON WOLF FOLLOWS SEA',
    'I3V F1H A2V B9H',
    'D3H D6H E2V E8H',
    'Match the letters. Read from the top.',
    'The wolf follows the moon to the sea.',
  ),
  puzzle(
    'Homecoming',
    'At sunset our cat comes home with the sea in her eyes.',
    'CAT HOME SUNSET SEA EYES',
    'C6V D9H B1H I3V A3V',
    'H4V C3H C6H C6V F3V',
    'Where does the cat belong?',
  ),
]

export function reading(id: number, board: Placement[]) {
  const { level, reverse } = week[id]
  return reverse && samePlacement(board[0], reverse.solution[0]) ? reverse : level
}
