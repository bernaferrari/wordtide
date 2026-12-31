// Each illustration appears in the chapter list, over the water, and
// beside the five lines that the player collects in their letter.
export function Emblem({ chapter }: { chapter: number }) {
  return (
    <svg width="134" height="134" viewBox="0 0 100 100" className="cg-emblem" aria-hidden="true">
      {chapter === 0 ? (
        <g>
          <path d="M25 82L41 51H59L75 82Q50 91 25 82" fill="#e9446d" />
          {[-3, -2, -1, 0, 1, 2, 3].map(i => (
            <g key={i} transform={`rotate(${i * 19} 50 74)`}>
              <path
                d="M50 76L39 27Q39 14 50 14Q61 14 61 27Z"
                fill={['#ff7069', '#ff9e7a', '#ffb98a', '#ffe09e'][3 - Math.abs(i)]}
              />
              <path d="M50 76L50 14Q61 14 61 27Z" fill="#ef425f" opacity=".32" />
            </g>
          ))}
          <circle cx="50" cy="70" r="10" fill="#fff5cd" />
          <circle cx="47" cy="67" r="4" fill="white" />
        </g>
      ) : chapter === 1 ? (
        <g>
          <circle cx="26" cy="32" r="12" fill="#ffd792" />
          <path d="M4 71C37 67 27 13 67 19Q91 23 86 47Q72 26 59 45C48 66 81 79 96 61Q75 96 36 82Z" fill="#65fff4" />
          <path d="M4 71Q27 69 42 46Q65 17 86 47Q57 31 60 58Q67 81 96 61Q74 92 36 82Z" fill="#1dc7e7" />
          <path d="M4 71Q34 85 54 50Q64 82 96 61Q70 95 35 83Z" fill="#5285fa" />
          <circle cx="73" cy="56" r="4" fill="#fffbcb" />
          <circle cx="49" cy="15" r="3" fill="#8cfbff" />
        </g>
      ) : chapter === 2 ? (
        <g>
          <circle cx="50" cy="30" r="21" fill="#fbf1cb" />
          {[1, -1].map(k => (
            <g key={k} transform={`translate(50 49) scale(1 ${k})`} opacity={k === 1 ? 0.65 : 1}>
              <path d="M-45 -3L-13 -34L-2 -23L11 -40L45 -3Z" fill="#a8afff" />
              <path d="M-13 -34L-9 -4H-44ZM11 -40L12 -4H-19Z" fill="#6d62db" />
              <path d="M11 -40L23 -27L15 -29L11 -24L5 -31L1 -25Z" fill="white" />
            </g>
          ))}
          <path d="M5 49H95M34 56H65" stroke="#94ffff" strokeWidth="2" />
        </g>
      ) : chapter === 3 ? (
        <g>
          <path d="M14 87V43A36 36 0 0 1 86 43V87H68V43A18 18 0 0 0 32 43V87Z" fill="#ff9966" />
          <path d="M14 43A36 36 0 0 1 86 43H68A18 18 0 0 0 32 43Z" fill="#ffd184" />
          <path d="M39 7H61L55 28H45ZM14 64H32V84H14ZM68 46H86V61H68Z" fill="#fff3b4" />
          <path d="M50 41Q52 56 64 57Q52 58 50 74Q48 58 36 57Q48 56 50 41" fill="#fff7c4" />
          <path d="M8 87H92" stroke="#f5766a" strokeWidth="6" />
        </g>
      ) : chapter === 4 ? (
        <g>
          {[1, -1].map(k => (
            <g key={k} transform={`translate(50 0) scale(${k} 1)`}>
              <path d="M1 46Q19 21 43 16Q51 49 25 57L1 59Z" fill="#ca96ff" />
              <path d="M1 48Q22 39 43 16Q52 47 1 59Z" fill="#ff84bd" />
              <path d="M2 54C49 38 42 83 21 85Q5 83 2 54" fill="#9766ee" />
              <circle cx="22" cy="66" r="7" fill="#fff2bf" />
              <circle cx="29" cy="36" r="5" fill="#fff6de" />
              <path d="M0 42Q2 21 15 19" fill="none" stroke="#ffeeab" strokeWidth="2" />
            </g>
          ))}
          <ellipse cx="50" cy="54" rx="4" ry="20" fill="#ffdb88" />
        </g>
      ) : chapter === 5 ? (
        <g>
          <circle cx="50" cy="20" r="12" stroke="#ffe3ad" strokeWidth="4" fill="none" />
          <path d="M16 32H84L73 85H27Z" fill="#ffaf57" />
          <path d="M28 32H72L64 83H36Z" fill="#ffe390" />
          <path d="M12 34L36 16H64L88 34ZM20 88L29 78H71L80 88Z" fill="#47c9aa" />
          <path d="M50 40Q68 72 50 73Q32 72 50 40" fill="white" />
          <path d="M16 34H84M29 78H71" stroke="#147884" strokeWidth="4" />
        </g>
      ) : chapter === 6 ? (
        <g transform="rotate(26 50 50)">
          <path d="M27 17H73V78H27Z" fill="#ff647d" />
          <path d="M27 27L73 33L27 45L73 54L27 64L73 70Q93 63 95 45" fill="none" stroke="#ffb7a2" strokeWidth="4" />
          <rect x="18" y="10" width="64" height="14" rx="7" fill="#ffe59a" />
          <rect x="18" y="74" width="64" height="14" rx="7" fill="#ffb472" />
        </g>
      ) : (
        <g>
          <path d="M45 73Q11 74 9 93" stroke="#ffe69c" strokeWidth="3" fill="none" />
          <path d="M62 4L16 32L45 76L90 41Z" fill="#ff784d" />
          <path d="M62 4L16 32L54 36Z" fill="#ffdf80" />
          <path d="M54 36L45 76L90 41Z" fill="#e93a79" />
          <path d="M62 4L54 36L45 76M16 32L54 36L90 41" stroke="#fff2cf" strokeWidth="2" fill="none" />
          <path d="M22 69L35 83L33 69L24 84" fill="#fd886a" />
        </g>
      )}
    </svg>
  )
}
