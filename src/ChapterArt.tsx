import type { ReactNode } from 'react'
// A panoramic illustration with a common waterline. The middle 410 units
// contain the subject, so a phone can crop the scenery at either end.
import { Garden, NightBus, PocketTime } from './DailyArt'
import { LowWater, UpstairsSea } from './DailyCoast'

export const skies = [
  ['#141342', '#6043aa', '#f17daf', '#ffbc90', '#fff7c7', '#58419c', '#131134'],
  ['#061b43', '#156a98', '#4bcccb', '#c6ffc9', '#fbffd3', '#18517c', '#071b34'],
  ['#241236', '#833b73', '#fe795e', '#ffc270', '#fff3b1', '#892960', '#210e2c'],
  ['#121744', '#305399', '#778df2', '#ffabaf', '#fff0d8', '#3358a1', '#101a3d'],
  ['#0a1239', '#41349a', '#9962e0', '#82e5ff', '#ddffff', '#5154ba', '#100f33'],
  ['#301e55', '#b94b80', '#ff9169', '#ffca8e', '#fff5ca', '#8d3d71', '#211130'],
]

const stars = Array.from({ length: 145 }, (_, i) => ({
  x: ((i * 173.2) % 1680) - 840,
  y: 5 + ((i * i * 15.511) % 144),
  r: 0.5 + ((i * 7) % 11) * 0.095,
}))

function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <path
      transform={`translate(${x},${y}) scale(${size})`}
      fill="#fffcef"
      d="M0-9Q.55-.7 6 0Q.55.6 0 9Q-.55.6-6 0Q-.55-.7 0-9"
    />
  )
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
          <Spark x={0} y={9} size={0.65} />
        </g>
      </g>
      <Spark x={-78} y={7} />
      <Spark x={71} y={-40} size={1.3} />
    </g>
  )
}

function Train() {
  return (
    <g>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M-600 153H600V300H-600Z M-114 165Q-55 165-55 228V300H-173V228Q-173 165-114 165 M20 165Q79 165 79 228V300H-39V228Q-39 165 20 165 M154 165Q213 165 213 228V300H95V228Q95 165 154 165"
      />
      <g className="train">
        {[-166, -100, -34, 32].map(x => (
          <g key={x} transform={`translate(${x},125)`}>
            <rect width="63" height="26" rx="4" fill="#193563" />
            <path d="M0 3Q0 0 4 0H59Q63 0 63 3" fill="#daeff2" />
            <path d="M0 18H63V22H0Z" fill="#ff7b64" />
            {[6, 18, 30, 42, 54].map(k => (
              <rect key={k} x={k - 2} y="6" rx="1" width="8" height="9" fill="#ffe79c" />
            ))}
            <path d="M0 26H66V28H0" fill="#0d214c" />
          </g>
        ))}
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
      <path d="M-94 168V92H-73V137M-99 91H-68V100H-99" fill="#281439" />
      <path d="M-166 189 -14 64 139 189H200V300H-200V189" fill="currentColor" />
      <path d="M-155 178-14 59 136 180 126 181-14 75-148 183Z" fill="#55224d" />
      <path d="M-153 174-14 59 135 178-14 65" fill="#ffb571" />
      <circle cx="-14" cy="147" r="56" fill="url(#warm-light)" opacity=".58" />
      <path d="M-42 177V140A28 28 0 0 1 14 140V177Z" fill="#ffb65b" stroke="#793746" strokeWidth="5" />
      <path d="M-40 173-15 114 9 173" fill="#fff5ab" opacity=".65" />
      <path d="M-14 109V178M-43 143H15M-49 178H21" stroke="#321432" strokeWidth="5" />
      <path
        d="M-7 179Q-10 169-6 163L-8 151-3 155Q1 153 5 155L10 151 9 160Q11 165 8 167Q13 170 12 179Z"
        fill="#35132d"
      />
    </g>
  )
}

