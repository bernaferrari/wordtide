import './chapter-ending.css'

// The very same creases appear on the folded notes and in the inlet.
export function FoldedPaper() {
  return (
    <>
      <path fill="#6f91d2" d="M-36-19L0-6L36-19L17-1H-17Z" />
      <g className="paper-peak">
        <path fill="#bde5ff" d="M-17-7L0-31L16-7Z" />
        <path fill="#8caff2" d="M0-31L16-7H3Z" />
      </g>
      <path className="paper-port" fill="#e7f3ff" d="M-36-19L17-1H-17Z" />
      <g className="paper-starboard">
        <path fill="#a6d4ff" d="M36-19L17-1H-17Z" />
        <path fill="#fff4d9" d="M36-19L-17-1L-12-1Z" />
      </g>
    </>
  )
}

export function PaperBoat({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="paper-drift">
        <path fill="#c3ddff" opacity=".5" d="M-27 3H24L15 5H-30ZM-14 9H30L16 11H-20Z" />
        <g className="skiff">
          <FoldedPaper />
        </g>
      </g>
    </g>
  )
}

// The inlet's horizon is at y=168. Its central 420 units are kept in frame
// on phones. At a chapter break the scenery tells the last line of the page.
const pine = 'M0 0L-1-9H-10L-4-21H-8L-3-33H-6L0-49 6-33H3L8-21H4L10-9H1L1 0Z'

function Trees({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill="var(--deep)">
      <path d={pine} transform="translate(-17 0) scale(.7)" />
      <path d={pine} transform="scale(1.22)" />
      <path d={pine} transform="translate(13 2) scale(.88)" />
    </g>
  )
}

function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path className="signal-star" fill="#fffce7" d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12" />
    </g>
  )
}

function Cottage({ reply = false }: { reply?: boolean }) {
  return (
    <g transform={reply ? 'translate(122 131) scale(-1 1)' : 'translate(-122 131)'}>
      <path d="M-46 19V-9L-32-23H-6L12-5V19Z" fill="#592959" />
      <path d="M-23 19V-6L-5-23 14-6V19Z" fill="#a84968" />
      <path d="M-50-5L-33-25H-5L-23-5ZM-41-13V-33H-34V-18Z" fill="var(--deep)" />
      <path d="M-26-5L-6-25 16-5" fill="none" stroke="#ffbe91" strokeWidth="2.6" />
      <path d="M-42 1H-37V10H-42ZM-33 1H-28V10H-33ZM-13 17V2H-7V17" fill="#382047" />
      <g className={reply ? 'signal-reply' : undefined}>
        <circle r="35" fill="url(#lantern)" />
        <path d="M-5-6H5V6H-5Z" fill="#fff7ae" />
        <path d="M-5 0H5M0-6V6" stroke="#e28054" />
      </g>
    </g>
  )
}

// A light crosses the water. The other window answers before it goes out.
function OneRing() {
  const arc = 'M-122 131Q0-36 122 131'
  return (
    <>
      <Cottage />
      <Cottage reply />
      <Trees x={-182} y={148} scale={1.2} />
      <Trees x={173} y={155} scale={0.8} />
      <path
        d="M-410 154-219 136-160 146-108 144-79 160-37 180-126 194-209 189-475 180ZM440 184 223 134 166 150 101 145 87 154 49 166 67 171 39 182 230 201 460 177Z"
        fill="var(--deep)"
      />
      <path
        d="M-135 146-108 144-79 160-37 180-72 177-88 164ZM101 145 87 154 49 166 70 164 92 156Z"
        fill="#fa7c78"
        opacity=".7"
      />
      <path d={arc} stroke="#fff0c0" opacity=".5" fill="none" strokeWidth="1.35" strokeDasharray="2 5" />
      <g className="signal-crossing" style={{ offsetPath: `path("${arc}")` }}>
        <circle r="30" fill="url(#lantern)" />
        <Spark x={0} y={0} />
      </g>
      <path
        className="signal-rings"
        d="M137 119Q147 131 137 143M143 113Q159 131 143 149"
        fill="none"
        stroke="#fff6bf"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  )
}

