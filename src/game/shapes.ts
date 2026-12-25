import { levels } from './levels.ts'
import type { Level } from './types.ts'

// Each pair gives the first and last playable column (0–8) in one row.
// Rows overlap to keep one uninterrupted outline. Some designs are drawn
// by column instead, so the top and bottom can have inlets too.
const profiles = [
  // Daybreak
  'frame',
  'frame',
  '36 17 18 08 08 07 06 06 24',
  '35 26 26 17 08 08 17 26 35',
  '36 18 08 06 07 18 18 17 35',
  '35 15 07 07 28 18 08 17 25',
  '47 28 08 07 17 17 18 07 04',
  '26 17 08 08 17 08 08 17 26',

  // The Harbor
  '03 07 07 17 18 27 27 28 48',
  '47 28 28 26 07 07 07 15 13',
  '14 07 08 18 18 28 17 07 03',
  '36 18 08 08 17 07 07 18 36',
  '46 27 07 08 18 17 18 07 24',
  '05 07 18 08 08 08 18 18 14',
  '24 06 06 18 18 07 07 18 48',
  '35 17 18 08 08 28 18 07 04',

  // Coral Garden
  '13 17 07 08 18 18 07 28 58',
  '57 37 18 08 07 17 18 17 14',
  '25 06 06 18 18 07 08 18 14',
  '46 17 07 08 17 08 08 37 57',
  '04 06 17 17 08 07 07 28 48',
  '35 16 06 08 17 17 28 28 47',
  '14 17 08 08 27 17 07 18 58',
  '28 28 18 06 06 08 08 08 35T',

  // Pearl Banks
  '36 28 08 08 17 07 07 18 36',
  '13 15 07 08 06 07 28 48 58',
  '16 17 07 08 17 17 08 08 17',
  '57 37 08 28 18 07 07 15 13',
  '35 05 07 28 18 08 18 18 14',
  '47 28 28 08 08 07 06 06 14',
  '17 08 08 17 17 06 06 18 35',
  '16 18 08 07 18 28 17 08 05',

  // Open Water
  '25 07 07 18 18 07 17 38 46',
  '46 07 07 18 18 06 08 18 26',
  '35 18 18 07 07 18 16 06 05',
  '13 08 08 06 17 17 08 38 57',
  '17 18 08 17 17 28 08 07 27',
  '07 07 07 07 07 08 28 28 48T',
  '48 18 18 08 08 17 16 07 05',
  '28 18 18 27 07 06 17 08 05',

  // Night Crossing
  '28 38 18 08 07 17 07 08 27',
  '27 07 06 08 08 17 07 07 37',
  '16 17 26 07 08 08 08 18 58',
  '17 08 08 17 06 17 18 08 35',
  '37 07 07 18 18 28 18 08 48',
  '28 18 08 08 07 18 18 18 38T',
  '18 08 07 17 07 17 08 18 48',
  '38 06 18 28 18 08 08 07 05',
]

function mask(profile: string): boolean[][] {
  const byColumn = profile.endsWith('T')
  const ranges = profile.split(' ')
  return Array.from({ length: 9 }, (_, y) => Array.from({ length: 9 }, (_, x) => {
    const [lo, hi] = ranges[byColumn ? x : y]
    const n = byColumn ? y : x
    return n >= Number(lo) && n <= Number(hi)
  }))
}

// The first two puzzles let the player stage pieces outside a fitted
// target. Derive its exact silhouette from the intended crossword.
function fitted(level: Level) {
  const cells = Array.from({ length: 9 }, () => Array<boolean>(9).fill(false))
  level.solution.forEach(({ x, y, vertical }, i) => {
    for (let j = 0; j < level.words[i].length; j++) {
      cells[vertical ? y + j : y][vertical ? x : x + j] = true
    }
  })
  return cells
}

const shapes = new Map(levels.map((level, i) => [level, level.frame ? fitted(level) : mask(profiles[i])]))
const rectangle = mask('08 08 08 08 08 08 08 08 08')

export function shapeFor(level: Level): boolean[][] {
  return shapes.get(level) ?? rectangle
}
