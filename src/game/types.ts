export type Pos = { x: number; y: number }
export type Placement = Pos & { vertical: boolean }
export type Level = {
  title: string
  line: string
  passage?: string
  scripture?: string
  reflection?: string
  words: string[]
  start: Placement[]
  solution: Placement[]
  fixed: number[]
  openWater?: boolean
  stars?: Pos[]
  custom?: boolean
  fog?: boolean
  linked?: [number, number]
}
