import { contour } from '../game/contour'
import type { Page, Study } from './words'

export const lights = ['#22cce6', '#ff527e', '#ff9942', '#aa78ff', '#28d5a2', '#569aff', '#ff7dbf']

// Keep the touch targets square. A continuous stroke below the letters
// shows which of the overlapping strips each word belongs to.
export function Strips({
  study: s,
  page,
  visible,
  night,
  won,
}: {
  study: Study
  page: Page
  visible: Set<number>
  night: boolean
  won: boolean
}) {
  const w = s.width,
    h = s.height
  const gold = won && s.kind === 'square'
  const xy = (n: number) => [100 * (n % w) + 50, 100 * Math.floor(n / w) + 50]
  const frame = contour(
    Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => visible.has(y * w + x))),
  )
  return (
    <svg aria-hidden="true" className="cg-lines" viewBox={`0 0 ${100 * w} ${100 * h}`}>
      <defs>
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
      {s.water.length > 0 && !night && (
        <g transform={`translate(200 0) scale(${w - 4} 1)`} stroke="#7aeaff" fill="none">
          {Array.from({ length: h * 3 }, (_, i) => (
            <path
              key={i}
              d={`M0 ${((i + 0.5) * 100) / 3} q6.25 -14 12.5 0 t12.5 0 t12.5 0 t12.5 0 t12.5 0 t12.5 0 t12.5 0 t12.5 0`}
              opacity={0.32 * Math.sin((Math.PI * (i + 0.5)) / (h * 3))}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      )}
      <path
        d={frame}
        stroke="url(#cg-rim)"
        fill={gold ? 'url(#cg-tablet)' : '#7673d51a'}
        opacity={night && !won ? 0.22 : 1}
        strokeWidth="1.7"
        fillRule="evenodd"
        vectorEffect="non-scaling-stroke"
      />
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
      {!gold &&
        page.map(({ slot }, i) => {
          if (slot < 0) return null
          const { path, echo } = s.slots[slot]
          return [path, echo].map(
            (run, k) =>
              run && (
                <polyline
                  key={i + '-' + k}
                  fill="none"
                  stroke={won ? '#ffca6e' : `url(#cg-light-${i % lights.length})`}
                  strokeWidth={s.kind === 'square' ? 85 : 81}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={run.map(n => xy(n).join(',')).join(' ')}
                  opacity={k ? 0.78 : 1}
                />
              ),
          )
        })}
    </svg>
  )
}
