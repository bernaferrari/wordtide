import { colors, type Hue, type Glass } from './glass'
import type { Study } from './words'
export const inks = ['#126c69', '#d45337', '#3969a2', '#aa6b19', '#805781', '#36744c']
export function Print() {
  return (
    <svg aria-hidden="true" className="cg-print" viewBox="0 0 420 230" fill="none">
      <defs>
        <clipPath id="port">
          <path d="M0 206Q10 163 54 165Q94 42 205 35Q338 6 393 157L420 211Q231 242 0 206Z" />
        </clipPath>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
          <path d="M0 0V6" stroke="#124746" strokeWidth="2" />
        </pattern>
      </defs>
      <g clipPath="url(#port)">
        <path fill="#e9e3c9" d="M0 0H420V225H0Z" />
        <circle cx="260" cy="99" r="67" fill="#e9643d" />
        <path fill="#efae3f" d="M0 145Q50 43 158 123T420 74V205H0" />
        <path fill="#509691" d="M0 149Q82 114 181 149T420 128V240H0Z" />
        <path fill="url(#hatch)" d="M0 138Q68 52 202 155L0 188M304 146Q384 49 430 63V171Z" />
        <path fill="#225962" d="M0 193Q92 132 216 172T420 160V240H0Z" />
        <path fill="#123f44" d="M0 202Q65 177 167 198T420 178V240H0Z" />
        <path fill="#faf5e5" d="M178 60V163L109 157Q150 133 178 60M185 92L222 163L185 161Z" />
        <path fill="#e55436" d="M180 57L145 66L180 72Z" />
        <path fill="#172f38" d="M102 161L237 167L208 181H128Z" />
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            stroke="#f7ecd0"
            strokeWidth="1.6"
            d={`M${(i * 71) % 384} ${181 + (i % 7) * 6}q12 -3 ${11 + (i % 6) * 5} 0`}
          />
        ))}
      </g>
      <path
        stroke="#153e42"
        strokeLinecap="round"
        strokeWidth="2.6"
        d="M84 61q12 -4 19 6q5 -11 19 -12M124 31q8 -2 12 4q3 -7 12 -9M323 39q8 -4 14 2q2 -7 11 -9"
      />
    </svg>
  )
}
export function Mini({ study: s }: { study: Study }) {
  const w = Math.max(6, s.width, s.height)
  return (
    <svg aria-hidden="true" viewBox={[(s.width - w - 1) / 2, (s.height - w - 1) / 2, w, w].join(' ')}>
      {s.slots.map(({ path, echo }, i) => (
        <g key={i} strokeLinecap="round" strokeLinejoin="round" stroke={inks[i % 6]} strokeWidth=".79" fill="none">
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
export function Token({ h }: { h: Hue }) {
  const color = colors[h][1]
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" fill={color}>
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
        <path d="M-43 -20L-20 -43L0 -23L20 -43L43 -20L23 0L43 20L20 43L0 23L-20 43L-43 20L-23 0Z" />
      ) : h === 'w' ? (
        <>
          <circle r="41" stroke="#40464c" strokeWidth="3" />
          <circle r="23" fill="none" stroke="#40464c" strokeWidth="4" />
        </>
      ) : (
        <g stroke="#263d42" strokeWidth="3" strokeLinejoin="round">
          <path d="M0 -44L46 36H-46Z" />
          <path d="M0 -44V9L46 36H-46L0 9Z" fill="#fffcf0" />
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
            fill={colors[g.petals[i]][1]}
            opacity={g.filled[i] ? 1 : 0.26}
            style={{ mixBlendMode: 'multiply' }}
          />
        )
      })}
      <circle r="7" fill="#243e41" />
    </svg>
  )
}
