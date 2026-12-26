import { explore, position } from '../src/trials/graph.ts'
import { conflicts, samePlacement } from '../src/game/rules.ts'
import type { Level } from '../src/game/types.ts'

// Project the board onto the decisions a player makes about slots. Each
// word can move once, even if it begins inside the outline. A path that
// stops short means an earlier choice must be revisited. Ignore parking.
export function storyGraph({ words, start, solution, fixed }: Level) {
  const slots = words.map(word => solution.flatMap((_, j) => (words[j].length === word.length ? [j] : [])))
  const initial = start.map((p, i) => slots[i].find(j => samePlacement(p, solution[j])) ?? -1)
  function moves(state: number[]) {
    const next: number[][] = []
    for (const [i, slot] of state.entries()) {
      if (slot !== initial[i] || fixed.includes(i)) continue
      for (const to of slots[i]) {
        if (to === slot) continue
        if (
          state.some((from, j) => i !== j && from !== -1 && conflicts(words[i], solution[to], words[j], solution[from]))
        )
          continue
        next.push(state.with(i, to))
      }
    }
    return next
  }
  const graph = explore({ initial, moves, solved: state => !state.includes(-1) }, position)
  const choices = graph.edges[0].length
  const loose = graph.distance[0]
  // Compare how many tempting placements of loose words need undoing.
  // Repositioning a seated piece is tracked separately in the graph.
  const falseStarts = graph.edges[0].filter(
    id => !graph.closer[0].includes(id) && initial.some((slot, i) => slot === -1 && graph.states[id][i] !== -1),
  ).length
  const pattern = graph.edges
    .map((list, i) => [graph.distance[i], list.length, graph.closer[i].length].join('/'))
    .sort()
    .join('|')
  return { loose, choices, falseStarts, pattern, positions: graph.states.length, solutions: graph.goals.length }
}
