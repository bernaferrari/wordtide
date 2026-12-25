import { memo } from 'react'
import { cells, slotsFor } from './game/rules'
import { keyOf } from './game/movement'
import { shapeFor } from './game/shapes'
import type { Level } from './game/types'
import { contour } from './game/contour'

export const Contour = memo(function Contour({ level, held }: { level: Level; held?: number }) {
  const mask = shapeFor(level)
  const path = contour(mask)
  // Light every space with this length, even when several arrangements fit.
  const marks = new Set(held === undefined ? [] : slotsFor(level, held).flatMap(p => cells(level.words[held], p).map(keyOf)))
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
      <path d={path} className="field" fillRule="evenodd" />
      <path d={path} className="edge" vectorEffect="non-scaling-stroke" stroke="url(#perimeter)" fill="none" />
      <g className="dots">
        {mask.map((row, y) => row.map((inside, x) => inside &&
          <circle key={x} cx={x * 100 + 50} cy={y * 100 + 50} r={4} className={marks.has(y * 9 + x) ? 'length-match' : undefined} />))}
      </g>
    </svg>
  )
})
