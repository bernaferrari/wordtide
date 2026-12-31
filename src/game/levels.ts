import { voyage, voyageLevels, seaNames, seaAt } from '../voyage/index.ts'
import { book, bookLevels } from '../books/index.ts'
import { days, weekTitles } from './daily.ts'
import { colorChapters } from './tones.ts'
import { deal, linkStory } from './deal.ts'
import { layout } from './layout.ts'
import { layouts } from './layouts.ts'
import { analyze, samePlacement } from './rules.ts'
import type { Level, Placement } from './types.ts'
import { chapters as storyChapters, verses } from './verses.ts'

// The story has one rule throughout. The old rotating rules are still
// available for comparison by opening the game with ?variations.
export const story: Level[] = colorChapters(
  verses.map((verse, i) => ({ ...verse, ...layouts[i] })),
  8,
)
const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
export const alternate = params.has('variations')
export const daily = params.has('daily') && !alternate && !params.has('cut')
export const cut = !alternate && params.has('cut')

// The short reading and variants keep their compact arrangements and saves.
// Longer story scenes append pieces, so each short scene can take a prefix.
function compact(number: number, board: ReturnType<typeof layout>): Level {
  const source = story[number - 1]
  const n = board.solution.length
  return { ...source, ...board, words: source.words.slice(0, n), tones: source.tones?.slice(0, n) }
}

const shortScenes: Partial<Record<number, Level>> = {
  16: compact(16, layout('I2V A6V F2V C9H', 'B5H E3H F2V C5V', 2)),
  25: compact(25, layout('A3V I5V C1H F4H', 'F4V C6H C4V F4H')),
  33: compact(33, layout('E2V B4V I3V G4V', 'E2V B4H E2H D7H')),
  43: compact(43, layout('C1H C9H A1V I1V I6V', 'H4V A6H E5H E3V C3V')),
}

// A shorter reading with its own saves. Preserve the opening and closing
// shapes, but let the story make sense without the intervening lines.
function scene(number: number, line?: string): Level {
  const level = shortScenes[number] ?? story[number - 1]
  return { ...level, line: line ?? level.line }
}
export const directorsCut: Level[] = [
  scene(1),
  scene(5, 'My handwriting, dated three summers from now. “Fly the red kite at twelve tonight.”'),
  scene(7),
  scene(12),
  scene(16),
  scene(25, 'In the attic we mend the torn kite with our map of the moon.'),
  scene(29, 'I say I’m sorry. He pulls me close. Now we’re both stuck together with glue.'),
  scene(30),
  scene(33),
  scene(42, 'At dawn the kite is gone. My brother is here.'),
  scene(43),
  scene(48),
]
const cutChapters = [0, 2, 5]
export const chapterArt = (chapter: number) =>
  voyage
    ? seaAt(chapter * 8)
    : (book?.chapters[chapter]?.art ?? (cut ? cutChapters[chapter] : daily ? chapter % 6 : chapter))
export const chapters = voyage
  ? Array.from({ length: 60 }, (_, i) => seaNames[seaAt(i * 8)])
  : book
    ? book.chapters.map(c => c.title)
    : daily
      ? weekTitles
      : cut
        ? cutChapters.map(i => storyChapters[i])
        : storyChapters

const openWater = new Set([6, 11, 16, 19, 24, 28, 32, 34, 39, 43, 46])
const constellations: Record<number, string> = {
  8: 'FIRST',
  12: 'TRAIN',
  15: 'EVEN',
  18: 'WHOLE',
  23: 'FIGHT',
  27: 'PASSES',
  30: 'BEACH',
  37: 'OLDER',
  41: 'LAND',
  44: 'AFTER',
  47: 'PAPER',
}

