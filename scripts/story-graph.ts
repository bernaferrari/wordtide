import { explore, position } from '../src/trials/graph.ts'
import { conflicts, samePlacement } from '../src/game/rules.ts'
import type { Level } from '../src/game/types.ts'

// Project the board onto the decisions a player makes about slots. Ignore
// parking positions and turns. Every edge fills one more space, so a path
// that stops short of a solution means a previous choice must be revisited.
export function storyGraph({ words, start, solution }: Level) {
  const slots = words.map(word => solution.flatMap((_, j) => (words[j].length === word.length ? [j] : [])))
  const initial = start.map((p, i) => slots[i].find(j => samePlacement(p, solution[j])) ?? -1)
  function moves(state: number[]) {
    const next: number[][] = []
    for (const [i, slot] of state.entries()) {
      if (slot !== -1) continue
      for (const to of slots[i]) {
        if (state.some((from, j) => from !== -1 && conflicts(words[i], solution[to], words[j], solution[from])))
          continue
        next.push(state.with(i, to))
      }
    }
    return next
  }
  const graph = explore({ initial, moves, solved: state => !state.includes(-1) }, position)
  const choices = graph.edges[0].length
  const loose = graph.distance[0]
  const falseStarts = choices - graph.closer[0].length
  const pattern = graph.edges
    .map((list, i) => [graph.distance[i], list.length, graph.closer[i].length].join('/'))
    .sort()
    .join('|')
  return { loose, choices, falseStarts, pattern, positions: graph.states.length, solutions: graph.goals.length }
}