function LastTrain() {
  return (
    <>
      <path
        fill="var(--deep)"
        fillRule="evenodd"
        d="M-450 141H450V194H-450Z M-173 194V189a34 34 0 0 1 68 0V194Z M-86 194V189a34 34 0 0 1 68 0V194Z M1 194V189a34 34 0 0 1 68 0V194Z M88 194V189a34 34 0 0 1 68 0V194Z"
      />
      <path
        d="M-220 144H200M-113 184Q-112 155-143 151M-26 184Q-25 155-56 151M61 184Q62 155 31 151M148 184Q149 155 118 151"
        fill="none"
        stroke="#749aba"
        strokeWidth="2"
        opacity=".55"
      />
      <path
        d="M-118 196H-92M-33 196H-7M55 196H85M-16 202H12M113 200H151"
        stroke="var(--deep)"
        strokeWidth="2"
        fill="none"
      />
      <g className="homeward-train">
        {[-185, -111, -37, 37].map((x, i) => (
          <g key={x} transform={`translate(${x} 107)`}>
            <path d="M0 28V6Q0 0 7 0H64Q71 0 71 6V28Z" fill="#143356" />
            <path d="M0 20H71V25H0Z" fill="#ef604b" />
            <path d="M0 4Q1 0 7 0H65Q70 0 71 4Z" fill="#cfffed" />
            <rect y="28" width="74" height="4" fill="var(--deep)" />
            {[6, 18, 30, 42, 54].map(k => (
              <rect
                key={k}
                x={k}
                y="7"
                width="9"
                height="10"
                rx="1.4"
                fill={(k + i) % 5 === 0 ? '#f69b61' : '#fff6ac'}
              />
            ))}
          </g>
        ))}
        <path d="M110 139V107H123Q131 107 147 132V139Z" fill="#133756" />
        <path d="M121 113H130L136 123H121Z" fill="#fff6ac" />
        <path d="M110 127H142L147 133H110Z" fill="#ef604b" />
        <path d="M145 129L260 96V149L145 133Z" fill="url(#train-beam)" />
        <circle cx="145" cy="131" r="24" fill="url(#lantern)" />
        <circle cx="145" cy="131" r="3.2" fill="#fffddb" />
      </g>
      <Trees x={-165} y={180} scale={1.6} />
      <Trees x={192} y={168} scale={2} />
      <path
        fill="var(--deep)"
        d="M-750 116-322 137-241 132-185 166-155 178-127 201-190 211-810 181ZM650 123 230 121 200 156 154 172 132 189 167 197 540 180Z"
      />
    </>
  )
}

function AtticWindow() {
  return (
    <>
      <path
        fill="var(--deep)"
        d="M-3600 205-200 158-178 173-142 143-91 184 118 161 174 132 216 167 350 137 3600 205V260H-3600Z"
      />
      <path fill="#401535" d="M-155 260V168L-3 39 151 168V260Z" />
      <path fill="#321333" d="M-98 128V65H-79V129M-103 65H-74V74H-103ZM-197 189-3 29 192 189Z" />
      <path fill="#652344" d="M-165 187-3 47 162 187V260H-165Z" />
      <path d="M-194 190-3 29 191 190" fill="none" stroke="#feae6a" strokeWidth="4" />
      <circle r="137" cy="151" fill="url(#lantern)" opacity=".65" />
      <circle r="65" cy="150" fill="url(#attic-glow)" stroke="var(--deep)" strokeWidth="8" />
      <path d="M-64 131H64M-4 85V205M-45 104L-4 131 43 104" stroke="#561e34" strokeWidth="4" fill="none" />
      <path
        d="M-56 195Q-54 174-40 169L-39 166C-50 154-42 141-32 143S-21 158-26 163V168Q-15 172-13 181L-8 201ZM10 201Q9 175 17 168L24 164 23 160C13 152 17 137 28 136S42 151 37 159L38 163Q52 169 54 189L41 211Z"
        fill="#421637"
      />
      <g transform="translate(-5 130) rotate(-18) scale(.56)">
        <path d="M0-54-36-15-21 20-18 15-15 26-12 28 0 57 34-15Z" fill="#db254c" />
        <path d="M0-54 34-15H0Z" fill="#ff9261" />
        <path d="M0-54V57M-36-15H34" stroke="#ffdd87" strokeWidth="2.4" />
      </g>
      <g className="attic-motes">
        <Spark x={-56} y={105} size={0.7} />
        <Spark x={37} y={124} size={0.5} />
        <Spark x={8} y={67} size={0.38} />
        <Spark x={-22} y={144} size={0.36} />
      </g>
      <path
        d="M-447 189-287 209-186 172-131 212-64 187H66L100 208 158 178 260 213 420 164V260H-447Z"
        fill="var(--deep)"
      />
      <path d="M-75 188H76" stroke="#ba4652" strokeWidth="5" />
    </>
  )
}

