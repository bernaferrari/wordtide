import { memo } from 'react'
import type { Gesture } from './game/drag'
import { cells } from './game/rules'
import { keyOf } from './game/movement'
import { shapeFor } from './game/shapes'
import type { Level } from './game/types'
import { contour } from './game/contour'

export const Contour = memo(function Contour({ level, held }: { level: Level; held: Gesture | null }) {
  const mask = shapeFor(level)
  const path = contour(mask)
  // Light exactly the spaces the release logic will accept.
  const marks = new Set(held?.targets.flatMap(({ to }) => cells(level.words[held.index], to).map(keyOf)))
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
      {held && (
        <g className={'slots color-' + held.index}>
          {held.targets.map(({ to }) => {
            const length = level.words[held.index].length
            return (
              <rect
                key={keyOf(to) + '-' + to.vertical}
                x={to.x * 100 + 9.5}
                y={to.y * 100 + 9.5}
                width={(to.vertical ? 1 : length) * 100 - 19}
                height={(to.vertical ? length : 1) * 100 - 19}
                rx={40.5}
              />
            )
          })}
        </g>
      )}
      <g className="dots">
        {mask.map((row, y) =>
          row.map(
            (inside, x) =>
              inside && (
                <circle
                  key={x}
                  cx={x * 100 + 50}
                  cy={y * 100 + 50}
                  r={4}
                  className={marks.has(y * 9 + x) ? 'length-match' : undefined}
                />
              ),
          ),
        )}
      </g>
    </svg>
  )
})
