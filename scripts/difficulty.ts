// Offline estimate for classic crosswords. All terms refer to letters,
// crossings and legal moves. No language, word frequency or story metadata.
import { canPlace, conflicts, samePlacement, swapped } from '../src/game/rules.ts'
import type { Level, Placement } from '../src/game/types.ts'
import type { Move } from '../src/game/movement.ts'
import { links } from '../src/game/deal.ts'
import { deductions } from './deduction.ts'

// Enumerate valid assignments in crossing order. Occupied start slots are
// provisional unless anchored. A second legitimate reading is never a trap.
function assignments(level: Level, slots: number[][], degree: number[]) {
  const { words, solution, fixed } = level
  const finishes: Placement[][] = []
  const answers = words.map(() => 0)
  const board: Placement[] = []
  const order = words.map((_, i) => i).sort((i, j) => slots[i].length - slots[j].length || degree[j] - degree[i])
  const assignment: number[] = []
  function visit(depth: number, used: number) {
    if (depth === order.length) {
      finishes.push(board.slice())
      for (let i = 0; i < words.length; i++) answers[assignment[i]] |= 1 << i
      return
    }
    const slot = order[depth]
    const p = solution[slot]
    next: for (const i of slots[slot]) {
      if (used & (1 << i) || (i !== slot && (fixed.includes(i) || fixed.includes(slot)))) continue
      for (let k = 0; k < depth; k++) {
        const other = order[k]
        if (conflicts(words[i], p, words[assignment[other]], solution[other])) continue next
      }
      assignment[slot] = i
      board[i] = p
      visit(depth + 1, used | (1 << i))
    }
  }
  visit(0, 0)
  return { finishes, answers }
}

// Find a free place clear of every target. Try the two parking rows first.
function park(level: Level, board: Placement[], i: number) {
  const word = level.words[i]
  const blank = ' '.repeat(word.length)
  for (let y = 10; y >= 0; y--)
    for (let x = 0; x + word.length <= 9; x++) {
      const p = { x, y, vertical: false }
      if (canPlace(level, board, i, p) && level.solution.every((q, j) => !conflicts(blank, p, level.words[j], q)))
        return p
    }
}

