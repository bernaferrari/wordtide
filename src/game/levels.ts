import { week } from './daily.ts'
import { deal, linkStory } from './deal.ts'
import { layouts } from './layouts.ts'
import { analyze } from './rules.ts'
import type { Level } from './types.ts'
import { chapters as storyChapters, verses } from './verses.ts'

// The story has one rule throughout. The old rotating rules are still
// available for comparison by opening the game with ?variations.
export const story: Level[] = verses.map((verse, i) => ({ ...verse, ...layouts[i] }))
const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
export const alternate = params.has('variations')
export const daily = params.has('daily') && !alternate && !params.has('cut')
export const cut = !alternate && params.has('cut')

// A shorter reading with its own saves. Preserve the opening and closing
// shapes, but let the story make sense without the intervening lines.
function scene(number: number, line?: string): Level {
  const level = story[number - 1]
  return { ...level, line: line ?? level.line }
}
const hug = scene(29, 'I say I’m sorry. He pulls me close. Now we’re both stuck together with glue.')
export const directorsCut: Level[] = [
  scene(1),
  scene(5, 'My handwriting, dated three summers from now. “Fly the red kite at twelve tonight.”'),
  scene(7),
  scene(12),
  scene(16),
  scene(25, 'In the attic we mend the torn kite with our map of the moon.'),
  // Two separate pairs. One word joins the brothers.
  { ...hug, start: hug.solution.map((p, i) => (i === 2 ? hug.start[i] : p)) },
  scene(30),
  scene(33),
  scene(42, 'At dawn the kite is gone. My brother is here.'),
  scene(43),
  scene(48),
]
const cutChapters = [0, 2, 5]
export const chapterArt = (chapter: number) => (cut ? cutChapters[chapter] : chapter)
export const chapters = daily ? ['The Blue Trail'] : cut ? cutChapters.map(i => storyChapters[i]) : storyChapters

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

export const variations: Level[] = story.map((base, i) => {
  const level: Level = { ...base }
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

export const levels = daily ? week.map(d => d.level) : alternate ? variations : cut ? directorsCut : story