function Kite() {
  return (
    <g className="kite">
      <path d="M-135 238Q-34 221 12 124" stroke="#fffbd6" strokeWidth="1.4" fill="none" />
      <path d="M-1 165C40 194 82 144 114 185S193 217 244 195" fill="none" stroke="#ffcb90" strokeWidth="2" />
      <path
        d="M28 165 42 180 49 164 30 177M78 157 86 177 95 162 72 172M118 183 111 203 133 197 117 182"
        fill="#ff8760"
      />
      <path d="M36 40-31 76-1 166 81 99Z" fill="#ff735e" />
      <path d="M36 40 13 86-31 76Z" fill="#ffdf89" />
      <path d="M-1 166 13 86 81 99Z" fill="#df345e" />
      <path d="M36 40 13 86 81 99Z" fill="#ffb048" />
      <path d="M36 40 13 86-1 166M-31 76 13 86 81 99" stroke="#fff5c6" strokeWidth="1.6" fill="none" />
    </g>
  )
}

function SkyWindow() {
  return (
    <g>
      <ellipse cx="1" cy="120" rx="112" ry="107" fill="url(#warm-light)" opacity=".6" />
      <path d="M-47 184V102A47 47 0 0 1 47 102V184Z" fill="url(#window-sky)" stroke="#ffeedc" strokeWidth="6" />
      <path d="M-58 184V102A58 58 0 0 1 58 102V184" stroke="#fff6dd" fill="none" opacity=".5" />
      <path d="M-42 157Q-19 156-8 143T22 143Q41 144 45 140V181H-42Z" fill="#fff" opacity=".6" />
      <path d="M0 54V182M-45 115H45M-56 184H56" stroke="#fff6d6" strokeWidth="5" />
      <Spark x={-77} y={79} />
      <Spark x={68} y={153} size={1.4} />
      <Spark x={90} y={61} size={0.6} />
    </g>
  )
}

// Return Post brings us back to the water in the opening illustration.
// The two little envelopes drift away from the lighthouse at first light.
function ReturnPost() {
  return (
    <g>
      <defs>
        <linearGradient id="beacon" x2="1" y2="0">
          <stop stopColor="#fff5ab" stopOpacity=".72" />
          <stop offset="1" stopColor="#ffeeba" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tower" x2="1" y2="0">
          <stop stopColor="#985474" />
          <stop offset=".58" stopColor="#ffc297" />
          <stop offset="1" stopColor="#fff4ba" />
        </linearGradient>
      </defs>
      <path fill="#ffb882" opacity=".5" d="M-84 171Q-11 161 27 172T180 157L200 186H-85Z" />
      <path
        fill="#653263"
        d="M-480 196L-265 153-195 163-145 133-109 144-88 169-51 163-13 196ZM172 185L228 152 268 161 364 131 409 157 520 192Z"
      />
      <g transform="translate(-48 0)">
        <path d="M4 83 250 21V91L4 87Z" fill="url(#beacon)" />
        <path d="M-13 93H13L23 181H-24Z" fill="url(#tower)" />
        <path d="M-15 110H15L17 126H-17ZM-20 145H19L21 162H-22Z" fill="#e95152" />
        <path d="M-13 94H-4L-8 180H-24Z" fill="#51234d" opacity=".41" />
        <path d="M-13 94H13L14 101-14 106Z" fill="#502553" opacity=".47" />
        <path d="M-1 129H4V139H-1ZM-4 181V170A5 5 0 0 1 6 170V181Z" fill="#5e2753" />
        <path d="M-18 92H18V97H-18ZM-11 74H11V92H-11ZM-16 75L0 62 16 75ZM-1 64V56H1V64Z" fill="currentColor" />
        <path d="M-18 92V86H18V92M-14 86V92M14 86V92" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M-8 77H8V90H-8Z" fill="#ffdd7e" />
        <circle r="36" cy="83" fill="url(#warm-light)" className="beacon-light" />
        <circle r="5.2" cy="83" fill="#fffde0" />
        <path d="M-67 158H-27V180H-67Z" fill="#a9526b" />
        <path d="M-51 158L-39 145-27 158V180H-51Z" fill="#ffbc87" />
        <path d="M-73 159L-60 145H-39L-51 159ZM-61 154V138H-55V148Z" fill="currentColor" />
        <path d="M-41 145L-25 160" stroke="#62234e" strokeWidth="4" />
        <path d="M-61 163H-55V171H-61ZM-42 160H-36V168H-42Z" fill="#ffef9e" />
      </g>
      <path
        d="M-1200 219L-365 184-208 194-152 169-99 173-55 169-17 180 10 197-31 203-73 201-122 216-178 212-250 225Z"
        fill="currentColor"
      />
      <path d="M-73 173L-54 169-17 180 10 197-17 192-20 185Z" fill="#af4a6b" />
      <path
        d="M-83 211H-8M-47 217H23M-130 223H-90M108 211H163M92 220H131"
        stroke="#ffaf95"
        strokeWidth="1.6"
        opacity=".7"
      />
      {[0, 1].map(i => (
        <g key={i} transform={i ? 'translate(86 199) rotate(9) scale(.72)' : 'translate(38 210) rotate(-10)'}>
          <g className="sea-letter" style={{ animationDelay: i ? '-1.8s' : '0s' }}>
            <rect x="-16" y="-10" width="32" height="20" rx="1.5" fill={i ? '#ffe5a6' : '#abdffc'} />
            <path d="M-16-9 0 5 16-9" fill={i ? '#fff7db' : '#e2f8ff'} stroke="#b96b8a" strokeWidth="1.5" />
            <circle cy="4" r="3" fill="#ea4269" />
          </g>
        </g>
      ))}
      <Spark x={-7} y={129} size={0.7} />
      <Spark x={109} y={198} size={0.76} />
    </g>
  )
}

