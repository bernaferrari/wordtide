import { FoldedPaper } from './ChapterEnding'
import { story } from './game/levels'
import './last-letters.css'

// Read the messages directly from the brothers' two original letters.
// Keep the typesetting intentional, even when the surrounding line changes.
const notes = [story[4], story[9]].map(({ line }, i) => ({
  message: line.match(/“([^”]+)”/)?.[1] ?? line,
  wrap: i === 0 ? 4 : 3,
}))
const next = story.length - 1
const finale = story[next]
const origins = finale.start.map(({ x, vertical }, i) => {
  const middle = x + (vertical ? 0 : (finale.words[i].length - 1) / 2)
  return middle <= 4 ? 0 : 1
})

// The torn edges share a contour, so they match when the page first appears.
const tear = 'v6l-2 4 3 7 -1 8 2 2 -4 11 3 7 -2 5 1 9 2 3 -4 8 1 7 3 4 -2 7 2 5 -2 7'
function Mark({ first }: { first: boolean }) {
  return first ? (
    <>
      <path d="M73 23C95 16 105 42 125 28S114 11 119 21 158 30 184 20" />
      <path d="M68 4L84 12 73 29 59 15Z" fill="#e04756" stroke="none" />
      <path d="M68 4L84 12 70 14Z" fill="#ffad63" stroke="none" />
      <path d="M68 4L73 29M59 15L84 12" stroke="#fff3cf" />
      <path d="M73 29Q72 35 61 34" />
    </>
  ) : (
    <>
      <path d="M-4 20C24 10 31 32 45 21S29 14 45 24 72 15 97 18" />
      <g transform="translate(100 19) rotate(22)">
        <path fill="#778fc8" d="M-10-10H10V10H-10Z" />
        <path fill="#ffe2a2" d="M-13-12H13V-9H-13ZM-13 9H13V12H-13Z" />
        <path stroke="#f5f8ff" strokeWidth="2" d="M-10-6H10M-10-3H10M-10 0H10M-10 3H10M-10 6H10" />
        <path d="M-10-7L10 7" stroke="#fff" strokeWidth="1.5" />
      </g>
    </>
  )
}

function Paper({ i, distant = false }: { i: number; distant?: boolean }) {
  const { message, wrap } = notes[i]
  const words = message.split(' ')
  return (
    <>
      <defs>
        <clipPath id={'page-' + i}>
          <path d={'M' + (i ? 2 : 178) + ' 0' + tear + (i ? 'H180V0Z' : 'H0V0Z')} />
        </clipPath>
        <linearGradient id={'wash-' + i} x2=".23" y2="1">
          <stop stopColor="#ccefff" />
          <stop offset=".7" stopColor="#a6d7ff" />
          <stop offset="1" stopColor="#9acaf8" />
        </linearGradient>
      </defs>
      <g className="letter-sheet">
        <g clipPath={'url(#page-' + i + ')'}>
          <rect width="180" height="100" fill={'url(#wash-' + i + ')'} />
          <path fill="#fff" opacity=".16" d="M0 100L90 0H0ZM180 100L90 0H180Z" />
          <path fill="#347ebf" opacity=".08" d="M90 0L103 100H90Z" />
          <path stroke="#fff" opacity=".64" d="M0 0H180M90 0V100" />
          <g className="letter-ink">
            <g
              fill="none"
              stroke="#42609a"
              strokeWidth={distant ? 2.4 : 1.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              transform={distant ? 'translate(-26 0) scale(1.32)' : undefined}>
              <Mark first={i === 0} />
            </g>
            {distant ? (
              <path
                d="M27 59q7-6 12-1t11 0l5-5 5 6 11-2m12 2q11-8 18-1t18-2l5 3 19-3M34 78l11-4 6 3 5-5 9 5 14-3m10 1 12-3 6 4 7-5 6 5 13-4"
                fill="none"
                stroke="#46619c"
                strokeWidth="4"
                strokeLinecap="round"
              />
            ) : (
              <text x="90" y="58" textAnchor="middle" fill="#1b3666">
                {words.slice(0, wrap).join(' ')}
                <tspan x="90" y="81" textLength="151" lengthAdjust="spacingAndGlyphs">
                  {words.slice(wrap).join(' ')}
                </tspan>
              </text>
            )}
          </g>
        </g>
      </g>
    </>
  )
}

// Each brother receives a different half. Far out on the water, the ink
// is only a few pencil strokes. The two halves meet again in Our Turn.
export function DriftingLetter({ x, letter }: { x: number; letter: 'kite' | 'spool' }) {
  const kite = letter === 'kite'
  return (
    <g transform={`translate(${x} 198)`} data-letter={letter}>
      <path d="M-61 28H49L38 31H-68ZM-41 39H33L19 42H-36ZM-11 49H48L35 51H-8Z" fill="#d0f0ff" opacity=".42" />
      <g className="skiff">
        <g transform={`rotate(${kite ? -11 : 9}) scale(.55 .47) translate(-90 -50)`}>
          <Paper i={kite ? 0 : 1} distant />
        </g>
      </g>
    </g>
  )
}

export function LastLetters() {
  return (
    <div className="last-letters" data-next={next} data-origins={origins.join('')}>
      {notes.map(({ message }, i) => (
        <div className="paper-half" key={i}>
          <svg viewBox="0 0 180 100" role="img" aria-label={message}>
            <Paper i={i} />
            <g transform="translate(90 90) scale(2.5)">
              <g className="letter-boat">
                <FoldedPaper />
                <path className="paper-wake" fill="#bde5ff" d="M-27 3H24L15 5H-30ZM-14 9H30L16 11H-20Z" />
              </g>
            </g>
          </svg>
        </div>
      ))}
    </div>
  )
}
