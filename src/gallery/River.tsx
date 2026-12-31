import { PaperBoat } from './Scenes'
import type { Study } from './words'

// The channel occupies the gap between the two banks. Leave space for
// a boat below a single crossing or between the two spans.
export function River({ study: s }: { study: Study }) {
  const w = s.width * 100,
    h = s.height * 100
  const rows = [...new Set(s.water.map(n => Math.floor(n / s.width)))].sort((a, b) => a - b)
  const top = (rows[0] + 1) * 100,
    bottom = (rows[1] ?? s.height) * 100
  const center = (top + bottom) / 2
  const scale = Math.min((w - 400) / 310, (bottom - top) / 245)
  return (
    <>
      <defs>
        <linearGradient id="cg-river" x2="0" y2="1">
          <stop stopColor="#19bbf5" stopOpacity="0" />
          <stop offset=".25" stopColor="#007ed1" stopOpacity=".46" />
          <stop offset=".5" stopColor="#00cee3" stopOpacity=".22" />
          <stop offset=".76" stopColor="#168edd" stopOpacity=".43" />
          <stop offset="1" stopColor="#227dff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cg-stream" x2="0" y2="1">
          <stop stopColor="#7affff" stopOpacity="0" />
          <stop offset=".38" stopColor="#94ffff" stopOpacity=".76" />
          <stop offset=".65" stopColor="#62cfff" stopOpacity=".73" />
          <stop offset="1" stopColor="#5099f8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <svg x="200" y={-h * 0.09} width={w - 400} height={h * 1.18} viewBox="0 0 200 600" preserveAspectRatio="none">
        <rect width="200" height="600" fill="url(#cg-river)" />
        <path d="M1 0V600 M199 0V600" fill="none" stroke="url(#cg-stream)" strokeWidth="2" />
        <g className="river-current" strokeLinecap="round" stroke="#83eeff" fill="none" strokeWidth="2.6">
          {Array.from({ length: 24 }, (_, i) => (
            <path
              key={i}
              d={'M' + (9 + ((i * 53) % 118)) + ' ' + (i * 25 + 4) + 'q8 -5 16 0t16 0h' + ((i * 17) % 26)}
              opacity={Math.sin((Math.PI * i) / 24) * 0.42}
            />
          ))}
        </g>
      </svg>
      <g transform={`translate(${w / 2} ${center}) scale(${scale}) translate(0 -160)`}>
        <PaperBoat miniature />
      </g>
    </>
  )
}