function Liftoff() {
  return (
    <>
      <path d="M-3600 176L-630 195Q-300 178-186 216T84 221T630 192L3600 198V260H-3600Z" fill="var(--deep)" />
      <path d="M-219 208Q-93 237-14 226T140 210" fill="none" stroke="#ffc699" strokeWidth="2" />
      <g className="red-kite">
        <path d="M-55 199Q61 185 85 68" stroke="#fff1d6" strokeWidth="1.35" fill="none" />
        <path d="M70 123C126 144 148 91 209 138" fill="none" stroke="#ffce99" strokeWidth="1.7" />
        <path d="M94 121 108 133 111 118 93 136ZM142 113 149 126 158 111 138 126Z" fill="#ff8760" />
        <path d="M97 17 39 57 70 123 133 81Z" fill="#ff5557" />
        <path d="M97 17 85 68 39 57Z" fill="#ffc879" />
        <path d="M70 123 85 68 133 81Z" fill="#d83c63" />
        <path d="M97 17 85 68 133 81Z" fill="#ff9962" />
        <path d="M97 17 85 68 70 123M39 57 85 68 133 81" stroke="#fff6dc" strokeWidth="1.5" fill="none" />
      </g>
      {[-116, -79].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i ? 212 : 217}) scale(${i ? 1 : 0.88})`} fill="var(--deep)">
          <circle cy="-33" r="5.5" />
          <path d="M-3-29 5-29 3-14 1-11-6-14Z" />
          <path
            d="M0-25-10-21-16-26M1-24 12-21 23-13M-2-14-10-6-21-10M-3-13 9-11 12 1"
            fill="none"
            stroke="var(--deep)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
          />
        </g>
      ))}
      {[-4, 20, 53, 98, 137, 179].map((x, i) => (
        <g key={x} className="sand-star" style={{ animationDelay: 0.64 + i * 0.11 + 's' }}>
          <Spark x={x} y={219 - 5 * i} size={i % 2 ? 0.64 : 0.44} />
        </g>
      ))}
    </>
  )
}

function TheDrop() {
  const thread = 'M5 118C7 178 85 116 90 154C96 194 9 203-13 187C-36 170 16 151 19 180S-63 220-69 234'
  return (
    <>
      <g className="sky-window">
        <circle r="107" cy="79" fill="url(#lantern)" opacity=".6" />
        <path d="M-44 119V66A44 44 0 0 1 44 66V119Z" fill="url(#attic-glow)" stroke="#fff9de" strokeWidth="4" />
        <path d="M-54 119V66A54 54 0 0 1 54 66V119" stroke="#fff7d2" strokeWidth="1.4" opacity=".7" fill="none" />
        <path d="M0 21V121M-44 65H44M-52 117H52" stroke="#fffbed" strokeWidth="5" />
        <path d="M-34 98H-10Q-10 116-22 116T-34 98ZM9 98H33Q33 116 21 116T9 98Z" fill="#97496b" />
        <path d="M-32 101Q-45 102-30 110M31 101Q44 102 29 110" stroke="#97496b" strokeWidth="3" fill="none" />
        <path d="M-21 93Q-16 88-21 83T-20 74M22 93Q27 88 22 83T23 74" stroke="#fff" fill="none" strokeWidth="2" />
      </g>
      <path d={thread} fill="none" stroke="#fff8ca" strokeWidth="2.5" />
      <g className="falling-thread" style={{ offsetPath: `path("${thread}")` }}>
        <circle r="18" fill="url(#lantern)" />
        <Spark x={0} y={0} size={1.16} />
      </g>
      <Spark x={-77} y={68} size={0.92} />
      <Spark x={89} y={107} size={0.55} />
      <Spark x={128} y={39} size={0.7} />
    </>
  )
}

function HomeWaters() {
  return (
    <>
      <g transform="translate(-111 0)">
        <path d="M-11 75H11L23 174H-23Z" fill="#ffdeb5" />
        <path d="M-13 92H13L15 110H-15ZM-18 132H18L20 151H-20Z" fill="#f45756" />
        <path d="M-11 76H-4L-9 174H-23Z" fill="#67265c" opacity=".58" />
        <path
          d="M-17 78H17V83H-17ZM-10 55H10V78H-10ZM-16 57L0 43 16 57ZM-1 46V37H1V46ZM-3 113H2V123H-3ZM-6 175V161A6 6 0 0 1 6 161V175Z"
          fill="var(--deep)"
        />
        <path d="M-16 78V71H16V78M-7 72V79M7 72V79" stroke="var(--deep)" strokeWidth="1.6" fill="none" />
        <path d="M-7 60H7V74H-7Z" fill="#ffc35a" />
        <g className="beacon-sweep">
          <path d="M0 65L262 10V84L0 69Z" fill="url(#train-beam)" />
          <circle cy="67" r="57" fill="url(#lantern)" />
        </g>
        <Spark x={0} y={67} size={1.15} />
        <path d="M-70 143H-43L-32 129-19 143V169H-70Z" fill="#f29474" />
        <path d="M-77 145L-63 129H-32L-46 145Z" fill="var(--deep)" />
        <path d="M-59 150H-53V159H-59ZM-36 150H-30V159H-36Z" fill="#ffe7a8" />
      </g>
      <path
        d="M-570 148-267 166-215 153-196 161-149 158-125 166-93 161-64 174-48 183-120 186-167 193-204 192-605 179Z"
        fill="var(--deep)"
      />
      <path d="M-169 200H-111M-128 194H-94M-108 205H-90M-160 213H-121" stroke="#ffb885" strokeWidth="1.4" />
      <g className="return-gulls" stroke="#833d62" strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path d="M5 91Q15 89 20 99Q24 90 34 89M44 79Q51 77 55 85Q59 76 66 77" />
      </g>
      <PaperBoat x={-13} y={192} scale={0.94} />
      <PaperBoat x={64} y={231} scale={1.3} />
    </>
  )
}

const scenes = [OneRing, LastTrain, AtticWindow, Liftoff, TheDrop, HomeWaters]

export function ChapterEnding({ chapter }: { chapter: number }) {
  const Scene = scenes[chapter]
  return (
    <g className="chapter-ending">
      <defs>
        <radialGradient id="lantern">
          <stop stopColor="#fffacb" />
          <stop offset=".42" stopColor="#ffbf69" stopOpacity=".43" />
          <stop offset="1" stopColor="#ff8b62" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="train-beam">
          <stop stopColor="#fff8ae" stopOpacity=".83" />
          <stop offset="1" stopColor="#fffbcc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="attic-glow" x2="0" y2="1">
          <stop stopColor="#ffb151" />
          <stop offset=".55" stopColor="#fff5a5" />
          <stop offset="1" stopColor="#ffa058" />
        </linearGradient>
      </defs>
      <Scene />
    </g>
  )
}
