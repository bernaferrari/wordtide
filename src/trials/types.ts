import type { ComponentType } from 'react'

export type TrialProps = {
  state: number[]
  hint: number[] | null
  onMove: (next: number[]) => void
  onMessage: (text: string) => void
  blocked: boolean
}

export type Trial = {
  title: string
  line: string
  reveal?: (state: number[]) => string
  initial: number[]
  guide: (state: number[]) => string
  solved: (state: number[]) => boolean
  // Ignore purely visual variations when comparing puzzle structure.
  identity?: (state: number[]) => string
  describe: (state: number[], next: number[]) => string
  moves: (state: number[]) => number[][]
  hint: (state: number[]) => { text: string; next: number[] }
  Board: ComponentType<TrialProps>
}
