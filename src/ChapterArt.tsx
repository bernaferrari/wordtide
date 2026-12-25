// A panoramic illustration with a common waterline. The middle 410 units
// contain the subject, so a phone can crop the scenery at either end.
const skies = [
  ['#141342', '#6043aa', '#f17daf', '#ffbc90', '#fff7c7', '#58419c', '#131134'],
  ['#061b43', '#156a98', '#4bcccb', '#c6ffc9', '#fbffd3', '#18517c', '#071b34'],
  ['#241236', '#833b73', '#fe795e', '#ffc270', '#fff3b1', '#892960', '#210e2c'],
  ['#121744', '#305399', '#778df2', '#ffabaf', '#fff0d8', '#3358a1', '#101a3d'],
  ['#0a1239', '#41349a', '#9962e0', '#82e5ff', '#ddffff', '#5154ba', '#100f33'],
  ['#440e49', '#c84081', '#ff8064', '#ffda8d', '#fff8ce', '#cb4676', '#250e30'],
]

const stars = Array.from({ length: 145 }, (_, i) => ({
  x: (i * 173.2) % 1680 - 840, y: 5 + (i * i * 15.511) % 144,
  r: .5 + (i * 7 % 11) * .095,
}))

function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <path transform={`translate(${x},${y}) scale(${size})`} fill="#fffcef"
    d="M0-9Q.55-.7 6 0Q.55.6 0 9Q-.55.6-6 0Q-.55-.7 0-9" />
}

function SealedLetter() {
  return (
    <g transform="translate(0 143)">
      <g className="float-letter">
        <g transform="rotate(-12)">
          <rect x="-57" y="-36" width="114" height="72" rx="4" fill="#ffe0b8" />
          <path d="M-56-34 -2 10 -56 34M56-34 2 10 56 34" fill="#eba1a5" />
          <path d="M-56 34 -6-8Q0-12 6-8L56 34Q56 36 52 36H-52Q-56 36-56 34" fill="url(#paper)" />
          <path d="M-56-33 -5 11Q0 15 5 11L56-33V-28L4 16Q0 19-4 16L-56-28" fill="#bc6090" opacity=".48" />
          <path d="M-56-34Q-56-36-52-36H52Q56-36 56-34L5 9Q0 13-5 9Z" fill="#fff4d8" />
          <circle cy="9" r="11.6" fill="#e93e69" />
          <circle cy="9" r="8.2" stroke="#ffab8d" fill="none" />
          <Spark x={0} y={9} size={.65} />
        </g>
      </g>
      <Spark x={-78} y={7} /><Spark x={71} y={-40} size={1.3} />
    </g>
  )
}

function Train() {
  return (
    <g>
      <path fill="currentColor" fillRule="evenodd" d="M-600 153H600V300H-600Z M-114 165Q-55 165-55 228V300H-173V228Q-173 165-114 165 M20 165Q79 165 79 228V300H-39V228Q-39 165 20 165 M154 165Q213 165 213 228V300H95V228Q95 165 154 165" />
      <g className="train">
        {[-166, -100, -34, 32].map(x => <g key={x} transform={`translate(${x},125)`}>
          <rect width="63" height="26" rx="4" fill="#193563" />
          <path d="M0 3Q0 0 4 0H59Q63 0 63 3" fill="#daeff2" />
          <path d="M0 18H63V22H0Z" fill="#ff7b64" />
          {[6,18,30,42,54].map(k => <rect key={k} x={k - 2} y="6" rx="1" width="8" height="9" fill="#ffe79c" />)}
          <path d="M0 26H66V28H0" fill="#0d214c" />
        </g>)}
        <path d="M97 153V125H118Q124 125 139 142L141 151Z" fill="#14305a" />
        <path d="M113 130H124L133 140H113Z" fill="#fff3a1" />
        <path d="M97 143H140V147H97Z" fill="#ff715e" />
        <path d="M140 144 249 128 249 153 140 147" fill="#ffeea5" opacity=".35" />
      </g>
    </g>
  )
}

function Attic() {
  return (
    <g>
      <path d="M-325 192-256 145-197 185-156 152-98 194 122 165 184 132 280 195V302H-325Z" fill="#351940" />
      <path d="M-94 168V92H-73V137M-99 91H-68V100H-99" fill="#281439"/>
      <path d="M-166 189 -14 64 139 189H200V300H-200V189" fill="currentColor" />
      <path d="M-155 178-14 59 136 180 126 181-14 75-148 183Z" fill="#55224d" />
      <path d="M-153 174-14 59 135 178-14 65" fill="#ffb571"/>
      <circle cx="-14" cy="147" r="56" fill="url(#warm-light)" opacity=".58" />
      <path d="M-42 177V140A28 28 0 0 1 14 140V177Z" fill="#ffb65b" stroke="#793746" strokeWidth="5" />
      <path d="M-40 173-15 114 9 173" fill="#fff5ab" opacity=".65"/>
      <path d="M-14 109V178M-43 143H15M-49 178H21" stroke="#321432" strokeWidth="5" />
      <path d="M-7 179Q-10 169-6 163L-8 151-3 155Q1 153 5 155L10 151 9 160Q11 165 8 167Q13 170 12 179Z" fill="#35132d"/>
    </g>
  )
}

