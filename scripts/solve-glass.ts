import { cleared, stroke, type Glass, type Stroke } from '../src/gallery/glass.ts'
// Published boards always have a solution consisting solely of collisions.
// Each one removes a piece or consumes a prism, so this search terminates.
export function solve(g: Glass): Stroke[] | undefined {
  if (cleared(g)) return []
  if (g.pieces.length < 2 * g.filled.filter(on => !on).length) return
  for (const a of g.pieces)
    for (const b of g.pieces) {
      const move: Stroke = [a.at, b.at]
      const result = stroke(g, move)
      if (!result) continue
      const rest = solve(result.next)
      if (rest) return [move, ...rest]
    }
}
