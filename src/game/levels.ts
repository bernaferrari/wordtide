import { linkStory } from './deal.ts'
import { layouts } from './layouts.ts'
import { analyze } from './rules.ts'
import type { Level } from './types.ts'
import { verses } from './verses.ts'

export { chapters } from './verses.ts'

// Teach the base game first. Then give the player either complete freedom
// or just the crossings, leaving them to discover the rest of the shape.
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

export const levels: Level[] = verses.map((verse, i) => {
  const level: Level = { ...verse, ...layouts[i] }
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
