import { deductions } from './deduction.ts'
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
    // Defer the editorial analysis. Layout search can compare thousands
    // of candidate boards before a single one is selected for a book.
    decisions() {
      // A forced fit takes one gesture but no choice. Count a decision
      // for a fork on the word actually picked, or for unseating a word.
      const cost = new Map<number, number>()
      function choicesLeft(id: number): number {
        if (!graph.distance[id]) return 0
        const cached = cost.get(id)
        if (cached !== undefined) return cached
        const state = graph.states[id]
        const count = Math.min(
          ...graph.closer[id].map(next => {
            const i = graph.states[next].findIndex((p, j) => p !== state[j])
            const fork = graph.edges[id].filter(n => graph.states[n][i] !== state[i]).length > 1
            return Number(state[i] >= 0 || fork) + choicesLeft(next)
          }),
        )
        cost.set(id, count)
        return count
      }
      // A false start can look fine until the last crossing. Stop counting
      // as soon as any loose piece has no legal destination. Ignore the
      // order of unrelated moves by taking the shortest such continuation.
      function depth(id: number): number {
        const queue = [id],
          seen = new Set(queue)
        for (const n of queue) {
          const open = looseWords.filter(i => graph.states[n][i] < 0)
          if (open.some(i => !graph.edges[n].some(m => graph.states[m][i] >= 0))) {
            return looseWords.length - open.length
          }
          for (const m of graph.edges[n]) {
            if (!seen.has(m) && open.some(i => graph.states[m][i] >= 0)) {
              seen.add(m)
              queue.push(m)
            }
          }
        }
        return 0
      }
      const endings = graph.goals.map(i => graph.states[i])
      const recovery = graph.states.reduce((worst, state, id) => {
        if (Number.isFinite(graph.distance[id]) || graph.edges[id].length) return worst
        const misplaced = endings.map(goal => state.filter((s, i) => s >= 0 && s !== goal[i]).length)
        return Math.max(worst, Math.min(...misplaced))
      }, 0)
      return { decisions: choicesLeft(0), depth: Math.max(0, ...wrong.map(depth)), recovery }
    },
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

// A familiar silhouette can ask a very different question. Group outlines
// by the lengths and crossing counts a player can see, ignoring the letters.
export function chapterReview(levels: Level[]) {
  const shapes = new Map<string, { index: number; signature: string }>()
  const patterns = new Map<string, number>()
  return levels.map((level, i) => {
    const g = storyGraph(level)
    const d = discoveries(level)
    const marks = deductions(level, g.finishes)
    const { decisions, depth, recovery } = g.decisions()
    const edges = links(level.words, level.solution)
    const shape = level.words
      .map((w, j) => w.length + '/' + edges.filter(e => e.includes(j)).length)
      .sort()
      .join(',')
    const earlier = shapes.get(shape)
    // A search restricted to loose pieces may immediately stop. Compare
    // the full graph too, so parking cycles differ from a simple lift.
    const signature = decisionSignature(d, g)
    const similar = patterns.get(signature)
    // Use both reachability and the simpler shape. Exact repeats and
    // reinterpretations are two different editorial signals.
    const echo = earlier && earlier.signature !== signature ? earlier.index + 1 : undefined
    shapes.set(shape, { index: i, signature })
    patterns.set(signature, i)
    return {
      title: level.title,
      depth,
      recovery,
      decisions,
      moves: g.loose,
      density: decisions / g.loose,
      rounds: marks.rounds,
      forced: marks.forced,
      pairs: marks.pairs,
      revisit: !d.keep,
      park: g.park,
      shared: g.shared,
      solutions: g.solutions,
      similar: similar === undefined ? undefined : similar + 1,
      echo,
    }
  })
}

export function decisionSignature(d: ReturnType<typeof discoveries>, g: ReturnType<typeof storyGraph>) {
  return d.keep ? d.signature : d.signature + ':' + g.pattern
}
