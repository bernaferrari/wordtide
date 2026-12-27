import type { Trial } from './types.ts'

// Enumerate legal positions once. Winning positions are terminal, so the
// reverse search works even for irreversible moves and multiple endings.
export function explore<S>(
  game: {
    initial: S
    moves: (state: S) => S[]
    solved: (state: S) => boolean
  },
  key: (state: S) => string,
) {
  const states: S[] = []
  const ids = new Map<string, number>()
  const edges: number[][] = []
  const parents: number[][] = []
  const goals: number[] = []
  function visit(state: S) {
    const k = key(state)
    const known = ids.get(k)
    if (known !== undefined) return known
    const id = states.push(state) - 1
    ids.set(k, id)
    parents.push([])
    return id
  }
  visit(game.initial)
  for (const [i, state] of states.entries()) {
    if (game.solved(state)) {
      goals.push(i)
      edges.push([])
      continue
    }
    const next = [...new Set(game.moves(state).map(visit))].filter(n => n !== i)
    for (const n of next) parents[n].push(i)
    edges.push(next)
  }
  const distance = states.map(() => Infinity)
  for (const i of goals) distance[i] = 0
  const queue = goals.slice()
  for (const id of queue) {
    for (const from of parents[id])
      if (distance[from] === Infinity) {
        distance[from] = distance[id] + 1
        queue.push(from)
      }
  }
  const closer = edges.map((list, i) => list.filter(n => distance[n] < distance[i]))
  function index(state: S) {
    const i = ids.get(key(state))
    if (i === undefined) throw Error('Position missing from move graph')
    return i
  }
  return { states, edges, distance, closer, goals, index }
}

export const position = (state: readonly number[]) => state.join(',')
type Rules = Omit<Trial, 'hint'>
export function withGraph({ describe, ...rules }: Rules): Trial {
  let graph: ReturnType<typeof explore<number[]>>
  return {
    ...rules,
    describe,
    hint(state) {
      graph ??= explore(rules, position)
      const step = graph.closer[graph.index(state)][0]
      if (step === undefined) throw Error('No path to the goal in ' + rules.title)
      const next = graph.states[step]
      return { text: describe(state, next), next }
    },
  }
}
