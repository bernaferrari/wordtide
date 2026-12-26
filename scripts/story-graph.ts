import { explore, position } from '../src/trials/graph.ts'
import { analyze, conflicts, samePlacement, slotMoves } from '../src/game/rules.ts'
import { links } from '../src/game/deal.ts'
import type { Level, Placement } from '../src/game/types.ts'

// Project the board onto the decisions a player makes about slots. Each
// word can move once, even if it begins inside the outline. A path that
// stops short means an earlier choice must be revisited. Only allow a
// temporary move off the outline when no direct solution exists.
export function storyGraph(level: Level) {
  const { words, start, solution, fixed } = level
  const slots = words.map(word => solution.flatMap((_, j) => (words[j].length === word.length ? [j] : [])))
  const initial = start.map((p, i) => slots[i].find(j => samePlacement(p, solution[j])) ?? -1)
  function moves(state: number[], parking: boolean) {
    const next: number[][] = []
    for (const [i, slot] of state.entries()) {
      if ((slot !== initial[i] && slot !== -2) || fixed.includes(i)) continue
      // -1 is undealt, -2 is set aside. Check the physical space for this
      // abstract step against the real board in check-levels.
      if (parking && slot >= 0 && !state.includes(-2)) next.push(state.with(i, -2))
      for (const to of slots[i]) {
        if (to === slot) continue
        if (
          state.some((from, j) => i !== j && from >= 0 && conflicts(words[i], solution[to], words[j], solution[from]))
        )
          continue
        next.push(state.with(i, to))
      }
    }
    return next
  }
  const search = (parking: boolean) =>
    explore(
      { initial, moves: state => moves(state, parking), solved: state => state.every(slot => slot >= 0) },
      position,
    )
  const direct = search(false)
  const park = !direct.goals.length
  const graph = park ? search(true) : direct
  const choices = graph.edges[0].length
  const loose = graph.distance[0]
  // Compare how many tempting placements of loose words need undoing.
  // Repositioning a seated piece is tracked separately in the graph.
  const wrong = graph.edges[0].filter(
    id => !graph.closer[0].includes(id) && initial.some((slot, i) => slot === -1 && graph.states[id][i] !== -1),
  )
  // Count choices for each piece, not permutations of independent moves.
  // A wrong opening is harder to spot if every remaining loose word
  // still appears to have somewhere to go after making that placement.
  const looseWords = initial.flatMap((slot, i) => (slot === -1 ? [i] : []))
  const forks = looseWords.filter(i => graph.edges[0].filter(id => graph.states[id][i] >= 0).length > 1).length
  // Split outlines only create a shared decision when a word could
  // actually be placed on more than one of them from the opening deal.
  const groups = analyze(level, solution).groups
  const shared = looseWords.filter(i => {
    const destinations = graph.edges[0].map(id => graph.states[id][i]).filter(slot => slot >= 0)
    return new Set(destinations.map(slot => groups.findIndex(group => group.includes(slot)))).size > 1
  }).length
  const subtle = wrong.filter(id =>
    looseWords.every(i => graph.states[id][i] >= 0 || graph.edges[id].some(next => graph.states[next][i] >= 0)),
  ).length
  const falseStarts = wrong.length
  const pattern = graph.edges
    .map((list, i) => [graph.distance[i], list.length, graph.closer[i].length].join('/'))
    .sort()
    .join('|')
  return {
    loose,
    park,
    choices,
    forks,
    shared,
    subtle,
    falseStarts,
    pattern,
    positions: graph.states.length,
    solutions: graph.goals.length,
    finishes: graph.goals.map(id => graph.states[id].map(slot => solution[slot])),
  }
}

// Can you finish by only picking up loose pieces? Explore real placements,
// including any obstructions from the deal. Each edge fills one more slot.
export function discoveries(level: Level) {
  type Outcome = { keep: boolean; safe: boolean; single: boolean; signature: string }
  const memo = new Map<string, Outcome>()
  function visit(board: Placement[]): Outcome {
    const seated = board.map((p, i) =>
      level.solution.findIndex((q, j) => level.words[i].length === level.words[j].length && samePlacement(p, q)),
    )
    const key = seated.join()
    const cached = memo.get(key)
    if (cached) return cached
    if (analyze(level, board).won) return { keep: true, safe: true, single: true, signature: '+' }
    const choices = seated.flatMap((slot, i) =>
      slot >= 0 ? [] : [slotMoves(level, board, i).map(({ to }) => visit(board.with(i, to)))],
    )
    const moves = choices.flat()
    const result = {
      keep: moves.some(child => child.keep),
      safe: moves.length > 0 && moves.every(child => child.safe),
      single: choices.some(group => group.length === 1 && group[0].single),
      // Same decisions up to renaming pieces and slots. Preserve grouping
      // by held word so two forced moves differ from a fork on one word.
      signature: moves.length
        ? '[' +
          choices
            .map(group =>
              group
                .map(child => child.signature)
                .sort()
                .join(','),
            )
            .sort()
            .join('|') +
          ']'
        : '-',
    }
    memo.set(key, result)
    return result
  }

  // Does a slot need *both* crossing letters to identify its word?
  // Try the equal-length candidates against each neighbor independently.
  const { words, solution } = level
  const edges = links(words, solution)
  const doubleChecks = words.filter((word, i) => {
    if (level.fixed.includes(i)) return false
    const neighbors = edges.filter(pair => pair.includes(i)).map(([a, b]) => (a === i ? b : a))
    const others = words.flatMap((w, j) =>
      j !== i && w.length === word.length && !level.fixed.includes(j) && !neighbors.includes(j) ? [w] : [],
    )
    const fits = (w: string, j: number) => !conflicts(w, solution[i], words[j], solution[j])
    return (
      neighbors.length >= 2 &&
      neighbors.every(j => others.some(w => fits(w, j))) &&
      !others.some(w => neighbors.every(j => fits(w, j)))
    )
  })
  return { ...visit(level.start), doubleChecks, deadEnds: [...memo.values()].filter(v => v.signature === '-').length }
}
