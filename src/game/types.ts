export type Pos = { x: number; y: number }
export type Placement = Pos & { vertical: boolean }
export type Level = {
  title: string
  line: string
  passage?: string
  scripture?: string
  reflection?: string
  words: string[]
  tones?: number[]
  start: Placement[]
  solution: Placement[]
  fixed: number[]
  voyage?: boolean
  otherLine?: boolean
  openWater?: boolean
  stars?: Pos[]
  rings?: { index: number; at: number }[]
  custom?: boolean
  fog?: boolean
  linked?: [number, number]
}
