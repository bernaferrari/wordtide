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
function PaperBoat() {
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
      </g>
      <path d="M-84 214H63M-43 220H39M-24 226H15" stroke="#ffad98" opacity=".7" strokeWidth="2" strokeLinecap="round" />
      <Glints />
    </>
  )
}

function Crystal() {
  return (
    <>
      <defs>
        <linearGradient id="cg-prism" x2=".9" y2=".5">
          <stop stopColor="#ffcf87" />
          <stop offset=".46" stopColor="#ff6aba" />
          <stop offset="1" stopColor="#796afe" />
        </linearGradient>
      </defs>
      <ellipse cy="210" rx="65" ry="5" fill="#85ffed" opacity=".3" />
      <ellipse cy="210" rx="34" ry="2" fill="#fff" />
      <g className="cg-floating-art">
        <path fill="#987bfa" d="M-71 124L-38 87H39L71 124L0 200Z" />
        <path fill="url(#cg-prism)" d="M-71 124H71L0 200Z" />
        <path fill="#84f7ff" d="M-71 124L-38 87L-26 124Z" />
        <path fill="#d2fff7" d="M-38 87H39L0 122Z" />
        <path fill="#fff6a0" d="M-26 124L0 88L26 124Z" />
        <path fill="#ffd2cb" d="M39 87L71 124H26Z" />
        <path fill="#fff8e0" d="M-26 124L0 200L26 124Z" opacity=".6" />
        <path
          d="M-71 124H71L39 87H-38L-71 124L0 200L71 124M-38 87L-26 124L0 88L26 124L39 87M-26 124L0 200L26 124"
          fill="none"
          stroke="#fff"
          strokeLinejoin="round"
          strokeWidth="1.5"
          opacity=".8"
        />
      </g>
      <Glints />
    </>
  )
}

export function Seascape({ glass, garden }: { glass: boolean; garden: boolean }) {
  if (garden) return <ChapterArt chapter={1} subject="garden" />
  return <ChapterArt chapter={glass ? 1 : 0}>{glass ? <Crystal /> : <PaperBoat />}</ChapterArt>
}
