import { contour } from '../game/contour'
import { PaperBoat } from './Scenes'
import type { Study } from './words'

// A span can be two, three or four letters wide. Its deck runs just under
// the two banks, so no seams open up around their rounded corners.
function Deck({ length }: { length: number }) {
  return (
    <g>
      <path d={`M-30 17H${length + 30}V99H-30Z`} fill="#051c3e" opacity=".68" />
      <path d={`M-30 10H${length + 30}V90H-30Z`} fill="url(#cg-deck)" />
      {Array.from({ length: length / 100 - 1 }, (_, k) => (
        <path key={k} d={`M${(k + 1) * 100} 14v72`} stroke="#9cdedf" strokeWidth="1.5" opacity=".3" />
      ))}
      <path
        d={`M-30 10H${length + 30}M-30 90H${length + 30}`}
        fill="none"
        stroke="#8bd7e8"
        strokeWidth="2"
        opacity=".6"
      />
    </g>
  )
}

function Lamps({ length, lit }: { length: number; lit: boolean }) {
  const rise = Math.min(25, length * 0.1)
  return (
    <g className="cg-lamps" data-lit={lit || undefined}>
      <g strokeLinecap="round" fill="none" stroke="#ffc67f">
        <path d={`M0 ${10 - rise}q${length / 2} ${2 * rise} ${length} 0`} strokeWidth="2.2" />
        {Array.from({ length: length / 50 - 1 }, (_, k) => {
          const x = (k + 1) * 50,
            y = 10 - rise * (1 - (2 * x) / length) ** 2
          return (
            <g key={k}>
              <path d={`M${x} ${y}V13`} strokeWidth="1.5" opacity=".7" />
              <circle cx={x} cy={y} r="3" fill="#fff1b7" />
            </g>
          )
        })}
      </g>
      {[0, length].map(x => (
        <g key={x} transform={`translate(${x} ${10 - rise})`}>
          <path d={`M0 0V${rise + 12}`} stroke={lit ? '#875337' : '#162640'} strokeWidth="5" />
          <circle className="cg-lamp-glow" r="30" fill="url(#cg-lamp)" />
          <path d="M-8 -6L0 -12L8 -6Z M-6 6H6L4 9H-4Z" fill="#ffe49a" />
          <rect x="-5.5" y="-5" width="11" height="11" fill="#fff9c9" rx="2" />
        </g>
      ))}
    </g>
  )
}

// Use only complete bank-to-bank paths. A nested strip in The footpath
// can cover water too, but should not light an entire bridge on its own.
export function bridgeSlots(s: Study) {
  return s.slots.flatMap(({ path }, j) =>
    path.length === s.width && path[1] === path[0] + 1 && s.water.includes(path[2]) ? [j] : [],
  )
}

export function BridgeLights({ study: s, filled }: { study: Study; filled: Set<number> }) {
  return bridgeSlots(s).map(j => (
    <g key={j} transform={`translate(200 ${(s.slots[j].path[0] / s.width) * 100})`}>
      <Lamps length={(s.width - 4) * 100} lit={filled.has(j)} />
    </g>
  ))
}

