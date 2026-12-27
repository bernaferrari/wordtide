import { memo, type CSSProperties } from 'react'
import { DriftingLetter } from './LastLetters'
import { PassageEnding, type Subject } from './PassageEnding'
import { skies } from './ChapterArt'
import { ChapterEnding, PaperBoat } from './ChapterEnding'
import type { LightPulse } from './refractionGL'
import './victory.css'

// A fixed star field keeps the sky still when the dialog opens or resizes.
const stars = Array.from({ length: 132 }, (_, i) => {
  const x = (i * 61.8034) % 100
  const y = (i * i * 13.413 + 5) % 83
  const middle = x > 19 && x < 81 && y > 21
  return (
    <circle
      key={i}
      cx={x + '%'}
      cy={y + '%'}
      r={0.54 + (i % 8) * 0.112}
      opacity={middle ? 0.12 : 0.37 + (i % 6) * 0.11}
    />
  )
})

function NorthernLights() {
  return (
    <svg className="aurora" viewBox="0 0 1000 320" preserveAspectRatio="none">
      <defs>
        <linearGradient id="curtain" x2=".14" y2="1">
          <stop stopColor="var(--ray)" stopOpacity="0" />
          <stop offset=".63" stopColor="var(--ray)" stopOpacity=".33" />
          <stop offset="1" stopColor="#8bfff2" />
        </linearGradient>
        <linearGradient id="sheen" x2="1" y2=".25">
          <stop stopColor="var(--dawn)" />
          <stop offset=".4" stopColor="#9666ff" stopOpacity=".33" />
          <stop offset=".66" stopColor="#835dff" stopOpacity=".17" />
          <stop offset="1" stopColor="var(--ray)" />
        </linearGradient>
      </defs>
      <path fill="url(#sheen)" opacity=".32" d="M0 260Q98 55 338 93T787 0H0Z" />
      <path fill="url(#sheen)" opacity=".5" d="M0 205C240-93 529 236 935-30H0Z" />
      <path fill="url(#curtain)" opacity=".56" d="M113 0C417 170 718-61 1000 245V0Z" />
      <path fill="url(#curtain)" opacity=".3" d="M226 0C440 148 777 34 1000 288V0Z" />
      <path fill="url(#sheen)" opacity=".44" d="M0 181Q112 36 415 63T916 0H0Z" />
    </svg>
  )
}