const subjects = [SealedLetter, Train, Attic, Kite, SkyWindow, ReturnPost]
const suns = [
  [-126, 135, 33],
  [71, 128, 78],
  [84, 118, 55],
  [-133, 126, 24],
  [0, 119, 0],
  [88, 150, 62],
]

// Additional collections can pair a subject with any of the skies.
export function Dawn() {
  return (
    <g fill="currentColor">
      <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M-112 118q14 -7 26 3q6 -16 25 -17M-79 95q9 -6 18 0q5 -9 17 -10M75 113q8 -5 17 2q7 -13 22 -12" />
      </g>
      <path d="M-208 202q53 -25 91 -17q34 5 68 17M56 203q51 -30 94 -26q21 -1 67 24Z" />
      <path d="M116 189q4 -30 -8 -48q13 11 12 20q6 -17 22 -23q-24 16 -20 51Z" />
      <g fill="#172151">
        <circle cx="102" cy="143" r="14" />
        <circle cx="117" cy="135" r="20" />
        <circle cx="136" cy="142" r="14" />
      </g>
      <path fill="#fffed1" d="M-45 201h90l-52 3 32 4-60 2 45 4-17 3 30 4-40-3 7-5-17-3 7-4z" />
    </g>
  )
}
export function Linen() {
  return (
    <g>
      <path d="M-272 76Q0 161 272 75" fill="none" stroke="currentColor" strokeWidth="2" />
      <path fill="#fff3cf" d="M-83 112q35 5 78 6l-6 68c-23 -8 -49 4 -86 -8Z" />
      <path fill="#ffacc4" d="M-83 112l-14 66q6 3 12 3l9 -68z" />
      <path fill="#86ece8" d="M15 118l21-1q9 14 20-2l21-1 13 27-17 6-4-9-2 39q-30-9-60-2l10-38-8 8-13-13Z" />
      <path fill="#ffb59c" d="M98 112l15-2-2 27-14 6q-10 0-7-8l9-5Z" />
      {[-80, -10, 20, 72, 105].map(x => (
        <rect key={x} x={x} y={112 - (x * x) / 1300} width="4" height="13" rx="1" fill="#713857" />
      ))}
    </g>
  )
}
export function Ark() {
  return (
    <g fill="currentColor">
      <path d="M-117 147Q-4 168 117 147Q93 191 59 198H-64Q-97 188-117 147M-75 155V129L-56 113H51L74 129V155Z" />
      <path d="M-84 131L-58 110H54L84 131H-84Z" />
      <path fill="#ffcb82" d="M-65 134H64V146H-65Z" />
      {[-51, -32, -13, 6, 25, 44].map(x => (
        <path key={x} d={`M${x} 133v16`} stroke="currentColor" strokeWidth="5" />
      ))}
      <path fill="none" stroke="#965277" strokeWidth="2" d="M-104 158Q0 176 104 158M-89 175Q0 188 89 175" />
      <g transform="translate(0 10)">
        <path
          fill="#fff5dc"
          d="M21 98Q42 98 46 88Q44 77 25 64Q48 66 57 84Q59 71 78 66L65 87Q73 84 74 88L81 90L72 92Q56 109 39 100L24 105Z"
        />
        <path fill="#94ecc1" d="M79 90q5 7 16 9q-6 4-10-1q-7 3-6-8M88 96q1-8 10-7q-2 7-10 7" />
      </g>
    </g>
  )
}

