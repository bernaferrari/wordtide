import { useId } from 'react'
import { lights } from './Strips'
import { type Hue, type Glass } from './glass'
import type { Study } from './words'
export const inks = ['#126c69', '#d45337', '#3969a2', '#aa6b19', '#805781', '#36744c']
export function Mini({ study: s }: { study: Study }) {
  const w = Math.max(6, s.width, s.height)
  return (
    <svg aria-hidden="true" viewBox={[(s.width - w - 1) / 2, (s.height - w - 1) / 2, w, w].join(' ')}>
      {s.slots.map(({ path, echo }, i) => (
        <g
          key={i}
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke={lights[i % lights.length]}
          strokeWidth=".79"
          fill="none">
          {[path, echo].map(
            (p, j) =>
              p && (
                <polyline
                  key={j}
                  opacity={j ? 0.66 : 1}
                  points={p.map(n => (n % s.width) + ',' + Math.floor(n / s.width)).join(' ')}
                />
              ),
          )}
        </g>
      ))}
    </svg>
  )
}
const glassColors: Record<Hue, string> = {
  r: '#ff5471',
  y: '#ffcc54',
  b: '#458aff',
  g: '#13dfac',
  o: '#ff893e',
  v: '#c780ff',
  p: '#95fafa',
  w: '#fffaf3',
  k: '#171336',
}
export function Token({ h }: { h: Hue }) {
  const color = glassColors[h]
  const id = useId()
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" style={{ color }} fill={`url(#${id})`}>
      <defs>
        <linearGradient id={id} x1=".15" x2=".7" y2="1">
          <stop stopColor={`color-mix(in srgb, ${color}, white 32%)`} />
          <stop offset=".42" stopColor={color} />
          <stop offset="1" stopColor={`color-mix(in srgb, ${color}, #481485 24%)`} />
        </linearGradient>
      </defs>
      {h === 'r' ? (
        <>
          <circle r="43" />
          <path d="M-30 0H30" stroke="#fff5de" strokeWidth="6" />
        </>
      ) : h === 'y' ? (
        <>
          <circle r="43" />
          {[0, 45, 90, 135].map(a => (
            <path key={a} transform={'rotate(' + a + ')'} d="M0 -32V32" stroke="#66441a" strokeWidth="4" />
          ))}
        </>
      ) : h === 'b' ? (
        <>
          <rect x="-39" y="-39" width="78" height="78" rx="11" />
          <path d="M-26 4L4 -26M-26 26L26 -26M-4 26L26 -4" stroke="#f7f1db" strokeWidth="5" />
        </>
      ) : h === 'g' ? (
        <>
          <path d="M0 -49L48 0 0 49 -48 0Z" />
          <path d="M0 -26V26M-15 -10V10M15 -10V10" stroke="#fff6df" strokeWidth="5" />
        </>
      ) : h === 'v' ? (
        <>
          <path d="M0 -49Q6 -7 49 0Q6 7 0 49Q-7 7 -49 0Q-7 -7 0 -49" />
          <circle r="8" fill="#fff6df" />
        </>
      ) : h === 'o' ? (
        <>
          <path d="M-42 38V0A42 42 0 0 1 42 0V38Z" />
          <path fill="none" stroke="#fff6df" strokeWidth="5" d="M-23 20V0A23 23 0 0 1 23 0V20" />
        </>
      ) : h === 'k' ? (
        <path
          stroke="#c3c9fa"
          strokeWidth="3"
          d="M-43 -20L-20 -43L0 -23L20 -43L43 -20L23 0L43 20L20 43L0 23L-20 43L-43 20L-23 0Z"
        />
      ) : h === 'w' ? (
        <>
          <circle r="41" stroke="#40464c" strokeWidth="3" />
          <circle r="23" fill="none" stroke="#40464c" strokeWidth="4" />
        </>
      ) : (
        <g stroke="#fff" strokeWidth="3" strokeLinejoin="round">
          <path d="M0 -44L46 36H-46Z" />
          <path d="M0 -44V9L46 36H-46L0 9Z" fill="#a389ff" />
        </g>
      )}
    </svg>
  )
}
export function Flower({ g }: { g: Glass }) {
  const count = g.petals.length
  return (
    <svg aria-hidden="true" viewBox="-52 -52 104 104">
      {Array.from({ length: count * Math.ceil(6 / count) }, (_, j) => {
        const i = j % count
        return (
          <path
            key={j}
            transform={`rotate(${(j * 360) / (count * Math.ceil(6 / count))})`}
            d="M0 -2Q-34 -30 0 -49Q34 -30 0 -2"
            fill={glassColors[g.petals[i]]}
            opacity={g.filled[i] ? 1 : 0.72}
            style={{ mixBlendMode: 'screen' }}
          />
        )
      })}
      <circle r="7" fill="#fff5c5" />
    </svg>
  )
}