// The sun travels across the inlet over eight puzzles. Keep the disc, boat
// and their reflections near the center so they survive the portrait crop.
function Inlet({ chapter, stage, ending, chapterEnd, letter, subject }: Props) {
  const [, mid, dawn, edge, sun, sea, ink] = skies[chapter]
  const phase = (stage % 8) / 7
  const x =
      subject === 'dawn'
        ? 0
        : subject === 'ark'
          ? -68
          : chapterEnd
            ? [-10, 72, 138, 6, -99, 89][chapter]
            : (phase - 0.5) * 218,
    y = 148 - 30 * Math.sin(phase * Math.PI)
  const boat = x > 0 ? -104 : 104
  return (
    <svg className="inlet" data-finale={chapterEnd ? chapter + 1 : undefined} viewBox="-1200 0 2400 260">
      <defs>
        <linearGradient id="tide-light" x2="0" y2="1">
          <stop stopColor={mid} stopOpacity="0" />
          <stop offset=".45" stopColor={mid} />
          <stop offset=".82" stopColor={dawn} />
          <stop offset="1" stopColor={edge} />
        </linearGradient>
        <radialGradient id="tide-halo">
          <stop stopColor={sun} />
          <stop offset="1" stopColor={edge} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tide-water" x2="0" y2="1">
          <stop stopColor={dawn} />
          <stop offset=".25" stopColor={sea} />
          <stop offset="1" stopColor={ink} />
        </linearGradient>
      </defs>
      <path fill="url(#tide-light)" d="M-3600 0H3600V170H-3600Z" />
      <g className="rising-sun">
        <circle cx={x} cy={y} r="146" fill="url(#tide-halo)" opacity=".77" />
        <circle cx={x} cy={y} r="42" fill={sun} />
      </g>
      <path
        fill={sun}
        opacity=".32"
        d="M-676 79H-290L-399 76H-540ZM-296 135H-24L-98 132H-254ZM48 104H327L182 100H126ZM394 82H915L615 77H531Z"
      />
      <path
        fill={mid}
        opacity=".66"
        d="M-3600 86-778 127-560 55-503 91-424 50-344 89-305 70-166 152-106 163 8 166 116 156 203 92 241 113 349 64 481 124 583 77 682 98 850 56 3600 123V169H-3600Z"
      />
      <path
        fill={sea}
        d="M-3600 126-677 79-479 135-348 90-262 126-227 111-138 160-53 168 61 167 248 128 270 137 382 77 479 97 522 74 683 117 3600 91V170H-3600Z"
      />
      <path fill="url(#tide-water)" d="M-3600 168H3600V260H-3600Z" />
      <g fill={sun}>
        {Array.from({ length: 44 }, (_, i) => {
          const width = 8 + ((i * 43) % 67),
            k = i / 44
          return (
            <rect
              key={i}
              className="glitter"
              x={x - width / 2 + Math.sin(i * 11) * (25 + k * 21)}
              width={width}
              y={169 + k * 82}
              height={1 + (i % 3) * 0.66}
              opacity={0.9 - k * 0.82}
            />
          )
        })}
      </g>
      <path
        fill={ink}
        d="M-3600 52-719 121-560 98-477 128-389 119-253 154-211 156-143 169-375 187-505 183-748 230-3600 237ZM3600 84 714 107 603 133 431 110 280 137 216 161 166 170 356 185 606 189 798 234 3600 260Z"
      />
      {subject ? (
        <PassageEnding subject={subject} ink={ink} />
      ) : chapterEnd ? (
        <ChapterEnding chapter={chapter} />
      ) : ending ? (
        <>
          <PaperBoat x={-97} y={182} scale={0.73} />
          <PaperBoat x={-14} y={210} scale={1.06} />
        </>
      ) : letter ? (
        <DriftingLetter x={boat} letter={letter} />
      ) : (
        <g transform={`translate(${boat} 182)`}>
          <path fill={edge} d="M-30 0H22L12 2H-40ZM-9 6H31L17 7H-23Z" opacity=".54" />
          <g className="skiff">
            <path fill={sun} d="M-3-46V-9H-21Z" />
            <path fill={edge} d="M0-36Q15-22 17-9H0Z" />
            <path fill={ink} d="M-25-6H23L14 0H-17Z" />
          </g>
        </g>
      )}
    </svg>
  )
}

type Props = {
  chapter: number
  stage: number
  ending?: boolean
  chapterEnd?: boolean
  letter?: 'kite' | 'spool'
  subject?: Subject
}

export const VictorySky = memo(function VictorySky({ chapter, stage, ending, chapterEnd, letter, subject }: Props) {
  const [top, mid, dawn, , , , ink] = skies[chapter]
  return (
    <div
      className="victory-sky"
      aria-hidden="true"
      style={
        {
          '--night': top,
          '--deep': ink,
          '--dawn': dawn,
          '--haze': mid,
          '--ray': ['#3ca7ff', '#37f6c7', '#fc66a5', '#4baffe', '#54c0ff', '#ff7c63'][chapter],
        } as CSSProperties
      }>
      <div className="twilight">
        <NorthernLights />
        <svg className="starlight" fill="#fffcf5">
          {stars}
        </svg>
        {[
          [7, 28],
          [13, 59],
          [26, 17],
          [73, 8],
          [91, 38],
          [84, 71],
          [42, 6],
        ].map(([left, top], i) => (
          <i
            key={i}
            className="north-star"
            style={{ left: left + '%', top: top + '%', animationDelay: -i * 0.68 + 's' }}
          />
        ))}
        <Inlet
          chapter={chapter}
          stage={stage}
          ending={ending}
          subject={subject}
          chapterEnd={chapterEnd}
          letter={letter}
        />
      </div>
    </div>
  )
})

export const Starburst = memo(function Starburst({ pulse }: { pulse: LightPulse }) {
  const count = pulse.win ? 20 : 7
  return (
    <div
      className={'starburst' + (pulse.win ? ' finale' : '')}
      aria-hidden="true"
      style={{ left: pulse.x * 100 + '%', top: pulse.y * 100 + '%' }}>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i * Math.PI * 2) / count + 0.13
        const distance = pulse.win ? 25 + ((i * 17) % 27) : 12 + ((i * 7) % 10)
        return (
          <i
            key={i}
            style={
              {
                '--dx': Math.cos(angle) * distance + 'vmin',
                '--dy': Math.sin(angle) * distance + 'vmin',
                animationDelay: (i % 4) * 32 + 'ms',
              } as CSSProperties
            }
          />
        )
      })}
    </div>
  )
})
