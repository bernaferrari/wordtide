import { River, BridgeLights } from './River'
import { contour } from '../game/contour'
import type { Page, Study } from './words'

export const lights = ['#12b8d4', '#f04d78', '#f68b45', '#a679f8', '#14bd96', '#568ef5', '#f66fab']

// Keep the touch targets square. A continuous stroke below the letters
// shows which of the overlapping strips each word belongs to.
export function Strips({
  study: s,
  page,
  placed,
  preview,
  moving,
  guides,
  visible,
  night,
  won,
}: {
  study: Study
  page: Page
  placed: Page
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
  // Keep the destination lit through the last spring frame, even on a fast release.
  const tracked = guides.length ? preview : moving
  const target = tracked === undefined ? undefined : page[tracked].slot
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
          <stop stopColor="#9dedff" />
          <stop offset=".47" stopColor="#b7bafb" stopOpacity=".65" />
          <stop offset="1" stopColor="#eda2d7" stopOpacity=".8" />
        </linearGradient>
        <linearGradient id="cg-depth" x2=".24" y2="1">
          <stop stopColor="#29305d" />
          <stop offset="1" stopColor="#141a3d" />
        </linearGradient>
        {won && (
          <linearGradient id="cg-tablet" gradientUnits="userSpaceOnUse" x2={w * 80} y2={h * 100}>
            <stop stopColor="#ffcc78" />
            <stop offset=".38" stopColor="#ffefb3" />
            <stop offset=".75" stopColor="#ffc46e" />
            <stop offset="1" stopColor="#ffac68" />
          </linearGradient>
        )}
        {lights.map((color, i) => (
          <linearGradient key={i} id={'cg-light-' + i} gradientUnits="userSpaceOnUse" x2={100 * w} y2={100 * h}>
            <stop stopColor={color} />
            <stop offset="1" stopColor={`color-mix(in srgb, ${color}, #301584 26%)`} />
          </linearGradient>
        ))}
      </defs>
      {river && <River study={s} visible={visible} won={won} />}
      {(!river || won) && (
        <path
          d={frame}
          stroke={won ? '#ffde92' : 'url(#cg-rim)'}
          fill={won ? 'url(#cg-tablet)' : 'url(#cg-depth)'}
          opacity={night && !won ? 0.22 : 1}
          strokeWidth="1.5"
          fillRule="evenodd"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {river &&
        !won &&
        s.slots.map(({ path, echo }, i) => (
          <g
            key={i}
            fill="none"
            data-guide={i === target ? 'target' : guides.includes(i) ? 'available' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="cg-track">
            {[path, echo].map((run, k) => run && <polyline key={k} points={run.map(n => xy(n).join(',')).join(' ')} />)}
          </g>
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
      {river && <BridgeLights study={s} filled={new Set(placed.filter((_, i) => i !== moving).map(p => p.slot))} />}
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
                        opacity={(k ? 0.78 : 1) * (preview === i && moving !== i ? 0.78 : 1)}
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