// Score a *deal*, including its actual starting positions. A score of -1
// rejects a bad deal or a route that could not be physically demonstrated.
// Solutions count all legal finishes. The route is a greedy witness, not
// a shortest-path proof. This makes the search cheap enough for generation.
export function difficulty(level: Level) {
  const { words, start, solution, fixed } = level
  if (level.stars || level.openWater || level.fog || level.linked || words.length > 30)
    throw new Error('Difficulty requires a classic crossword')
  const empty = {
    score: -1,
    moves: 0,
    decisions: 0,
    swaps: 0,
    parks: 0,
    blockers: 0,
    traps: 0,
    subtle: 0,
    rounds: 0,
    forced: 0,
    solutions: 0,
    route: [] as Move[],
  }
  if (
    !words.length ||
    start.length !== words.length ||
    solution.length !== words.length ||
    words.some((_, i) => !canPlace(level, start, i, start[i]) || !canPlace(level, solution, i, solution[i]))
  )
    return empty

  const slots = words.map(w => words.flatMap((v, j) => (w.length === v.length ? [j] : [])))
  const degree = words.map(() => 0)
  for (const [a, b] of links(words, solution)) {
    degree[a]++
    degree[b]++
  }
  const { finishes, answers } = assignments(level, slots, degree)
  if (!finishes.length) return empty
  const { rounds, forced } = deductions(level, finishes)
  const seated = start.map((p, i) => slots[i].some(s => samePlacement(p, solution[s])))
  let traps = 0,
    subtle = 0
  const fits = words.map((_, i) => slots[i].filter(s => canPlace(level, start, i, solution[s])))
  for (let i = 0; i < words.length; i++) {
    if (seated[i]) continue
    for (const s of fits[i]) {
      if (answers[i] & (1 << s)) continue
      traps++
      // A trap is subtle if every remaining loose word can still light
      // up at least one destination after this particular drop.
      const board = start.with(i, solution[s])
      if (words.every((_, j) => i === j || seated[j] || slots[j].some(t => canPlace(level, board, j, solution[t]))))
        subtle++
    }
  }

  // Tie breaks are geometric, so changing the order of words in a line
  // cannot make an otherwise identical puzzle easier.
  const position = (p: Placement) => (p.y * 9 + p.x) * 2 + Number(p.vertical)
  const order = words.map((_, i) => i).sort((i, j) => position(start[i]) - position(start[j]))

  // Follow the highlights. Prefer a single forced fit, breaking ties in
  // favor of hubs that constrain more neighbors. A legal exchange takes
  // one gesture even when it fixes two slots at once.
  function path(target: Placement[]) {
    let board = start
    let possible = finishes
    const route: Move[] = []
    let decisions = 0,
      swaps = 0,
      parks = 0,
      branch = 0
    const blockers = seated.filter((yes, i) => yes && !samePlacement(start[i], target[i])).length
    for (;;) {
      let best: Move | undefined
      let rank = Infinity
      let needed = false
      let options = 0
      let deciding = true
      for (const i of order) {
        const to = target[i]
        if (samePlacement(to, board[i])) continue
        needed = true
        const direct = canPlace(level, board, i, to)
        const j = direct ? -1 : (slots[i].find(k => samePlacement(board[k], to)) ?? -1)
        if (!direct && (j < 0 || !swapped(level, board, i, j))) continue
        let choices = 0
        for (const s of slots[i]) {
          const candidate = solution[s]
          if (candidate === to || samePlacement(board[i], candidate) || !canPlace(level, board, i, candidate)) continue
          if (!possible.some(goal => goal[i] === candidate)) choices++
        }
        const lift = slots[i].some(s => samePlacement(solution[s], board[i]))
        const decision = choices > 0 || lift || !direct
        const both = !direct && samePlacement(board[i], target[j])
        const score = (decision ? 100 : 0) + choices * 10 - (both ? 40 : 0) - degree[solution.indexOf(to)]
        if (score < rank) {
          rank = score
          deciding = decision
          best = direct ? { index: i, to } : { index: i, to, swap: j }
          options = choices
        }
      }
      if (!needed) break
      if (!best) {
        // No direct move or productive swap. A physical obstruction must
        // leave the outline before the blocked cycle can be unwound.
        const i = order.find(
          k => !fixed.includes(k) && target.some((q, j) => k !== j && conflicts(words[k], board[k], words[j], q)),
        )
        if (i === undefined) return
        const to = park(level, board, i)
        if (!to) return
        best = { index: i, to }
        parks++
      }
      if (deciding) decisions++
      branch += Math.log2(1 + options)
      if (best.swap !== undefined) {
        board = swapped(level, board, best.index, best.swap)!
        swaps++
      } else board = board.with(best.index, best.to)
      route.push(best)
      if (possible.length > 1)
        possible = possible.filter(goal => goal.every((p, i) => !samePlacement(board[i], target[i]) || p === target[i]))
    }

    const moves = route.length
    // A real choice counts three times as much as moving a strip.
    // Many wrong openings can express the same inference, so their
    // contribution grows sublinearly. Compress the high end for dense
    // boards with seven or eight words of equal length.
    const cost =
      moves * 2 +
      decisions * 6 +
      branch * 3 +
      blockers * 5 +
      parks * 4 +
      Math.sqrt(traps) * 2 +
      Math.sqrt(subtle) * 2 +
      rounds * 3 +
      forced
    const score = Math.min(100, Math.round(cost - Math.max(0, cost - 55) * 0.4))
    return {
      score,
      moves,
      decisions,
      swaps,
      parks,
      blockers,
      traps,
      subtle,
      rounds,
      forced,
      solutions: finishes.length,
      route,
    }
  }
  let best = empty
  for (const target of finishes) {
    const result = path(target)
    if (result && (best.score < 0 || result.score < best.score)) best = result
  }
  return best
}
