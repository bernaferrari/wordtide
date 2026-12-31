import { memo } from 'react'
import type { CSSProperties } from 'react'
import type { Rule } from './compile'

// Coordinates belong to the panorama, never to a slot. The sky can change
// without moving a hit target or consulting the words in the crossword.
type Props = {
  progress: number
  rule: Rule
  other: boolean
  theme: 'coast' | 'hills'
  width: number
  height: number
  complete: boolean
}
const move = (x: number, y: number): CSSProperties => ({ transform: 'translate(' + x + 'px,' + y + 'px)' })
const fraction = (i: number) => Math.abs(Math.sin(i * 519.131) * 131.71) % 1
const stars = Array.from({ length: 190 }, (_, i) => (
  <circle
    key={i}
    cx={fraction(i) * 3200 - 1600}
    cy={fraction(i + 311) * 735 - 740}
    r={i % 9 === 1 ? 1.65 : 0.88}
    opacity={0.25 + 0.75 * fraction(193 + i)}
  />
))
const ripples = Array.from({ length: 113 }, (_, i) => {
  const y = fraction(i + 3) * 260
  return (
    <path
      key={i}
      opacity={0.08 + fraction(i) * 0.22}
      d={'M' + (fraction(i + 717) * 3000 - 1500) + ' ' + y + 'h' + (12 + fraction(i) * 74)}
    />
  )
})
function range(seed: number, amplitude: number, base: number) {
  let d = 'M-2100 300'
  for (let x = -2100; x <= 2100; x += 12) {
    const ridge = Math.sin(x / 187 + seed) + Math.cos(x / 72 + seed) * 0.41 + Math.sin(x / 26 + seed) * 0.125
    d += 'L' + x + ' ' + Math.round(base - amplitude * (ridge + 0.17 * fraction(x + seed)))
  }
  return d + 'V300Z'
}
const ranges = [range(7, 53, -87), range(4, 38, -52), range(1, 23, -15)]
function Pines({ x, dir = 1 }: { x: number; dir?: number }) {
  return (
    <g transform={'translate(' + x + ' 0) scale(' + dir + ' 1)'} fill="currentColor">
      <path d="M-28 0Q16 -17 63 -19L240 -57L1340 -106V16H0Z" />
      {Array.from({ length: 86 }, (_, i) => {
        const dx = i * 11,
          y = Math.min(51, dx * 0.13)
        const size = 0.3 + fraction(i + 33) * Math.min(1.65, dx / 150)
        return (
          <path
            key={i}
            transform={'translate(' + dx + ' ' + -y + ') scale(' + size + ')'}
            d="M0 -80L-10 -48L-6 -50L-17 -28L-10 -31L-22 -5L-4 -8V8H4V-8L22 -5L10 -31L17 -28L6 -50L10 -48Z"
          />
        )
      })}
    </g>
  )
}
const ridges = ranges.map((d, i) => (
  <path key={i} d={d} fill={['#624479', '#423668', '#1e254e'][i]} opacity={[0.56, 0.76, 0.9][i]} />
))
function Skiff({ paper = false }: { paper?: boolean }) {
  return (
    <g className="sh-rock">
      {paper ? (
        <>
          <path fill="#fff1c6" d="M-37 -23L0 -39L37 -23L19 -2H-19Z" />
          <path fill="#f79e7f" d="M-37 -23L0 -12L37 -23L18 -2H-18Z" />
          <path fill="#cd5970" d="M0 -12L37 -23L18 -2Z" />
        </>
      ) : (
        <>
          <path d="M-39 -12H42L28 0H-25Z" fill="#171932" />
          <path d="M0 -15V-89" stroke="#281a43" strokeWidth="2" />
          <path fill="#ffecd0" d="M-3 -80Q-21 -48 -35 -17H-3Z" />
          <path fill="#ff9878" d="M4 -72Q27 -44 31 -17H4Z" />
          <path d="M0 -90L-21 -86L0 -81Z" fill="#e34b58" />
        </>
      )}
      <path d="M-29 6H20M-15 12H35M-19 19H6" stroke="#ffd8ab" strokeWidth="2" opacity=".55" />
    </g>
  )
}
export const Landscape = memo(function Landscape({ progress: p, rule, other, theme, width, height, complete }: Props) {
  const ratio = width / height
  const span = 1000 * ratio
  const wide = Math.min(1, span / 830)
  const coast = theme === 'coast'
  const dark =
    rule === 'twilight'
      ? other
        ? 0
        : p
      : rule === 'bridge'
        ? 1
        : rule === 'home'
          ? 1 - p
          : rule === 'reflection'
            ? 0.45
            : 0
  const night = Math.min(1, dark)
  const ebb = rule === 'ebb' || rule === 'home'
  const horizon = ebb ? 710 + 46 * p : 750
  const sunX = (rule === 'reflection' ? 1 : -1) * span * (ratio > 0.9 ? 0.27 : 0.295)
  const sunY =
    rule === 'dawn' ? -28 - p * 149 : rule === 'twilight' ? -162 + p * 115 : rule === 'home' ? 50 - 199 * p : -147
  const sail = rule === 'crossing' || rule === 'home'
  const kite = rule === 'wings' || rule === 'twilight' || rule === 'bridge' || rule === 'home'
  const boatX = (sail ? -0.29 + 0.54 * p : 0.2) * span
  const foreground = span * 0.34
  const sky = 0.23 + p * 0.77
  const colors: Record<Rule, string[]> = {
    plain: ['#1a1847', '#604788', '#c77a99', '#ffb087'],
    dawn: ['#1a1847', '#604788', '#c77a99', '#ffb087'],
    ebb: ['#152458', '#5d69a1', '#df92a0', '#ffd7a8'],
    crossing: ['#132955', '#346492', '#71acbb', '#f5d493'],
    wings: ['#29275c', '#7963a4', '#e98690', '#ffb474'],
    reflection: ['#26154e', '#87376e', '#e36271', '#ffae70'],
    twilight: ['#28245e', '#884783', '#ee7b81', '#ffab70'],
    bridge: ['#0a1136', '#293974', '#534c87', '#95639a'],
    home: ['#302255', '#a05289', '#ef8978', '#ffbd8b'],
  }
  const [top, middle, low, glow] = coast ? colors[rule] : ['#132945', '#366382', '#7ba8a7', '#ffca87']
  return (
    <div aria-hidden="true" className="sh-view">
      <svg viewBox={[-span / 2, -750, span, 1000].join(' ')} preserveAspectRatio="none">
        <defs>
          <linearGradient id="sh-day" x2="0" y2="1">
            <stop stopColor={top} />
            <stop offset=".38" stopColor={middle} />
            <stop offset=".68" stopColor={low} />
            <stop offset=".9" stopColor={glow} />
            <stop offset="1" stopColor="#ffda9e" />
          </linearGradient>
          <linearGradient id="sh-night" x2="0" y2="1">
            <stop stopColor="#0a1136" />
            <stop offset=".63" stopColor="#293974" />
            <stop offset="1" stopColor="#95639a" />
          </linearGradient>
          <linearGradient id="sh-sea" x2="0" y2="1">
            <stop stopColor={coast ? '#a56592' : '#638aad'} />
            <stop offset=".14" stopColor="#5a4d86" />
            <stop offset=".52" stopColor="#222558" />
            <stop offset="1" stopColor="#0a1336" />
          </linearGradient>
          <radialGradient id="sh-halo">
            <stop stopColor="#fff7ac" stopOpacity=".95" />
            <stop offset="1" stopColor="#ff995e" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sh-beam" x2="1" y2="0">
            <stop stopColor="#fff6bb" stopOpacity="0" />
            <stop offset="1" stopColor="#fff2a5" stopOpacity=".72" />
          </linearGradient>
          <clipPath id="sh-below">
            <rect x="-3000" width="6000" height="420" />
          </clipPath>
          <clipPath id="sh-above">
            <rect x="-3000" y="-1000" width="6000" height="1000" />
          </clipPath>
        </defs>
        <g className="sh-sail" style={move(0, horizon - 750)}>
          <rect x="-3000" width="6000" y="-800" height="810" fill="url(#sh-day)" />
          <rect
            className="sh-fade"
            x="-3000"
            width="6000"
            y="-800"
            height="810"
            fill="url(#sh-night)"
            opacity={Math.max(night, rule === 'dawn' ? 0.53 * (1 - p) : 0)}
          />
          <g fill="#fff3d9" className="sh-stars">
            {stars}
          </g>
          <g clipPath="url(#sh-above)">
            <g className="sh-sail" style={move(sunX, sunY)} opacity={1 - night}>
              <circle r="310" fill="url(#sh-halo)" />
              <circle r="122" fill="#ffdda8" opacity=".12" />
              <circle r="89" fill="#fff6bd" opacity=".16" />
              <circle r="62" fill="#ffefb1" />
            </g>
            <g className="sh-sail" style={move(-sunX, -165 * night + 12)} opacity={night}>
              <circle r="95" fill="#d6ddff" opacity=".11" />
              <path fill="#fff3d1" d="M23 -44A49 49 0 1 0 48 17A43 43 0 0 1 23 -44Z" />
            </g>
            <g fill="#ffe2c9" opacity=".26" className="sh-air">
              {[-840, -420, -96, 280, 690, 1030].map((x, i) => (
                <path
                  key={x}
                  transform={
                    'translate(' + x + ' ' + (-275 + Math.cos(i * 5) * 83) + ') scale(' + (i % 2 ? 0.82 : 1.2) + ')'
                  }
                  d="M-158 5C-130 -2 -91 2 -72 -13Q-48 -31 -19 -23Q9 -51 45 -19Q72 -24 96 -3L178 5ZM-112 12H14L-34 16Z"
                />
              ))}
            </g>
            {ridges}
            <g
              className="sh-sail"
              style={move(-foreground - (rule === 'bridge' ? (1 - p) * 48 : 0), 0)}
              color="#151b41">
              <Pines x={0} dir={-1} />
            </g>
            <g className="sh-sail" style={move(foreground + (rule === 'bridge' ? (1 - p) * 48 : 0), 0)} color="#161937">
              <Pines x={24} />
              {coast ? (
                <g transform="translate(-10 0)">
                  <path d="M-51 0L-32 -20L12 -28L45 -8L69 0Z" fill="#1b1a3d" />
                  <path d="M-13 -20L-8 -96H9L15 -20Z" fill="#ffe1bc" />
                  <path d="M1 -20L1 -96H9L15 -20Z" fill="#c77279" />
                  <path fill="#4c234c" d="M-12 -43L11 -57V-69L-11 -55ZM-10 -76L9 -87V-95H1L-9 -89Z" />
                  <path d="M-14 -96H14V-103H-14ZM-12 -118L0 -129L12 -118Z" fill="#29183a" />
                  <rect x="-8" y="-118" width="16" height="15" fill="#fff5b4" />
                  <g className="sh-fade" opacity={sky}>
                    <path className="sh-beam" d="M-5 -114L-410 -183V-76L-5 -107Z" fill="url(#sh-beam)" />
                    <circle cy="-111" r="47" fill="url(#sh-halo)" />
                  </g>
                </g>
              ) : (
                <Pines x={-6} />
              )}
            </g>
            <g
              stroke="#261b48"
              strokeWidth="2.6"
              fill="none"
              opacity={1 - night}
              strokeLinecap="round"
              className="sh-sail"
              style={move(-span * 0.33 + 58 * p, -226 - 43 * p)}>
              <path d="M-27 3q10 -6 18 4q5 -11 16 -12M11 20q7 -4 12 2q4 -8 13 -8M-6 -25q6 -4 13 2q3 -7 11 -7" />
            </g>
          </g>
          <rect x="-3000" width="6000" height="340" fill="url(#sh-sea)" />
          <g clipPath="url(#sh-below)">
            <g className="sh-fade" opacity={rule === 'reflection' ? 0.67 : 0.25} transform="scale(1 -.51)">
              {ridges}
            </g>
          </g>
          <rect x="-3000" width="6000" height="340" fill="#0b1b51" opacity=".35" />
          <g stroke="#fff0d5" strokeWidth="1.8">
            {ripples}
          </g>
          <g className="sh-sail" style={move(night > 0.5 ? -sunX : sunX, 0)} fill="#ffe6a3" opacity={0.3 + 0.68 * sky}>
            {Array.from({ length: 24 }, (_, i) => (
              <rect
                key={i}
                className="sh-shimmer"
                style={{ animationDelay: -i * 0.73 + 's' }}
                x={-40 + fraction(i + 73) * 56}
                y={i * 4.5 + i * i * 0.14}
                rx="1.5"
                width={12 + fraction(i + 97) * 64}
                height={i % 2 ? 2 : 3}
                opacity={1 - i / 25}
              />
            ))}
          </g>
          {coast && (
            <g className="sh-sail" style={move(boatX, 26)}>
              <Skiff paper={rule === 'home'} />
            </g>
          )}
          {rule === 'home' && coast && (
            <g className="sh-sail" style={move(-boatX, 61)}>
              <Skiff paper />
            </g>
          )}
          {rule === 'bridge' && (
            <g
              className="sh-sail"
              opacity={p}
              style={{ transform: 'scaleX(' + (0.3 + 0.7 * p) + ')' }}
              stroke="#121834"
              fill="none">
              <path d={'M' + (-foreground - 26) + ' 4 Q0 -37 ' + (foreground + 26) + ' 4'} strokeWidth="9" />
              {[-0.75, -0.33, 0.33, 0.75].map(a => (
                <path key={a} d={'M' + foreground * a + ' -6v26'} strokeWidth="5" />
              ))}
            </g>
          )}
          {kite && coast && (
            <g className="sh-sail" style={move(span * (0.17 - 0.53 * p), -125 - 225 * p)}>
              <g className="sh-kite">
                <path d="M0 37Q-15 104 50 123T70 248" fill="none" stroke="#fff8d9" strokeWidth="1.4" />
                <path d="M0 -37L27 -6L0 40L-27 -6Z" fill="#ff554b" />
                <path d="M0 -37L-27 -6L0 40Z" fill="#ff9564" />
                <path d="M0 -37V40M-27 -6H27" stroke="#ffe0a0" />
                <path fill="#ff805f" d="M-8 76l21 -6v12l-21 -16ZM16 106l23 4l-6 10l-12 -24Z" />
              </g>
            </g>
          )}
          {complete && coast && (
            <g transform={'translate(0 34) scale(' + (0.66 + 0.34 * wide) + ')'} fill="#101632">
              <path d="M-94 6Q-18 -19 92 6L84 10H-98Z" />
              {[-1, 1].map(sign => (
                <g key={sign} transform={'translate(' + sign * 11 + ' 0) scale(' + sign + ' 1)'}>
                  <circle cy="-43" r="7" />
                  <path d="M-10 -7Q-11 -39 -5 -38H5Q12 -37 14 -11L8 -10L6 3H-6L-5 -8Z" />
                  <path d="M-6 -33L-18 -22" stroke="#101632" strokeWidth="6" strokeLinecap="round" />
                </g>
              ))}
            </g>
          )}
        </g>
      </svg>
      <div className="st-grain" />
    </div>
  )
})