// Fog, Star Map and Open Water need a single connected target. Keep
// their original deals where a story board has split or starts blocked.
const variantBoards: Record<number, Partial<Level>> = {
  6: {
    ...layout('A8H H1V D6H', 'D3V F3V D6H'),
    words: ['LOST', 'WHEN', 'TEN'],
    line: 'We lost that kite when I was ten.',
  },
  8: {
    ...layout('I4V C5H A2H B6V', 'F1V C5H E5V D7H'),
    words: ['PICKS', 'FIRST', 'RING', 'ENDS'],
    line: 'He picks up before the first ring ends.',
  },
  10: layout('D9H E3V A1H', 'G2V E3V C5H'),
  13: {
    ...layout('B1H I4V D3V A8H', 'F4V C5H D3V B3H'),
    words: ['GROWN', 'BEARD', 'ONE', 'TOO'],
    line: 'He’s grown a beard. I have one too.',
  },
  14: {
    ...layout('A9H B7H I2V B1V', 'G3V B7H D4H E2V'),
    words: ['OFFERS', 'BIGGER', 'HALF', 'PEAR'],
    line: 'He offers me the bigger half of a pear.',
  },
  15: layout('A2V C9H E5H I1V', 'B6H E2V E5H G2V'),
  17: compact(17, layout('A9H I3V A1H', 'E3V C3H B5H')),
  19: layout('E7H C5H B9H F1V', 'G5V C5H D3V D3H'),
  20: {
    ...layout('B9H F3V B1H I3V', 'D4H F3V D3V C7H', 1),
    words: ['MOON', 'HOUSE', 'SMALL', 'BLUE'],
    line: 'On a map of the moon, a small blue dot marks our house.',
  },
  21: layout('D1H C4H C6H I3V', 'E2V G5V C6H C4H'),
  22: { ...layout('A3V I3V E9H C1V', 'F1V D5H C7H D5V'), words: story[21].words.slice(0, 4) },
  23: compact(23, layout('E9H F1H A2V D3H', 'D3H H3V B7H D3V')),
  24: { ...layout('G1V B9H A2H I2V', 'G1V D6H D4V B4H', 0), words: ['THOUGHT', 'MIGHT', 'COME', 'BACK'] },
  26: layout('C1H D9H A3H I5V E4V', 'B6H G3V E4H C5V E4V', 4),
  27: {
    ...layout('A2H B9H E2V I2V', 'E7H G3V E2V B6H', 2),
    words: ['SAY', 'SORRY', 'PASSES', 'GLUE'],
    line: 'I try to say sorry. He passes the glue.',
  },
  28: {
    ...layout('E1H A5V G3H D9H', 'E4V E7H C4H C3V'),
    words: ['THIS', 'SAY', 'OUT', 'LOUD'],
    line: 'This time I say it out loud. “I’m sorry.”',
  },
  29: layout('A3H B9H D1H A5V I2V', 'A3H E6H E3V C2V G5V'),
  31: layout('B9H C1H A3H I5V', 'F3V D4H D4V C6H'),
  32: { ...layout('D9H A3V I5V A1H C5H', 'F5V D3V D7H G1V C5H', 4), words: ['RUN', 'WET', 'SAND', 'GIVES', 'STARS'] },
  34: compact(34, layout('A3V E1H I4V D2V', 'D2V F5V D3H C6H')),
  35: layout('A7H I6V A2V C9H B1H', 'E7H H3V F5V D5H B3H'),
  36: layout('A5V I5V B1H E9H', 'G2V B8H B4H D4V'),
  37: layout('I6V A1V C4V C1H D9H', 'F3H C5H C4V B7H H2V', 2),
  38: compact(38, layout('I3V A7V D9H F1H F3V', 'C3H C6V F3V D1V C6H')),
  39: { ...layout('F3H C9H E1H A4V C4V', 'I6V E6H A2H E2V D4H'), words: story[38].words.slice(1) },
  40: { ...layout('C3H C9H A3V A1H I5V', 'C3H G1V C7H E2V C3V', 0), words: story[39].words.slice(0, 5) },
  41: {
    ...layout('D9H A4V A2H I6V D1H', 'C4V C7H F3V E3H C5H'),
    words: ['LAND', 'DUNES', 'ONE', 'SOCK', 'APIECE'],
    line: 'We land in the dunes, one sock apiece.',
  },
  44: compact(44, layout('B1H C9H I4V D4V A2V', 'D5H B3V B7H D4V H1V')),
  45: {
    ...layout('D9H A2V I5V C3V B1H', 'H1V C3H B5H C3V B7H', 3),
    words: ['THREE', 'SUMMERS', 'PASS', 'SHAVES', 'BEARD'],
    line: 'Three summers pass. He shaves off his beard.',
  },
  46: {
    ...layout('I2V D3H B9H A4V C1H I7V', 'F6H F4V B4H B7H C2V A2H'),
    words: ['TAIL', 'KITE', 'KNOCKS', 'TWICE', 'WINDOW', 'NOW'],
    line: 'Now the tail of a red kite knocks twice on the kitchen window.',
  },
  47: { ...layout('B9H G8H B1H I3V B5H A2V', 'B7H D5V F2V C3H B5H F2H', 4), words: story[46].words.slice(0, 6) },
}