function Kite() {
  return <g className="kite">
    <path d="M-135 238Q-34 221 12 124" stroke="#fffbd6" strokeWidth="1.4" fill="none" />
    <path d="M-1 165C40 194 82 144 114 185S193 217 244 195" fill="none" stroke="#ffcb90" strokeWidth="2"/>
    <path d="M28 165 42 180 49 164 30 177M78 157 86 177 95 162 72 172M118 183 111 203 133 197 117 182" fill="#ff8760" />
    <path d="M36 40-31 76-1 166 81 99Z" fill="#ff735e" />
    <path d="M36 40 13 86-31 76Z" fill="#ffdf89"/>
    <path d="M-1 166 13 86 81 99Z" fill="#df345e" />
    <path d="M36 40 13 86 81 99Z" fill="#ffb048"/>
    <path d="M36 40 13 86-1 166M-31 76 13 86 81 99" stroke="#fff5c6" strokeWidth="1.6" fill="none" />
  </g>
}

function SkyWindow() {
  return <g>
    <ellipse cx="1" cy="120" rx="112" ry="107" fill="url(#warm-light)" opacity=".6"/>
    <path d="M-47 184V102A47 47 0 0 1 47 102V184Z" fill="url(#window-sky)" stroke="#ffeedc" strokeWidth="6"/>
    <path d="M-58 184V102A58 58 0 0 1 58 102V184" stroke="#fff6dd" fill="none" opacity=".5" />
    <path d="M-42 157Q-19 156-8 143T22 143Q41 144 45 140V181H-42Z" fill="#fff" opacity=".6" />
    <path d="M0 54V182M-45 115H45M-56 184H56" stroke="#fff6d6" strokeWidth="5" />
    <Spark x={-77} y={79} /><Spark x={68} y={153} size={1.4} />
    <Spark x={90} y={61} size={.6} />
  </g>
}

function PaperPlane() {
  return <g className="plane">
    <path d="M-63 137C-151 191-155 103-118 111S-138 201-261 154" fill="none" stroke="#ffe9b7" strokeWidth="2.3" strokeLinecap="round" strokeDasharray="5 9"/>
    <path d="M-91 112 91 55-28 137Z" fill="#fff9db" />
    <path d="M-28 137 91 55-39 179Z" fill="#d26990" />
    <path d="M-39 179-15 145 91 55Z" fill="#ffa968"/>
    <path d="M-15 145 91 55 42 177Z" fill="url(#paper)" />
  </g>
}

const subjects = [SealedLetter, Train, Attic, Kite, SkyWindow, PaperPlane]
const suns = [[-126, 135, 33], [71, 128, 78], [84, 118, 55], [-133, 126, 24], [0, 119, 0], [127, 139, 46]]

