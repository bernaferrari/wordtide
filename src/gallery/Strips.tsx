import { River } from './River'
import { contour } from '../game/contour'
import type { Page, Study } from './words'

export const lights = ['#22cce6', '#ff527e', '#ff9942', '#aa78ff', '#28d5a2', '#569aff', '#ff7dbf']

// Keep the touch targets square. A continuous stroke below the letters
// shows which of the overlapping strips each word belongs to.
export function Strips({
  study: s,
  page,
  preview,
  moving,
  guides,
  visible,
  night,
  won,
}: {
  study: Study
  page: Page
  preview?: number
  moving?: number
  guides: number[]
  visible: Set<number>
  night: boolean
  won: boolean
}) {
  const w = s.width,
    h = s.height
  const river = s.water.length > 0 && !night
  const gold = won && s.kind === 'square'
  const xy = (n: number) => [100 * (n % w) + 50, 100 * Math.floor(n / w) + 50]
  const frame = contour(
    Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => visible.has(y * w + x))),
    river ? 34 : 10,
  )
  return (
    <svg aria-hidden="true" className="cg-lines" viewBox={`0 0 ${100 * w} ${100 * h}`}>
      <defs>
        <clipPath id="cg-cut">
          <path d={frame} clipRule="evenodd" />
        </clipPath>
        <linearGradient id="cg-rim" x2="1" y2="1">
          <stop stopColor="#82fcff" />
          <stop offset=".47" stopColor="#baaaff" />
          <stop offset="1" stopColor="#ff95cb" />
        </linearGradient>
        {gold && (
          <linearGradient id="cg-tablet" x2=".75" y2="1">
            <stop stopColor="#ffbf5d" />
            <stop offset=".38" stopColor="#ffebac" />
            <stop offset=".75" stopColor="#ffc46e" />
            <stop offset="1" stopColor="#ffa062" />
          </linearGradient>
        )}
        {lights.map((color, i) => (
          <linearGradient key={i} id={'cg-light-' + i} gradientUnits="userSpaceOnUse" x2={100 * w} y2={100 * h}>
            <stop stopColor={color} />
            <stop offset="1" stopColor={color} stopOpacity=".68" />
          </linearGradient>
        ))}
      </defs>
      {river && <River study={s} />}
      <path
        d={frame}
        stroke="url(#cg-rim)"
        fill={gold ? 'url(#cg-tablet)' : won ? '#ffca6e' : river ? '#102744' : '#181b49ba'}
        opacity={night && !won ? 0.22 : 1}
        strokeWidth="1.5"
        fillRule="evenodd"
        vectorEffect="non-scaling-stroke"
      />
      {river &&
        !won &&
        s.slots.map(({ path }, i) => (
          <polyline
            key={i}
            points={path.map(n => xy(n).join(',')).join(' ')}
            fill="none"
            stroke={guides.includes(i) ? '#55eae765' : '#2579b433'}
            strokeWidth="89"
            strokeLinecap="round"
          />
        ))}
      {s.kind === 'square' &&
        Array.from({ length: w - 1 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${(i + 1) * 100}h${w * 100}M${(i + 1) * 100} 0v${h * 100}`}
            stroke={gold ? '#92462442' : '#cdc9ff33'}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      <g clipPath="url(#cg-cut)">
        {!won &&
          page.map(({ slot }, i) => {
            if (slot < 0) return null
            const { path, echo } = s.slots[slot]
            return (
              <g key={i} data-arrival={moving === i || undefined}>
                {[path, echo].map(
                  (run, k) =>
                    run && (
                      <polyline
                        key={i + '-' + k}
                        fill="none"
                        stroke={`url(#cg-light-${i % lights.length})`}
                        strokeWidth="100.5"
                        strokeLinecap={s.kind === 'square' ? 'square' : 'round'}
                        strokeLinejoin="round"
                        points={run.map(n => xy(n).join(',')).join(' ')}
                        opacity={(k ? 0.78 : 1) * (preview === i ? 0.65 : 1)}
                      />
                    ),
                )}
              </g>
            )
          })}
      </g>
    </svg>
  )
}