export const variations: Level[] = story.map((base, i) => {
  const level: Level = { ...base, ...(variantBoards[i + 1] ?? shortScenes[i + 1]), tones: undefined }
  if ([13, 22, 25, 33, 40, 42].includes(i + 1)) return linkStory(level)
  if ([10, 14, 20, 26, 31, 36, 45].includes(i + 1)) level.fog = true
  if (openWater.has(i + 1)) level.openWater = true
  const starter = constellations[i + 1]
  if (starter) {
    // Every map begins with a word under at least one star.
    const index = level.words.indexOf(starter)
    // In Eleven Fifty the two words have exchanged places. Clear the
    // occupied slot before seating BEACH for the star variation.
    level.start = i + 1 === 30 ? deal(level, [index])! : level.start.slice()
    level.start[index] = level.solution[index]
    level.stars = analyze(level, level.solution).crossings
  }
  return level
})

export const levels = voyage
  ? voyageLevels()
  : book
    ? bookLevels(book)
    : daily
      ? days.map(d => d.level)
      : alternate
        ? variations
        : cut
          ? directorsCut
          : story

// The exchanged words occur in the opposite order in the second telling.
// The choice is made entirely on the board, never in a separate prompt.
const echoes: Record<string, [string, string, string]> = {
  Missing: ['LOST', 'LAST', 'I was ten. The last thing I said before we lost the kite was “Higher.”'],
  'Same Train': ['TAKE', 'SAME', 'On the same train, we take opposite ends of one bench.'],
  Shortcut: ['HOME', 'NAME', 'He gives our street a name. Even the long way feels like home.'],
  'The Wreck': ['TORN', 'TAIL', 'No tail. Two bent sticks. My name on the torn paper wing.'],
  'The Run': ['GIVES', 'STARS', 'We run until the stars come loose. The wet sand gives up the sky.'],
  'A Kitchen': ['ONE', 'SEE', 'I see a kitchen table. One of us is writing.'],
  Landing: ['EACH', 'BOTH', 'We both land in the dunes, one sock each. His is on my left foot.'],
  'A Small Habit': ['EVERY', 'EARLY', 'Early every Sunday after that, we meet as the rolls come out.'],
  Upstairs: ['TIP', 'TAP', 'The tip of a kite at our kitchen window. Two knocks. I tap back.'],
}
export const otherReadings = levels.map((level, id) => {
  if (daily) return days[id].reverse
  if (voyage || book || alternate || !echoes[level.title]) return
  const [a, b, line] = echoes[level.title]
  const i = level.words.indexOf(a),
    j = level.words.indexOf(b)
  const solution = level.solution.slice()
  solution[i] = level.solution[j]
  solution[j] = level.solution[i]
  return { ...level, solution, line }
})

export function reading(id: number, board: Placement[]) {
  const other = otherReadings[id]
  return other && other.solution.every((p, i) => samePlacement(p, board[i])) ? other : levels[id]
}
