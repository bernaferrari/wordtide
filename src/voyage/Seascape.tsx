import { useId } from 'react'
import { skies } from '../ChapterArt'

// Look back at the coast from the same little mail boat in each region.
// The boat moves across the inlet as the ten stops are visited.
export function Seascape({ sea, stop }: { sea: number; stop: number }) {
  const id = useId()
  const [night, mid, glow, edge, sun, water, ink] = skies[sea]
  const x = -111 + stop * 25
  return (
    <svg className="seascape" viewBox="-540 0 1080 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={night} />
          <stop offset=".34" stopColor={mid} />
          <stop offset=".59" stopColor={glow} />
          <stop offset=".71" stopColor={edge} />
          <stop offset=".72" stopColor={water} />
          <stop offset="1" stopColor="#0f1030" />
        </linearGradient>
        <linearGradient id={id + 's'} x2="0" y2="1">
          <stop stopColor="#fffceb" />
          <stop offset="1" stopColor="#ffc6ac" />
        </linearGradient>
      </defs>
      <rect x="-540" width="1080" height="250" fill={'url(#' + id + ')'} />
      {Array.from({ length: 125 }, (_, i) => (
        <circle
          key={i}
          cx={((i * 167) % 1061) - 530}
          cy={(i * i * 117) % 133}
          r={i % 7 === 0 ? 1.15 : 0.62}
          opacity={0.3 + (i % 4) * 0.15}
          fill="white"
        />
      ))}
      {sea === 3 && (
        <g fill="none" stroke={edge} strokeWidth="1">
          <path d="M-120 108L-86 77 -49 102 19 64 56 99 93 71" opacity=".6" />
          {[-120, -86, -49, 19, 56, 93].map((cx, i) => (
            <path
              key={cx}
              transform={'translate(' + cx + ' ' + [108, 77, 102, 64, 99, 71][i] + ')'}
              fill={sun}
              d="M0 -6L1 -1 5 0 1 1 0 6 -1 1 -5 0 -1 -1Z"
            />
          ))}
        </g>
      )}
      <clipPath id={id + 'h'}>
        <rect x="-540" width="1080" height="179" />
      </clipPath>
      <circle clipPath={'url(#' + id + 'h)'} cx="21" cy={sea === 3 ? 147 : 170} r={sea === 3 ? 23 : 42} fill={sun} />
      <path
        d="M-540 151L-290 105 -228 144 -166 124 -60 174 -10 182 72 159 133 126 203 148 240 131 386 111 540 142V181H-540Z"
        fill={water}
      />
      <g fill={ink}>
        <path d="M-540 131L-225 125 -89 164 -62 185H-540ZM540 111L252 108 149 156 75 181 540 191Z" />
        {sea === 1 &&
          Array.from({ length: 60 }, (_, i) => {
            const cx = (i % 2 === 0 ? 1 : -1) * (79 + ((i * 17) % 227))
            return (
              <path
                key={i}
                transform={
                  'translate(' +
                  cx +
                  ' ' +
                  (181 - Math.min(45, (Math.abs(cx) - 75) * 0.33)) +
                  ') scale(' +
                  (0.4 + (i % 5) * 0.2) +
                  ')'
                }
                d="M-18 0L-8 -24H-14L-4 -45H-9L0 -72 9 -45H4L14 -24H8L18 0Z"
              />
            )
          })}
        {sea === 2 &&
          Array.from({ length: 45 }, (_, i) => {
            const cx = (i % 2 === 0 ? 1 : -1) * (66 + i * 6),
              h = 26 + ((i * 17) % 61)
            return (
              <g key={i} transform={'translate(' + cx + ' ' + (181 - h) + ')'}>
                <rect width="16" height={h} />
                {[0, 1, 2].map(j => (
                  <rect key={j} x={j * 4 + 2} y={j * 7 + 4} fill={edge} width="2" height="5" />
                ))}
              </g>
            )
          })}
        {sea === 0 && (
          <g transform="translate(117 168)">
            <path d="M-12 0H12L6 -56H-6ZM-8 -57H8V-71H-8ZM-12 -71L0 -79 12 -71Z" />
            <path d="M-5 -60H5V-68H-5Z" fill={sun} />
            <path fill={sun} opacity=".32" d="M-5 -64L-161 -91V-40Z" />
          </g>
        )}
        {sea === 5 && (
          <g transform="translate(-126 170)">
            <path d="M-32 0V-39L0 -63 34 -39V0Z" />
            <path stroke={edge} strokeWidth="3" d="M-40 -36L0 -66 40 -36" />
            <path d="M-20 -36H-7V-21H-20ZM7 -36H20V-21H7Z" fill={sun} />
          </g>
        )}
      </g>
      {Array.from({ length: 20 }, (_, i) => (
        <path
          key={i}
          d={'M' + (4 + Math.sin(i * 23) * 20) + ' ' + (182 + i * 2.65) + 'h' + (42 - i * 1.7)}
          stroke={edge}
          strokeOpacity={0.72 - 0.032 * i}
          strokeLinecap="round"
          strokeWidth="1.6"
        />
      ))}
      <g transform={'translate(' + x + ' 203)'}>
        <ellipse cy="6" rx="28" ry="2" fill="#090839" opacity=".48" />
        <g className="mail-boat">
          <path d="M-29 -11L28 -11 15 3H-17Z" fill="#ff937c" />
          <path d="M-26 -9H23L-6 -24Z" fill="#ffcb94" />
          <path d="M-6 -46V-13H-26Z" fill={'url(#' + id + 's)'} />
          <path d="M-3 -51V-13H21Z" fill="#fffcee" />
          <path d="M-3 -51V-41L-21 -46Z" fill="#ff6d87" />
        </g>
      </g>
    </svg>
  )
}
