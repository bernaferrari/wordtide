import { analyze, canPlace, cells, conflicts, joiningMoves, samePlacement } from './rules.ts'
import type { Move } from './movement.ts'
import type { Level, Placement } from './types.ts'

function after(board: Placement[], { index, to }: Move) {
  const result = board.slice()
  result[index] = to
  return result
}

// Favor joining large groups, then pearls, then shorter moves without a turn.
function score(level: Level, board: Placement[], move: Move) {
  const { groups, covered } = analyze(level, after(board, move))
  const from = board[move.index]
  const { to } = move
  return 100 * (groups.reduce((sum, group) => sum + group.length ** 2, 0) + covered)
    - (to.vertical === from.vertical ? 0 : 20) - Math.abs(to.x - from.x) - Math.abs(to.y - from.y)
}

// Look for a finish in one or two joins from the actual board, including
// layouts unrelated to the designed solution. Preserve existing groups.
function finish(level: Level, board: Placement[]): Move | undefined {
  const singletons = analyze(level, board).groups.filter(group => group.length === 1).flat()
  const moves = joiningMoves(level, board).map(({ index, to }) => ({
    move: { index, to },
    score: score(level, board, { index, to }) + (singletons.includes(index) ? 50 : 0),
  }))
  moves.sort((a, b) => b.score - a.score || a.move.index - b.move.index)
  // A winning board always outranks one with more than one group or fewer pearls.
  if (!moves.length) return
  const best = moves[0].move
  if (analyze(level, after(board, best)).won) return best
  for (const { move } of moves) {
    const next = after(board, move)
    if (joiningMoves(level, next).some(last => analyze(level, after(next, last)).won)) return move
  }
}

// On open boards the intended layout can often be shifted or transposed
// to preserve the player's existing work.
function targets(level: Level) {
  if (level.frame || level.fixed.length) return [level.solution]
  const result: Placement[][] = []
  for (const transpose of [false, true]) {
    const shape = level.solution.map(p => transpose ? { x: p.y, y: p.x, vertical: !p.vertical } : p)
    const points = shape.flatMap((p, i) => cells(level.words[i], p))
    const xs = points.map(p => p.x)
    const ys = points.map(p => p.y)
    for (let dx = -Math.min(...xs); dx <= 8 - Math.max(...xs); dx++) {
      for (let dy = -Math.min(...ys); dy <= 8 - Math.max(...ys); dy++) {
        const target = shape.map(p => ({ ...p, x: p.x + dx, y: p.y + dy }))
        if (analyze(level, target).won) result.push(target)
      }
    }
  }
  return result
}

function blocks(level: Level, target: Placement[], index: number, p: Placement) {
  return target.filter((q, j) =>
    j !== index && conflicts(level.words[index], p, level.words[j], q),
  ).length
}

// Each hint either leaves a one-move finish or strictly reduces the minimum
// number of misplaced pieces / obstructions across all target layouts. This
// keeps repeated hints progressing, even when two words block each other.
export function getHint(level: Level, board: Placement[]): Move | null {
  if (analyze(level, board).won) return null
  const close = !level.frame && finish(level, board)
  if (close) return close

  const plans = targets(level).map(target => ({
    target,
    cost: board.reduce((sum, p, i) => sum + (samePlacement(p, target[i]) ? 0 : 100 + blocks(level, target, i, p)), 0),
  }))
  plans.sort((a, b) => a.cost - b.cost)
  const { target } = plans[0]
  const direct = target.map((to, index) => ({ index, to })).filter(({ index, to }) =>
    !samePlacement(to, board[index]) && canPlace(level, board, index, to),
  )
  if (direct.length) return direct.sort((a, b) => score(level, board, b) - score(level, board, a))[0]

  // No free target. Temporarily park a blocker, preferring a nearby free row.
  let best: Move | null = null
  let bestScore = -Infinity
  board.forEach((p, index) => {
    const count = blocks(level, target, index, p)
    if (!count) return
    for (const vertical of [false, true]) {
      for (let y = 0; y < 9; y++) {
        for (let x = 0; x < 9; x++) {
          const to = { x, y, vertical }
          if (!canPlace(level, board, index, to)) continue
          const freed = count - blocks(level, target, index, to)
          if (freed <= 0) continue
          const value = freed * 10000 + score(level, board, { index, to })
          if (value > bestScore) {
            bestScore = value
            best = { index, to }
          }
        }
      }
    }
  })
  return best
}
