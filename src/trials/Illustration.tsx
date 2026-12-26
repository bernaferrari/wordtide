import { useId } from 'react'

export function Illustration({ set }: { set: number }) {
  const id = useId()
  const palettes = [
    ['#ff749c', '#ee4971', '#16d8cb', '#088db9'],
    ['#ffbd58', '#fc6c5a', '#ff739a', '#af54ea'],
    ['#46d6ff', '#506cf1', '#b48bff', '#8c59ed'],
  ]
  const [a, b, c, d] = palettes[set]
  function strip(word: string, x: number, y: number, tone = 'a') {
    return (
      <g transform={'translate(' + x + ' ' + y + ')'}>
        <rect height="26" width={word.length * 26} rx="13" fill={'url(#' + id + tone + ')'} />
        <rect
          height="25"
          y=".5"
          x=".5"
          width={word.length * 26 - 1}
          rx="12.5"
          fill="none"
          stroke="#fffdfe"
          opacity=".28"
        />
        {[...word].map((l, n) => (
          <text key={n} x={n * 26 + 13} y={18}>
            {l}
          </text>
        ))}
      </g>
    )
  }
  return (
    <svg className="current-ill" viewBox="0 0 270 194" aria-hidden="true" fill="white" textAnchor="middle">
      <defs>
        <linearGradient id={id + 'a'} x2="1" y2="0.3">
          <stop stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <linearGradient id={id + 'b'} x2="1" y2="0.3">
          <stop stopColor={c} />
          <stop offset="1" stopColor={d} />
        </linearGradient>
        <radialGradient id={id + 'glow'}>
          <stop stopColor={c} stopOpacity=".32" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="135" cy="97" rx="145" ry="110" fill={'url(#' + id + 'glow)'} />
      <g stroke="var(--tint)" fill="none" transform={'rotate(' + [-24, 16, -38][set] + ' 135 97)'}>
        <ellipse cx="135" cy="97" rx="120" ry="60" opacity=".25" strokeDasharray="75 7 2 6 36 18 260 58" />
        <ellipse cx="135" cy="97" rx="109" ry="54" opacity=".35" strokeDasharray="1 6" strokeLinecap="round" />
        <ellipse cx="135" cy="97" rx="99" ry="48" opacity=".15" strokeDasharray="154 166" />
      </g>
      {[
        [32, 109],
        [229, 48],
        [67, 38],
        [210, 150],
        [136, 171],
      ].map(([x, y], i) => (
        <path
          key={x}
          transform={'translate(' + x + ' ' + y + ') scale(' + (i % 2 ? 1 : 0.5) + ')'}
          opacity={i % 2 ? 1 : 0.63}
          d="M0 -7 Q1 -1 5 0 Q1 1 0 7 Q-1 1 -5 0 Q-1 -1 0 -7"
        />
      ))}
      {set === 0 ? (
        <g>
          <path
            d="M66 66 C14 105 241 86 201 130"
            fill="none"
            stroke="#ffe7a6"
            strokeDasharray="2 5"
            strokeLinecap="round"
            opacity=".76"
          />
          {strip('AND', 80, 53)}
          {strip('STAR', 84, 117, 'b')}
          <g className="ill-drift">
            <circle fill="#ffdf91" cx="66" cy="66" r="13" />
            <text fill="#352244" x="66" y="71">
              S
            </text>
          </g>
        </g>
      ) : set === 1 ? (
        <g>
          <path stroke="#ffcba7" strokeWidth="1.5" opacity=".8" fill="none" d="m117 62 5 4 -5 4m36 54 -5 4 5 4" />
          <g className="ill-left">{strip('SUN', 32, 54)}</g>
          <g className="ill-right">{strip('LIGHT', 111, 114, 'b')}</g>
        </g>
      ) : (
        <g>
          <path
            d="M135 49 A52 52 0 0 1 187 101"
            stroke="#fff0b1"
            fill="none"
            strokeWidth="1.75"
            strokeDasharray="2 5"
          />
          <path d="m181 94 6 7 5 -8" stroke="#fff0b1" strokeWidth="1.6" fill="none" />
          {strip('TIDE', 44, 140)}
          <g className="ill-turn">
            <rect x="122" y="36" width="26" height="130" rx="13" fill={'url(#' + id + 'b)'} />
            {['S', 'H', 'O', 'R', 'E'].map((l, i) => (
              <g transform={'translate(135 ' + (49 + i * 26) + ')'} key={l}>
                <text className="ill-face" y="5">
                  {l}
                </text>
              </g>
            ))}
            <circle cx="135" cy="101" r="11.5" fill="#ffe395" />
            <g transform="translate(135 101)">
              <text className="ill-face" y="5" fill="#302043">
                O
              </text>
            </g>
          </g>
        </g>
      )}
    </svg>
  )
}
