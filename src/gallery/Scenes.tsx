import { chapters } from './journey'
import { Emblem } from './Emblem'
import { ChapterArt } from '../ChapterArt'

function Glints() {
  return (
    <g fill="#fffce3" className="cg-glints">
      {[
        [85, 122, 1],
        [-73, 139, 0.62],
        [48, 84, 0.55],
        [-39, 91, 0.8],
        [117, 163, 0.54],
        [-101, 178, 0.7],
        [58, 190, 0.65],
      ].map(([x, y, k], i) => (
        <path key={i} transform={`translate(${x} ${y}) scale(${k})`} d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12" />
      ))}
    </g>
  )
}

// The paper hull rests on the same waterline as the chapter illustrations.
export function PaperBoat({ miniature = false }: { miniature?: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id="cg-sail" x2=".6" y2="1">
          <stop stopColor="#fffde7" />
          <stop offset="1" stopColor="#ffcb99" />
        </linearGradient>
        <linearGradient id="cg-hull">
          <stop stopColor="#ff906f" />
          <stop offset="1" stopColor="#ff497b" />
        </linearGradient>
      </defs>
      <ellipse cy="212" rx="95" ry="5" fill="#2e1859" opacity=".6" />
      <g className="cg-floating-art">
        <path fill="#bb3662" d="M-95 157L-5 180L94 151L3 202Z" />
        <path d="M-62 194L8 100L65 184L0 208Z" fill="url(#cg-sail)" />
        <path d="M8 100L-11 194L-62 194Z" fill="#ffa887" />
        <path fill="#f37071" d="M-95 157L4 197L51 211L-50 211Z" />
        <path fill="url(#cg-hull)" d="M94 151L51 211H-50Z" />
        <path d="M-50 211L94 151L9 194Z" fill="#fff2bb" />
        <path d="M-95 157L-50 211L-59 187Z" fill="#ffb17e" />
        <path d="M-95 157L-11 193L-16 197Z" fill="#ffeabc" />
        {!miniature && (
          <g fill="#fff8d9" fontFamily="Outfit" fontWeight="500" textAnchor="middle">
            <text transform="translate(21 166) rotate(-9)" fontSize="32" fill="#ba4667">
              A
            </text>
            <text transform="translate(-28 122) rotate(-21)" fontSize="19">
              B
            </text>
            <text transform="translate(42 112) rotate(23)" fontSize="16">
              C
            </text>
          </g>
        )}
      </g>
      <path d="M-84 214H63M-43 220H39M-24 226H15" stroke="#ffad98" opacity=".7" strokeWidth="2" strokeLinecap="round" />
      {!miniature && <Glints />}
    </>
  )
}

export function Seascape({ garden, chapter }: { garden: boolean; chapter: number }) {
  if (garden) return <ChapterArt chapter={1} subject="garden" />
  if (chapter > 0)
    return (
      <ChapterArt chapter={chapters[chapter].sky}>
        <ellipse cy="216" rx="64" ry="4" fill="#fff2d766" />
        <path d="M-58 223H47M-32 229H38" stroke="#fff2cd80" strokeWidth="2" />
        <g className="cg-floating-art">
          <g transform="translate(-67 78)">
            <Emblem chapter={chapter} />
          </g>
        </g>
        <Glints />
      </ChapterArt>
    )
  return (
    <ChapterArt chapter={0}>
      <PaperBoat />
    </ChapterArt>
  )
}
