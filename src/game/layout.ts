import type { Level, Placement } from './types.ts'

export type Layout = Pick<Level, 'start' | 'solution' | 'fixed'>

function parse(codes: string): Placement[] {
  return codes.split(' ').map(t => ({
    x: t.charCodeAt(0) - 65,
    y: Number(t[1]) - 1,
    vertical: t[2] === 'V',
  }))
}

export function layout(start: string, solution: string, fixed?: number): Layout {
  return { start: parse(start), solution: parse(solution), fixed: fixed == null ? [] : [fixed] }
}
