// The water inside the cup shares its horizon with the distant inlet.
export function UpstairsSea() {
  return (
    <g>
      <ellipse cy="203" rx="94" ry="7" fill="currentColor" opacity=".56" />
      <path d="M-89 196Q-76 205-39 205H39Q76 205 89 196Z" fill="#72a2f1" />
      <path d="M-89 196Q0 187 89 196Q0 202-89 196" fill="#d6fbff" />
      <path d="M55 156C89 136 100 182 47 182" stroke="#addfff" strokeWidth="9" fill="none" />
      <ellipse cy="149" rx="65" ry="10" fill="#eeffff" />
      <ellipse cy="150" rx="61" ry="8" fill="#3693de" />
      <g className="float-letter">
        <path
          d="M-51 137C-52 106-18 98 6 114C25 127 33 137 48 118C33 118 26 107 28 95Q44 95 51 107Q59 91 77 93Q75 111 58 117C48 156 8 165-27 158Q-49 154-51 137Z"
          fill="#55e2ee"
        />
        <path d="M-45 118Q-26 99 0 116Q17 130 33 132Q21 135 3 126Q-22 111-45 118" fill="#abfffa" />
        <path d="M-50 139Q-16 164 9 138Q33 138 54 119Q41 162-20 160Q-45 158-50 139" fill="#d7ffff" />
        <path d="M8 134Q25 132 31 151Q13 152 6 141" fill="#24afdc" />
        <path
          d="M-49 139Q-34 148-25 139M-20 129q4-6 9 0"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2.6"
        />
        <ellipse cx="-13" cy="136" rx="5.2" ry="2.4" fill="#ff9fbc" />
        <path
          d="M-13 103C-22 84-39 92-35 83Q-29 72-13 103M-12 102C-12 78 5 74 6 81Q7 85 0 87Q-8 90-12 102"
          fill="#abfffa"
        />
        <circle cx="-17" cy="75" r="3" fill="#edffff" />
      </g>
      <path
        d="M-65 149Q-57 145-50 149Q-37 154-26 149Q-16 146-5 151Q9 155 19 149Q32 144 40 149Q52 153 65 149L48 166H-44Z"
        fill="#82fbff"
      />
      <path d="M-65 149Q0 166 65 149Q62 185 27 194L25 197H-25L-27 194Q-61 186-65 149Z" fill="#487de2" />
      <path d="M-65 149Q-38 157 18 156Q12 189-23 193Q-60 187-65 149" fill="#83c9ff" />
      <path d="M-61 151Q0 165 61 151M-22 195H22" fill="none" stroke="#eaffff" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 163Q1 173 10 174Q1 175 0 185Q-1 175-10 174Q-1 173 0 163" fill="#fff6bf" />
      <g fill="#d2fbff">
        <path d="M-69 138Q-90 134-86 125Q-80 117-69 138M95 127Q107 110 111 117Q113 124 95 127" />
        <circle cx="-96" cy="139" r="3" />
        <circle cx="98" cy="104" r="2.5" />
      </g>
    </g>
  )
}

function Crab() {
  return (
    <g transform="translate(53 178)">
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path
            d="M12 7Q24 5 29 18M18 3Q29-1 36 9M20-2Q32-5 34-18M8-4L10-15"
            fill="none"
            stroke="#ff7656"
            strokeLinecap="round"
            strokeWidth="4"
          />
          <path d="M32-13Q19-16 23-31L32-24L36-35Q50-22 36-13Z" fill="#ff7056" />
          <path d="M36-35Q49-25 39-18Q41-26 35-31Z" fill="#ffca74" />
          <circle cx="10" cy="-16" r="5" fill="#fff4c2" />
          <circle cx="8.6" cy="-17" r="2.5" fill="currentColor" />
        </g>
      ))}
      <path d="M-22-2Q0-17 22-2Q20 12 0 13Q-20 12-22-2" fill="#fa5649" />
      <path d="M-20-2Q0-12 20-2Q-5-6-20 2Z" fill="#ffa469" />
      <path d="M-4 3Q0 7 4 3" stroke="currentColor" strokeLinecap="round" fill="none" strokeWidth="2.4" />
    </g>
  )
}

export function LowWater() {
  return (
    <g>
      <path d="M-283 215Q-126 157-12 194Q82 167 252 210V310H-283Z" fill="currentColor" />
      <g transform="translate(-49 137) rotate(-15)">
        <circle cy="-40" r="10" fill="none" stroke="#ffe092" strokeWidth="6" />
        <path d="M-47 35C-16 7-47-32 0-37C43-33 15 5 47 35Z" fill="#ee8749" />
        <path d="M-40 30C-16 3-42-29-4-35Q-18-20-6 27Z" fill="#ffc56a" />
        <path
          d="M-26 20Q-19 8-21-6M-4-30Q-15-24-14-8"
          fill="none"
          stroke="#fff0af"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M-32 12Q-3 5 32 12L34 17Q0 11-34 17Z" fill="#b85642" />
        <ellipse cy="34" rx="49" ry="11" fill="#ffce74" />
        <ellipse cy="36" rx="44" ry="7.5" fill="#873454" />
        <circle cy="38" r="10" fill="#ffab53" />
        <path
          d="M-49-16q-10 7-10 20M-58-27q-17 12-17 32M48-16q9 8 9 18"
          fill="none"
          stroke="#ffe7b1"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      <path d="M-230 216Q-136 155-43 180Q17 199 80 190Q120 182 211 204Q125 191 86 204Q-42 222-230 216" fill="#a64c5d" />
      <path d="M-165 189Q-96 164-36 182L-11 190Q-69 179-165 189" fill="#ffab6f" />
      <Crab />
      <circle className="beacon-light" cx="17" cy="133" r="30" fill="url(#warm-light)" />
      <circle cx="17" cy="133" r="11" fill="#98e8ed" />
      <circle cx="15" cy="130" r="8.5" fill="#e1ffff" />
      <path d="M11 109Q12 120 20 121Q12 122 11 132Q10 122 2 121Q10 120 11 109" fill="white" />
      <path d="M-100 200H-50L-81 203ZM-41 194H-22L-38 196ZM88 196H121L91 199Z" fill="#ffad7d" />
    </g>
  )
}
