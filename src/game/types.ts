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
  otherLine?: boolean
  openWater?: boolean
  stars?: Pos[]
  custom?: boolean
  fog?: boolean
  linked?: [number, number]
}