function Crossing() {
  return (
    <g>
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path fill="#74eee3" d="M21 202C106 165 46 95 23 135Q51 49 141 122L244 201Z" />
          <path fill="#188cb0" d="M22 206C118 152 31 93 25 135Q55 68 136 126L244 204Z" />
          <path fill="currentColor" d="M27 208Q96 178 74 120Q136 131 211 210Z" />
          <path
            fill="none"
            stroke="#b5fffa"
            strokeWidth="3"
            strokeLinecap="round"
            d="M37 190Q80 153 52 125M63 192Q88 172 84 146"
          />
          <circle cx="18" cy="118" r="3" fill="#cffff5" />
          <circle cx="27" cy="105" r="2" fill="#cffff5" />
        </g>
      ))}
      <path fill="#ffc780" d="M-76 228L-7 196H8L77 228Z" />
      <path
        fill="currentColor"
        d="M-8 201L-5 178Q0 172 6 179L11 201ZM-3 178L-19 166V170L-5 185ZM5 178L18 170V174L6 186Z"
      />
      <circle cy="171" r="5" fill="currentColor" />
      <path d="M-21 155L-15 202" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  )
}

export function Shepherd() {
  return (
    <g fill="currentColor">
      <path d="M-425 235Q-104 141 57 193Q115 151 425 235Z" />
      <path
        d="M-65 185L-54 101a13 13 0 1 1 23 10"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="7"
      />
      {[
        [-8, 164, 1],
        [48, 178, 0.75],
        [97, 161, 0.67],
      ].map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <path
            fill="#fff0cd"
            d="M-18 7Q-30 1-23-9Q-23-19-13-18Q-7-26 2-21Q13-24 17-13Q27-6 18 6Q11 14 0 11Q-11 15-18 7"
          />
          <path d="M-18-7Q-24-15-33-9L-27-6Q-29 7-21 6Q-15 5-15-6L-8-10Q-12-14-18-7M-14 5H-9V23H-14ZM9 5H14V23H9Z" />
        </g>
      ))}
    </g>
  )
}

function Storm() {
  return (
    <g>
      <path fill="#ffefba" d="M95 89L62 124L81 121L60 158L106 110L87 113L116 89Z" />
      <g transform="rotate(-12 0 178)">
        <path fill="currentColor" d="M-93 165Q-9 176 82 163L49 199H-62ZM-18 79H-13V177H-18Z" />
        <path fill="#fff1cd" d="M-22 87Q-67 110-79 155L-22 160Z" />
        <path fill="#ffad86" d="M-8 94Q32 111 58 155L-8 161Q10 130-8 94" />
      </g>
      <path fill="#92d9ff" d="M-186 207Q-110 169-48 190T48 190Q117 163 197 210Z" />
      <path fill="currentColor" d="M-330 221Q-115 173-52 195T54 194Q158 161 330 221Z" />
    </g>
  )
}

export function Emmaus() {
  return (
    <g fill="currentColor">
      <path d="M-159 185H158L146 197H-149ZM-103 195H-91V226H-103ZM91 195H103V226H91Z" />
      <path
        fill="#ffda92"
        d="M-96 174Q-90 135-40 133L-28 146L-41 156L-34 176ZM-26 134Q25 135 30 174L-23 176L-30 159L-17 148Z"
      />
      <path fill="#e78352" d="M-77 159Q-76 143-63 139ZM-57 155Q-56 140-45 137ZM1 138Q14 145 15 160Z" />
      <path d="M-115 172Q-29 179 46 172L28 185H-96ZM44 111H102Q98 149 77 152V176L96 184H50L69 176V152Q47 147 44 111Z" />
      <ellipse fill="#ffce9d" cx="73" cy="111" rx="29" ry="4" />
      <ellipse fill="#992e53" cx="73" cy="112" rx="25" ry="2.5" />
      <g fill="none" stroke="#fff3b6" strokeWidth="3" strokeLinecap="round">
        <path d="M-35 109V79M-56 114L-71 86M-71 123L-97 107M-13 114L2 86M3 123L23 109" />
      </g>
    </g>
  )
}

