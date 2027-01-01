type Point = { x: number; y: number }

// A quarter circle tangent to both arms. All distances are fractions of a
// cell, so the same curve works on the board, on a moving strip and in Mini.
const radius = 0.64
const control = radius * (1 - (4 / 3) * Math.tan(Math.PI / 8))

export function turnMarker(points: Point[], turn: number) {
  const pivot = points[turn]
  const a = points[turn - 1]
  const b = points[turn + 1]
  const inset = radius * (1 - Math.SQRT1_2)
  return {
    x: pivot.x + (a.x + b.x - 2 * pivot.x) * inset,
    y: pivot.y + (a.y + b.y - 2 * pivot.y) * inset,
  }
}

export function wordStroke(points: Point[], turn: number) {
  const pos = (p: Point) => p.x + ',' + p.y
  if (turn < 1) return 'M' + points.map(pos).join('L')
  const pivot = points[turn]
  const along = (side: number, distance: number) => {
    const next = points[turn + side]
    return pos({ x: pivot.x + (next.x - pivot.x) * distance, y: pivot.y + (next.y - pivot.y) * distance })
  }
  const before = points.slice(0, turn).map(pos).join('L')
  const after = points
    .slice(turn + 1)
    .map(pos)
    .join('L')
  const arc = `C${along(-1, control)} ${along(1, control)} ${along(1, radius)}`
  return `M${before}L${along(-1, radius)}${arc}L${after}`
}