export function ChapterArt({ chapter }: { chapter: number }) {
  const [top, mid, sunset, edge, sun, sea, ink] = skies[chapter]
  const Subject = subjects[chapter]
  const [sx, sy, radius] = suns[chapter]
  return (
    <div aria-hidden="true" className="panorama">
      <svg viewBox="-1200 0 2400 300" width="2400" height="300">
        <defs>
          <linearGradient id={"chapter-sky-" + chapter} x2="0" y2="1">
            <stop stopColor={top}/><stop offset=".52" stopColor={mid}/><stop offset=".88" stopColor={sunset}/><stop offset="1" stopColor={edge}/>
          </linearGradient>
          <linearGradient id={"chapter-sea-" + chapter} x2="0" y2="1"><stop stopColor={sea}/><stop offset=".86" stopColor={ink}/></linearGradient>

          <linearGradient id="paper" x2=".2" y2="1"><stop stopColor="#fff9c5"/><stop offset="1" stopColor="#ffc99c"/></linearGradient>
          <linearGradient id="window-sky" x2="0" y2="1"><stop stopColor="#191c85"/><stop offset=".45" stopColor="#40cfff"/><stop offset="1" stopColor="#ff9ed5"/></linearGradient>
          <radialGradient id="warm-light"><stop stopColor="#fff9db"/><stop offset="1" stopColor="#ffc488" stopOpacity="0"/></radialGradient>
          <radialGradient id={"chapter-halo-" + chapter}><stop stopColor={sun}/><stop offset="1" stopColor={sun} stopOpacity="0"/></radialGradient>
          <linearGradient id={"chapter-shade-" + chapter} x2="0" y2="1"><stop stopColor={ink} stopOpacity="0"/><stop offset="1" stopColor={ink}/></linearGradient>
        </defs>
        <path d="M-1200 0H1200V201H-1200Z" fill={"url(#chapter-sky-" + chapter + ")"} />
        <g fill="#fff">
          {stars.map(({x,y,r}, i) => <circle cx={x} cy={y} key={i} r={r} opacity={.94 - y / 200} />)}
          <Spark x={-285} y={59}/><Spark x={-57} y={58} size={.65}/><Spark x={135} y={94} /><Spark x={327} y={103} size={1.4}/>
        </g>
        <circle cx={sx} cy={sy} r={radius * 2.4} fill={"url(#chapter-halo-" + chapter + ")"} opacity=".45"/>
        <circle cx={sx} cy={sy} r={radius} fill={sun} />
        <g fill={sun} opacity=".27">
          <path d="M-505 96H-165L-294 92H-411ZM89 125H499L350 121H222ZM-365 156H-48L-150 152H-233Z"/>
          <path d="M-420 110H-216L-271 108H-342ZM102 134H212L188 132H143ZM119 76H310L231 74Z"/>
        </g>
        {chapter !== 4 && <g stroke={ink} fill="none" strokeLinecap="round" strokeWidth="2.3" transform={chapter === 3 ? "translate(49 4)" : undefined}>
          <path d="M78 104q7-3 13 2 3-8 13-9M117 112q6-1 10 3 3-6 9-6M-219 116q7-1 12 4 6-7 14-5"/>
        </g>}
        <path d="M-1200 200V118L-700 94-534 146-433 97-382 132-272 85-193 160-156 139-51 190 102 175 186 119 256 139 416 64 590 137 990 87 1200 117V200Z" fill={mid} opacity=".9"/>
        <path d="M-1200 200V104L-544 149-423 122-360 153-289 126-176 174-97 182-50 201 140 195 256 143 292 167 406 106 507 159 707 110 1200 174V201Z" fill={sea} />
        <path d="M-1200 198V300H1200V198Z" fill={"url(#chapter-sea-" + chapter + ")"}/>
        <g fill={edge}>
          {Array.from({length: 50}, (_, i) => {
            const k = i / 50
            return <rect key={i} x={sx + Math.sin(i * 13.5) * (radius + 2) * (1 - k) - (i % 9) * 5}
              y={198 + k * 68} height={1 + i % 3 * .6} width={2 + i % 9 * 10} opacity={.72 - k * .69}/>
          })}
        </g>
        <path d="M-1200 142-648 178-520 161-392 176-283 151-123 200-340 213-1200 249ZM1200 102 711 159 460 130 275 165 145 199 436 215 1200 246Z" fill={ink} opacity=".87" />
        {chapter === 1 && <g fill={ink}>
          {[-387,-355,-336,-314,-301,-274,-249,-215,-193,205,224,236,265,274,297,312,320,342,360,386].map((x, i) => (
            <path key={x} transform={`translate(${x},176) scale(${.5 + (i * 1235 % 11) * .13})`}
              d="M0-70 -10-47 -5-48 -15-31 -8-32 -18-12 -12-13 -21 0H21L12-13 18-12 8-32 15-31 5-48 10-47Z" />
          ))}
        </g>}
        {chapter === 3 && <g transform="translate(-183, 127)">
          <path d="M-9 67-4 7H4L10 69Z M-9 6H9L0-2Z" fill={ink}/>
          <path d="M-5 9H5V15H-5Z" fill={sun}/>
          <path d="M-5 11-135 1V26L-5 14Z" fill={sun} opacity=".28"/>
        </g>}
        {chapter === 4 && <g transform="translate(-128,107) rotate(-26)">
          <circle r="26" fill="#d5beff" opacity=".84"/>
          <ellipse rx="45" ry="7" stroke="#ffe7ef" strokeWidth="3.5" fill="none" />
          <path d="M-24-4A24 24 0 0 1 23-4Z" fill="#d5beff"/>
        </g>}
        {chapter === 5 && <g fill={edge}>
          <path opacity=".53" d="M87 184Q95 156 128 161A50 50 0 0 1 220 139Q255 125 274 154Q310 137 348 178Z"/>
          <path opacity=".36" d="M-385 165Q-377 116-325 129Q-306 44-227 105Q-189 82-169 123Q-144 119-130 145Z"/>
        </g>}
        <g color={ink}><Subject/></g>
        <path d="M-1200 189H1200V300H-1200Z" fill={"url(#chapter-shade-" + chapter + ")"} />
      </svg>
    </div>
  )
}

export const chapterInks = skies.map(colors => colors[6])
