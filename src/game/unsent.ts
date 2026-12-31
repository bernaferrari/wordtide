import { layout } from './layout.ts'
import { colorChapters } from './tones.ts'
import type { Level } from './types.ts'

function letter(title: string, line: string, pieces: string, start: string, solution: string): Level {
  return { title, line, words: pieces.split(' '), ...layout(start, solution) }
}

// One private note to the other brother for each chapter. Nearly every word
// is loose, and a word already on the outline is always where it belongs.
export const unsent: Level[] = colorChapters(
  [
    letter(
      'One Digit Short',
      'I can dial your number in the dark. I stop one digit short.',
      'DIAL YOUR DARK STOP DIGIT SHORT',
      'C1V D9H E1V G4V A1V I5V',
      'F2H D5V H1V B6V F2V B6H',
    ),
    letter(
      'Two for Home',
      'I told the man at the desk, “Two for home.” He put down the right town.',
      'TOLD DESK HOME DOWN TWO PUT MAN',
      'C1H H6V A9H F6V A4V B7H D4H',
      'B5H E5V G2V F3H C3V A3H I1V',
    ),
    // SIDE and SAME grow from one S.
    letter(
      'Your Side',
      'I left your side of the room exactly the same. Even the dust.',
      'LEFT YOUR SIDE ROOM SAME EVEN DUST',
      'A3V C1H I6V I1V A8H C3V E5H',
      'F6V C1H D4V F1V D4H D7H C9H',
    ),
    letter(
      'Out Loud',
      'A wave took my first “sorry” in the sand. I made the next one out loud.',
      'WAVE TOOK MADE NEXT LOUD ONE OUT',
      'C1H F9H D5H F3H A9H I5V A7H',
      'C8H A4H A6H A1V C3V F6V F6H',
    ),
    // MINE and TIME meet in the glass at M.
    letter(
      'At the Glass',
      'Your left hand rose at the same time as mine. Then you winked.',
      'YOUR HAND MINE ROSE SAME TIME LEFT',
      'I2V A6V E6H E1H E9H A1V D3H',
      'C6V G4V E6H B7H C1V E4V B4H',
    ),
    letter(
      'Two Chairs',
      'I used to save you a seat. Now I just pull up two chairs.',
      'USED SAVE SEAT JUST PULL TWO YOU NOW',
      'C9H I1V G3V B1V E4V G8H D1V B6V',
      'A5H C2V G3V E3H A4V G6H F1V I5V',
    ),
  ],
  1,
)
