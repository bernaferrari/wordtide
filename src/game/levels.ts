import { linkStory } from './deal.ts'
import { layouts } from './layouts.ts'
import { analyze } from './rules.ts'
import type { Level } from './types.ts'
import { verses } from './verses.ts'

export { chapters } from './verses.ts'

// The story has one rule throughout. The old rotating rules are still
// available for comparison by opening the game with ?variations.
export const story: Level[] = verses.map((verse, i) => ({ ...verse, ...layouts[i] }))
export const alternate = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('variations')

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
    level.start = level.start.slice()
    level.start[index] = level.solution[index]
    level.stars = analyze(level, level.solution).crossings
  }
  return level
})

export const levels = alternate ? variations : story