export function River({ study: s, visible, won }: { study: Study; visible: Set<number>; won: boolean }) {
  const w = s.width * 100,
    h = s.height * 100,
    channel = w - 400
  const rows = bridgeSlots(s)
    .map(j => s.slots[j].path[0] / s.width)
    .sort((a, b) => a - b)
  const top = (rows[0] + 1) * 100,
    bottom = (rows[1] ?? s.height) * 100
  const center = (top + bottom) / 2
  // On a narrow bank the channel opens out just under the deck.
  const middleRow = Math.floor((center - 50) / 100) * s.width
  const left = visible.has(middleRow + 1) ? 200 : 100
  const right = visible.has(middleRow + s.width - 2) ? w - 200 : w - 100
  const waterWidth = right - left
  const boatX = (left + right) / 2
  const scale = Math.min(waterWidth / 282, (bottom - top) / 224, 1.18)
  const banks = contour(
    Array.from({ length: s.height }, (_, y) =>
      Array.from({ length: s.width }, (_, x) => visible.has(y * s.width + x) && (x < 2 || x >= s.width - 2)),
    ),
    24,
  )
  return (
    <>
      <defs>
        <clipPath id="cg-banks">
          <path d={banks} clipRule="evenodd" />
        </clipPath>
        <linearGradient id="cg-deck" x2="0" y2="1">
          <stop stopColor="#34627b" />
          <stop offset=".5" stopColor="#285571" />
          <stop offset="1" stopColor="#214362" />
        </linearGradient>
        <linearGradient id="cg-bank" x2=".1" y2="1">
          <stop stopColor="#204664" />
          <stop offset=".57" stopColor="#163454" />
          <stop offset="1" stopColor="#152c50" />
        </linearGradient>
        <linearGradient id="cg-shoreline" x2=".15" y2="1">
          <stop stopColor="#b5f4ff" />
          <stop offset=".52" stopColor="#72c4da" />
          <stop offset="1" stopColor="#8d97d3" />
        </linearGradient>
        <radialGradient id="cg-river">
          <stop stopColor="#18bfc5" stopOpacity=".66" />
          <stop offset=".42" stopColor="#1289c8" stopOpacity=".49" />
          <stop offset=".78" stopColor="#1663ce" stopOpacity=".12" />
          <stop offset="1" stopColor="#1366d9" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cg-lamp">
          <stop stopColor="#fff7b9" />
          <stop offset=".3" stopColor="#ffc470" stopOpacity=".68" />
          <stop offset="1" stopColor="#ff9d38" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={boatX} cy={center} rx={waterWidth * 0.98} ry={(bottom - top) * 0.84} fill="url(#cg-river)" />
      <g transform={`translate(${left} ${top})`}>
        <g className="river-current" strokeLinecap="round" stroke="#84f3fc" fill="none">
          {Array.from({ length: Math.floor((waterWidth * (bottom - top)) / 2600) }, (_, i) => {
            const x = (i * 83 + 7) % (waterWidth - 44),
              y = 22 + ((i * 49) % (bottom - top - 46))
            return (
              <path
                key={i}
                d={`M${x} ${y}h${6 + ((i * 11) % 19)}l5 -2h12`}
                strokeWidth={i % 3 === 0 ? 2.4 : 1.7}
                opacity={0.18 + (i % 4) * 0.08}
              />
            )
          })}
        </g>
      </g>
      <g transform={`translate(${boatX} ${center}) scale(${scale}) translate(0 -164)`}>
        <g fill="none" stroke="#9ff4f1" strokeWidth="2">
          <ellipse cy="216" rx="112" ry="12" opacity=".52" />
          <ellipse cy="219" rx="133" ry="21" opacity=".2" />
        </g>
        <PaperBoat miniature />
        <g className="cg-glints" fill="#ffedb4">
          <path d="M-83 109q1 11 8 11 -7 1 -8 11 -1 -10 -8 -11 7 0 8 -11M97 87q1 8 6 8 -5 1 -6 8 -1 -7 -6 -8 5 0 6 -8" />
          <circle cx="66" cy="122" r="2.5" />
          <circle cx="-57" cy="83" r="2.5" />
        </g>
      </g>
      {!won && (
        <>
          {rows.map(row => (
            <g key={row} transform={`translate(200 ${row * 100})`}>
              <Deck length={channel} />
            </g>
          ))}
          <path d={banks} transform="translate(0 5)" fill="#081836" />
          <path
            d={banks}
            stroke="url(#cg-shoreline)"
            fill="url(#cg-bank)"
            strokeWidth="1.4"
            vectorEffect="non-scaling-stroke"
          />
          <g clipPath="url(#cg-banks)" stroke="#a7edff" opacity=".135" strokeWidth="1.6">
            {Array.from({ length: s.height - 1 }, (_, i) => (
              <path key={i} d={`M0 ${(i + 1) * 100}h${w}`} />
            ))}
            <path d={`M100 0V${h}M${w - 100} 0V${h}`} />
          </g>
        </>
      )}
    </>
  )
}
