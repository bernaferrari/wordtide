export type Pos = { x: number; y: number }
export type Placement = Pos & { vertical: boolean }
export type Level = {
  title: string
  line: string
  words: string[]
  start: Placement[]
  solution: Placement[]
  rocks: Pos[]
  pearls: Pos[]
  fixed: number[]
  frame?: boolean
}
