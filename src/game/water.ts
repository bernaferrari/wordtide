import type { Move } from './movement.ts'
import { canPlace, cells, conflicts, samePlacement } from './rules.ts'
import type { Level, Placement, Pos } from './types.ts'

type Join = { to: Placement; crossings: Pos[] }
const location = (p: Placement) => p.x + p.y * 9 + (p.vertical ? 81 : 0)
const onStar = (stars: Pos[], p: Pos) => stars.some(s => s.x === p.x && s.y === p.y)

// Only letters shared by two different words can form a crossing. Reuse
// the pairs between grabs and while the hint search builds partial boards.
type Pair = { other: number; at: number; pivot: number }
const shared = new WeakMap<Level, Pair[][]>()

function pairs(level: Level, index: number) {
  let table = shared.get(level)
  if (!table) {
    table = level.words.map((word, i) => {
      const result: Pair[] = []
      level.words.forEach((anchor, other) => {
        if (other === i) return
        for (let at = 0; at < anchor.length; at++) {
          for (let pivot = 0; pivot < word.length; pivot++) {
            if (word[pivot] === anchor[at]) result.push({ other, at, pivot })
          }
        }
      })
      return result
    })
    shared.set(level, table)
  }
  return table[index]
}

// A word bridging two islands is one destination with two lit crossings.
export function waterMoves(level: Level, board: Placement[], index: number): Join[] {
  const moves = new Map<number, Join>()
  for (const { other, at, pivot } of pairs(level, index)) {
    const anchor = board[other]
    if (!anchor) continue
    const vertical = !anchor.vertical
    const x = anchor.x + (vertical ? at : 0)
    const y = anchor.y + (vertical ? 0 : at)
    const to = { x: x - (vertical ? 0 : pivot), y: y - (vertical ? pivot : 0), vertical }
    if (board[index] && samePlacement(board[index], to)) continue
    if (!canPlace(level, board, index, to)) continue
    const key = location(to)
    const existing = moves.get(key)
    if (existing) existing.crossings.push({ x, y })
    else moves.set(key, { to, crossings: [{ x, y }] })
  }
  const joins = [...moves.values()]
  const { stars } = level
  if (!stars) return joins
  // Keep incidental crossings on a bridge, with the stars first so the
  // guide can point to the letter that lights one.
  for (const { crossings } of joins) {
    crossings.sort((a, b) => Number(onStar(stars, b)) - Number(onStar(stars, a)))
  }
  return joins.filter(join => onStar(stars, join.crossings[0]))
}

const solutions = new WeakMap<Level, Placement[][]>()

// Every connected crossword can grow from any one word. Start with the
// anchor, or try all positions of a long word. Sparse slots are words that
// haven't joined yet. Deduplicate partial boards reached in different orders.
function layouts(level: Level) {
  // Repeated letters in an authored puzzle can produce millions of
  // layouts. Its validated arrangement is already a safe hint target.
  if (level.custom || level.voyage) return [level.solution]
  const cached = solutions.get(level)
  if (cached) return cached
  const result: Placement[][] = []
  const seen = new Set<string>()
  const { stars } = level
  function grow(board: Placement[], remaining: number, unlit: number) {
    const key = board.map(location).join(',')
    if (seen.has(key)) return
    seen.add(key)
    if (!remaining) {
      if (!unlit) result.push(board)
      return
    }
    for (let i = 0; i < board.length; i++) {
      if (board[i]) continue
      for (const { to, crossings } of waterMoves(level, board, i)) {
        const next = board.slice()
        next[i] = to
        // A letter cell can hold only one horizontal and one vertical word,
        // so no subsequent move can light an already counted star.
        const lit = stars ? crossings.filter(p => onStar(stars, p)).length : 0
        grow(next, remaining - 1, unlit - lit)
      }
    }
  }
  const lengths = level.words.map(word => word.length)
  const root = level.fixed[0] ?? lengths.indexOf(Math.max(...lengths))
  for (const vertical of [false, true]) {
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const p = { x, y, vertical }
        if (!canPlace(level, [], root, p)) continue
        if (stars && !cells(level.words[root], p).some(c => onStar(stars, c))) continue
        const board = Array<Placement>(level.words.length)
        board[root] = p
        grow(board, board.length - 1, stars?.length ?? 0)
      }
    }
  }
  solutions.set(level, result)
  return result
}

// Choose a completion preserving as much of the player's layout as possible.
// A direct move reduces the number of misplaced words. If every destination
// is blocked, a parking move reduces obstructions instead, preventing cycles.
export function waterHint(level: Level, board: Placement[], collected?: Placement[][]): Move | null {
  const joins = board.map((_, i) => waterMoves(level, board, i))
  const blockers = (target: Placement[], index: number, p: Placement) =>
    target.filter((q, j) => j !== index && conflicts(level.words[index], p, level.words[j], q)).length
  let cost = Infinity
  let best: Move | null = null
  let bestScore = -Infinity
  let blocked: Placement[] | undefined
  // A replay can lead to an undiscovered constellation. Old finishes
  // stay legal, and ordinary hints resume once the collection is full.
  const choices = layouts(level)
  const unseen = collected?.length
    ? choices.filter(target => !collected.some(known => target.every((p, i) => samePlacement(p, known[i]))))
    : choices
  for (const target of unseen.length ? unseen : choices) {
    let loss = 0
    for (const [i, p] of board.entries()) {
      if (!samePlacement(target[i], p)) loss += 100 + blockers(target, i, p)
      if (loss > cost) break
    }
    if (!loss) return null
    if (loss > cost) continue
    if (loss < cost) {
      cost = loss
      best = null
      bestScore = -Infinity
      blocked = target
    }
    for (const [index, to] of target.entries()) {
      const from = board[index]
      if (samePlacement(from, to) || !canPlace(level, board, index, to)) continue
      const join = joins[index].find(j => samePlacement(j.to, to))
      const distance = Math.abs(to.x - from.x) + Math.abs(to.y - from.y)
      const score = (join?.crossings.length ?? 0) * 100 - distance - (to.vertical === from.vertical ? 0 : 18)
      if (score > bestScore) {
        bestScore = score
        best = { index, to }
      }
    }
  }
  if (best || !blocked) return best
  for (const [index, from] of board.entries()) {
    const count = blockers(blocked, index, from)
    if (!count) continue
    for (const vertical of [from.vertical, !from.vertical]) {
      for (let y = 0; y < 9; y++) {
        for (let x = 0; x < 9; x++) {
          const to = { x, y, vertical }
          if (canPlace(level, board, index, to) && blockers(blocked, index, to) < count) return { index, to }
        }
      }
    }
  }
  return null
}
