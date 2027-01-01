import { lights } from './Strips'
import { bendIndex, type Study } from './words'
import { wordStroke } from './stroke'
export const inks = ['#126c69', '#d45337', '#3969a2', '#aa6b19', '#805781', '#36744c']
export function Mini({ study: s }: { study: Pick<Study, 'slots' | 'width' | 'height'> }) {
  const w = Math.max(6, s.width, s.height)
  return (
    <svg aria-hidden="true" viewBox={[(s.width - w - 1) / 2, (s.height - w - 1) / 2, w, w].join(' ')}>
      {s.slots.map(({ path, echo }, i) => (
        <g
          key={i}
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke={lights[(path[0] + path.length + 2 * i) % lights.length]}
          strokeWidth=".79"
          fill="none">
          {[path, echo].map(
            (p, j) =>
              p && (
                <path
                  key={j}
                  opacity={j ? 0.66 : 1}
                  d={wordStroke(
                    p.map(n => ({ x: n % s.width, y: Math.floor(n / s.width) })),
                    bendIndex(p),
                  )}
                />
              ),
          )}
        </g>
      ))}
    </svg>
  )
}