const scenes = {
  watch: PocketTime,
  garden: Garden,
  tea: UpstairsSea,
  bell: LowWater,
  bus: NightBus,
  dawn: Dawn,
  linen: Linen,
  ark: Ark,
  crossing: Crossing,
  shepherd: Shepherd,
  storm: Storm,
  emmaus: Emmaus,
}

// A week can also borrow a whole scene, such as the train or sealed letter.
export const weekArt: { sky: number; subject?: keyof typeof scenes }[] = [
  { sky: 2 },
  { sky: 1 },
  { sky: 5, subject: 'watch' },
  { sky: 1, subject: 'garden' },
  { sky: 4, subject: 'tea' },
  { sky: 0 },
  { sky: 5, subject: 'bell' },
  { sky: 4, subject: 'bus' },
]

export function ChapterArt({
  chapter,
  subject,
  backdrop = false,
  children,
}: {
  chapter: number
  subject?: keyof typeof scenes
  backdrop?: boolean
  children?: ReactNode
}) {
  const [top, mid, sunset, edge, sun, sea, ink] = skies[chapter]
  const Subject = subject ? scenes[subject] : subjects[chapter]
  const [sx, sy, radius] = backdrop
    ? [-116, 151, chapter === 4 ? 0 : 22]
    : subject === 'dawn'
      ? [0, 185, 57]
      : subject === 'crossing'
        ? [0, 155, 45]
        : subject === 'shepherd'
          ? [84, 138, 42]
          : subject === 'garden'
            ? [105, 127, 48]
            : suns[chapter]
  return (
    <div aria-hidden="true" className="panorama">
      <svg viewBox="-1200 0 2400 300" width="2400" height="300">
        <defs>
          <linearGradient id={'chapter-sky-' + chapter} x2="0" y2="1">
            <stop stopColor={top} />
            <stop offset=".52" stopColor={mid} />
            <stop offset=".88" stopColor={sunset} />
            <stop offset="1" stopColor={edge} />
          </linearGradient>
          <linearGradient id={'chapter-ridge-' + chapter} x2="0" y2="1">
            <stop stopColor={mid} />
            <stop offset="1" stopColor={`color-mix(in srgb, ${mid} 82%, ${sunset})`} />
          </linearGradient>
          <linearGradient id={'chapter-sea-' + chapter} x2="0" y2="1">
            <stop stopColor={sea} />
            <stop offset=".86" stopColor={ink} />
          </linearGradient>

          <linearGradient id="paper" x2=".2" y2="1">
            <stop stopColor="#fff9c5" />
            <stop offset="1" stopColor="#ffc99c" />
          </linearGradient>
          <linearGradient id="window-sky" x2="0" y2="1">
            <stop stopColor="#191c85" />
            <stop offset=".45" stopColor="#40cfff" />
            <stop offset="1" stopColor="#ff9ed5" />
          </linearGradient>
          <radialGradient id="warm-light">
            <stop stopColor="#fff9db" />
            <stop offset="1" stopColor="#ffc488" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={'chapter-halo-' + chapter}>
            <stop stopColor={sun} />
            <stop offset="1" stopColor={sun} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={'chapter-shade-' + chapter} x2="0" y2="1">
            <stop stopColor={ink} stopOpacity="0" />
            <stop offset="1" stopColor={ink} />
          </linearGradient>
        </defs>
        <path d="M-3200 0H3200V201H-3200Z" fill={'url(#chapter-sky-' + chapter + ')'} />
        <g fill="#fff" className="chapter-stars">
          {stars.map(({ x, y, r }, i) => (
            <circle cx={x} cy={y} key={i} r={r} opacity={0.94 - y / 200} />
          ))}
          <Spark x={-285} y={59} />
          <Spark x={backdrop ? -106 : -57} y={58} size={0.65} />
          <Spark x={135} y={94} />
          <Spark x={327} y={103} size={1.4} />
        </g>
        <g className="chapter-sun">
          <circle cx={sx} cy={sy} r={radius * 2.4} fill={'url(#chapter-halo-' + chapter + ')'} opacity=".45" />
          <circle cx={sx} cy={sy} r={radius} fill={sun} />
        </g>
        <g fill={sun} opacity=".27" className="chapter-clouds">
          <path d="M-505 96H-165L-294 92H-411ZM89 125H499L350 121H222ZM-365 156H-48L-150 152H-233Z" />
          <path d="M-420 110H-216L-271 108H-342ZM102 134H212L188 132H143ZM119 76H310L231 74Z" />
        </g>
        {chapter !== 4 && !subject && (
          <g
            stroke={ink}
            fill="none"
            strokeLinecap="round"
            strokeWidth="2.3"
            className="chapter-birds"
            transform={backdrop ? 'translate(15 54)' : chapter === 3 ? 'translate(49 4)' : undefined}>
            <path d="M78 104q7-3 13 2 3-8 13-9M117 112q6-1 10 3 3-6 9-6" />
            {!backdrop && <path d="M-219 116q7-1 12 4 6-7 14-5" />}
          </g>
        )}
        <path
          d="M-3200 200V118L-700 94-534 146-433 97-382 132-272 85-193 160-156 139-51 190 102 175 186 119 256 139 416 64 590 137 990 87 3200 117V200Z"
          fill={'url(#chapter-ridge-' + chapter + ')'}
        />
        <path
          d="M-3200 200V104L-544 149-423 122-360 153-289 126-176 174-97 182-50 201 140 195 256 143 292 167 406 106 507 159 707 110 3200 174V201Z"
          fill={sea}
        />
        <path d="M-3200 198V300H3200V198Z" fill={'url(#chapter-sea-' + chapter + ')'} />
        {backdrop && (
          <g stroke={edge} strokeWidth="1.4" strokeLinecap="round" className="chapter-ripples">
            {[0, 1, 2].map(band => {
              const lines = Array.from({ length: 26 }, (_, i) => {
                const x = ((i * 197 + band * 119) % 940) - 470
                const y = 203 + ((i * 31 + band * 14) % 48)
                return `M${x} ${y}h${5 + ((i * 7) % 22)}`
              })
              return <path key={band} d={lines.join('')} />
            })}
          </g>
        )}
        <g fill={edge} className="chapter-reflection">
          {Array.from({ length: 50 }, (_, i) => {
            const k = i / 50
            return (
              <rect
                key={i}
                x={sx + Math.sin(i * 13.5) * (radius + 2) * (1 - k) - (i % 9) * 5}
                y={198 + k * 68}
                height={1 + (i % 3) * 0.6}
                width={2 + (i % 9) * 10}
                opacity={0.72 - k * 0.69}
              />
            )
          })}
        </g>
        <path
          d="M-3200 142-648 178-520 161-392 176-283 151-123 200-340 213-3200 249ZM3200 102 711 159 460 130 275 165 145 199 436 215 3200 246Z"
          fill={ink}
          opacity=".87"
        />
        {chapter === 1 && !subject && (
          <g fill={ink}>
            {[
              -387, -355, -336, -314, -301, -274, -249, -215, -193, 205, 224, 236, 265, 274, 297, 312, 320, 342, 360,
              386,
            ].map((x, i) => (
              <path
                key={x}
                transform={`translate(${x},176) scale(${0.5 + ((i * 1235) % 11) * 0.13})`}
                d="M0-70 -10-47 -5-48 -15-31 -8-32 -18-12 -12-13 -21 0H21L12-13 18-12 8-32 15-31 5-48 10-47Z"
              />
            ))}
          </g>
        )}
        {chapter === 3 && !subject && (
          <g transform="translate(-183, 127)">
            <path d="M-9 67-4 7H4L10 69Z M-9 6H9L0-2Z" fill={ink} />
            <path d="M-5 9H5V15H-5Z" fill={sun} />
            <path d="M-5 11-135 1V26L-5 14Z" fill={sun} opacity=".28" />
          </g>
        )}
        {chapter === 4 && !subject && (
          <g
            className="chapter-planet"
            transform={backdrop ? 'translate(-116 158) rotate(-26)' : 'translate(-128,107) rotate(-26)'}>
            <circle r="26" fill="#d5beff" opacity=".84" />
            <ellipse rx="45" ry="7" stroke="#ffe7ef" strokeWidth="3.5" fill="none" />
            <path d="M-24-4A24 24 0 0 1 23-4Z" fill="#d5beff" />
          </g>
        )}
        <g color={ink} className={subject ? 'book-art' : undefined}>
          {backdrop ? null : (children ?? <Subject />)}
        </g>
        <path d="M-3200 189H3200V300H-3200Z" fill={'url(#chapter-shade-' + chapter + ')'} />
      </svg>
    </div>
  )
}

export const chapterInks = skies.map(colors => colors[6])
