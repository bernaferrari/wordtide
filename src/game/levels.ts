import { layouts } from './layouts.ts'
import type { Level } from './types.ts'
import { verses } from './verses.ts'

export { chapters } from './verses.ts'

export const levels: Level[] = verses.map((verse, i) => ({ ...verse, ...layouts[i] }))
