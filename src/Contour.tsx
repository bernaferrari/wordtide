import { memo } from 'react'
import { shapeFor } from './game/shapes'
import type { Level } from './game/types'

type Point = [number, number]

// Trace the exposed cell edges clockwise. The masks are a single island
// without holes, so one continuous stroke encloses every legal square.
function contour(mask: boolean[][]): string {
  const edges = new Map<number, number>()
  mask.forEach((row, y) => row.forEach((inside, x) => {
    if (!inside) return
    const k = y * 10 + x
    if (!mask[y - 1]?.[x]) edges.set(k, k + 1)
    if (!row[x + 1]) edges.set(k + 1, k + 11)
    if (!mask[y + 1]?.[x]) edges.set(k + 11, k + 10)
    if (!row[x - 1]) edges.set(k + 10, k)
  }))
  let k = edges.keys().next().value!
  const vertices: Point[] = []
  for (let i = 0; i < edges.size; i++) {
    const b = edges.get(k)!
    const c = edges.get(b)!
    if (b - k !== c - b) vertices.push([(b % 10) * 100, Math.floor(b / 10) * 100])
    k = b
  }
  const inset = (a: Point, b: Point) => a.map((v, i) => v + Math.sign(b[i] - v) * 35).join(' ')
  return vertices.map((v, i) => {
    const before = vertices[(i + vertices.length - 1) % vertices.length]
    const after = vertices[(i + 1) % vertices.length]
    return (i ? 'L' : 'M') + inset(v, before) + 'Q' + v.join(' ') + ' ' + inset(v, after)
  }).join('') + 'Z'
}

export const Contour = memo(function Contour({ level }: { level: Level }) {
  const mask = shapeFor(level)
  const path = contour(mask)
  return (
    <svg className="contour" viewBox="0 0 900 900" aria-hidden="true">
      <defs>
        <linearGradient id="perimeter" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#88fcff" />
          <stop offset=".36" stopColor="#b7beff" />
          <stop offset=".68" stopColor="#edabff" />
          <stop offset="1" stopColor="#ffabb4" />
        </linearGradient>
      </defs>
      <path d={path} className="field" />
      <path d={path} className="edge" vectorEffect="non-scaling-stroke" stroke="url(#perimeter)" fill="none" />
      <g className="dots">
        {mask.map((row, y) => row.map((inside, x) => inside &&
          <circle key={x} cx={x * 100 + 50} cy={y * 100 + 50} r={3.6} />))}
      </g>
    </svg>
  )
})
