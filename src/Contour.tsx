import { memo } from 'react'
import type { Gesture } from './game/drag'
import { cells } from './game/rules'
import { keyOf } from './game/movement'
import { shapeFor } from './game/shapes'
import type { Level } from './game/types'
import { contour } from './game/contour'

export const Contour = memo(function Contour({ level, held }: { level: Level; held: Gesture | null }) {
  if (level.openWater || level.stars) {
    return (
      <svg className={'contour sea-grid' + (level.stars ? ' star-grid' : '')} viewBox="0 0 900 900" aria-hidden="true">
        <path
          d="M7 96V50Q7 7 50 7H96 M804 7H850Q893 7 893 50V96 M893 804V850Q893 893 850 893H804 M96 893H50Q7 893 7 850V804"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
        {Array.from({ length: 81 }, (_, i) => (
          <circle
            key={i}
            cx={50 + (i % 9) * 100}
            cy={50 + Math.floor(i / 9) * 100}
            r={i === 40 ? 6 : 3.4}
            fill="currentColor"
          />
        ))}
      </svg>
    )
  }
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
