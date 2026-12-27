// The weekly stories share the chapter panorama and waterline.
export function PocketTime() {
  return (
    <g>
      <path d="M-415-12Q-380 110-274 104Q-182 96-148 155T-27 173" fill="none" stroke="#7b384c" strokeWidth="6" />
      <path
        d="M-415-14Q-380 108-274 102Q-182 94-148 153T-27 171"
        fill="none"
        stroke="#ffd177"
        strokeWidth="4.5"
        strokeDasharray="3 4"
        strokeLinecap="round"
      />
      <g transform="translate(-12 148) rotate(-12)">
        <circle cy="-62" r="12" fill="none" stroke="#ffcf73" strokeWidth="5" />
        <rect x="-9" y="-62" width="18" height="12" rx="3" fill="#cf6a3a" />
        <path d="M-6-61V-52M-2-61V-52M2-61V-52M6-61V-52" stroke="#ffcf73" strokeWidth="2" />
        <circle r="57" cy="3" fill="#9f462d" />
        <circle r="56" fill="#ffc368" />
        <path d="M-55 1A55 55 0 0 1 53-15A56 56 0 0 0-55 1" fill="#fffbd1" />
        <circle r="49" fill="#b35537" />
        <circle r="46" fill="#fff2bd" />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 30})`}
            d="M0-40V-35"
            stroke={i % 3 ? '#c78056' : '#7d3951'}
            strokeWidth={i % 3 ? 2.5 : 4}
            strokeLinecap="round"
          />
        ))}
        <path d="M-19-12 0 0 24-22" fill="none" stroke="#512348" strokeLinecap="round" strokeWidth="5" />
        <path className="minute" d="M0 7V-31" stroke="#f25b4d" strokeWidth="2.5" strokeLinecap="round" />
        <circle r="5" fill="#ff9056" />
        <circle r="2.3" fill="#682849" />
      </g>
      <path d="M-118 162Q0 207 119 159L110 208Q0 279-110 208Z" fill="currentColor" />
      <path
        d="M-116 167Q0 212 114 165L105 205Q0 269-105 205Z"
        fill="none"
        stroke="#a4788e"
        strokeWidth="2"
        strokeDasharray="7 6"
      />
    </g>
  )
}

export function Garden() {
  return (
    <g transform="translate(0 142)">
      <ellipse cy="68" rx="103" ry="4" fill="currentColor" opacity=".7" />
      <path
        d="M-35-42Q-54-35-54-17V49Q-54 66-37 66H37Q54 66 54 49V-17Q54-35 35-42V-54H-35Z"
        fill="#85ffed"
        fillOpacity=".37"
        stroke="#d1fff9"
        strokeWidth="3"
      />
      <path d="M-48 38Q-28 29 3 38T48 34V49Q48 60 35 60H-35Q-48 60-48 49Z" fill="#296256" />
      <path
        fill="#226656"
        d="M-32 40V5H-41L-34-6H-38L-29-22-19-6H-23L-16 5H-25V40Z M15 42V19H8L16 6H11L23-12 35 6H30L38 19H26V42Z"
      />
      <path d="M-10 42V12H-25L-16-2H-22L-12-17H-16L-5-39 7-17H2L13-2H7L17 12H-1V42Z" fill="#103f4b" />
      <path d="M-48 45Q-31 34-2 43T48 40V49Q48 60 35 60H-35Q-48 60-48 49Z" fill="currentColor" />
      <path
        d="M15 45Q13 22 20 8 M15 38Q8 24-2 27Q1 36 15 38 M16 29Q26 17 33 19Q31 28 16 29"
        fill="#56cc8b"
        stroke="#73de98"
        strokeWidth="2.5"
      />
      <path d="M21 16Q7 16 6 0L13 3Q20-9 29-1L34-3Q35 13 21 16" fill="#ff5870" />
      <path d="M6 0Q17 2 23 10Q9 14 6 0M14 2Q21-7 29 0L21 5Z" fill="#ffaca0" />
      <path
        d="M-44-9Q-44-29-32-33M-44 0V14M45-16V23"
        fill="none"
        stroke="white"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".76"
      />
      <rect x="-42" y="-64" width="84" height="17" rx="5" fill="#ce6747" />
      <rect x="-42" y="-64" width="84" height="11" rx="4" fill="#ffc26c" />
      <path d="M-35-59H11" stroke="#fff4bf" strokeWidth="3" strokeLinecap="round" />
      {[-88, 80, 103, -17, -73, 69].map((x, i) => (
        <circle key={x} cx={x} cy={[-8, -21, 16, 22, -44, 29][i]} r={i % 2 ? 2.3 : 3.1} fill="#fffb8d" />
      ))}
    </g>
  )
}

export function NightBus() {
  return (
    <g>
      <circle cx="-84" cy="117" r="48" fill="#fff0c1" />
      <path
        d="M-360 178H-184V146H-167V158H-145V128H-118V150H-63V134H-11V162H24V141H98V119H108V91H113V119H123V149H153V132H170V160H203V124H254V178H361V203H-360Z"
        fill="#38266e"
      />
      <path d="M-500 201H500V211H-500Z M-143 205H-127V300H-143Z M111 205H127V300H111Z" fill="currentColor" />
      <path d="M87 169 336 125V196L87 175" fill="#fff8b4" opacity=".36" />
      <g transform="translate(-2 120)">
        <path d="M-98 56V-1Q-98-14-83-14H56Q71-14 77 1L93 42V58Q93 69 81 69H-86Q-98 69-98 56" fill="#e7475c" />
        <path d="M-96-9Q-94-16-81-16H58Q69-16 74-9Z" fill="#ffb36a" />
        <path d="M-98 0H76L92 40H-98Z" fill="#6c3165" />
        {[-89, -55, -21, 13].map(x => (
          <rect key={x} x={x} y="5" width="29" height="29" rx="3" fill="#ffdc77" />
        ))}
        <path d="M49 5H74L85 34H49Z" fill="#ffee9d" />
        <path d="M-49 34Q-51 29-47 27L-49 14-42 20Q-39 18-36 20L-32 14-33 27Q-31 29-32 34Z" fill="#a14143" />
        <path d="M-48 27 -40 32 -33 27 -34 34H-47Z" fill="#fff1b3" />
        <path
          d="M-13 34Q-14 29-9 25A6.6 6.6 0 1 1 0 25Q5 29 4 34M53 34Q50 28 56 25A7 7 0 1 1 65 25L71 34"
          fill="currentColor"
        />
        <path d="M-98 43H92V48H-98Z" fill="#ffae74" />
        <path d="M-102 59H97V66H-102Z" fill="#8b3967" />
        {[-63, 55].map(x => (
          <g key={x} transform={`translate(${x} 67)`}>
            <circle r="15" fill="currentColor" />
            <circle r="7" fill="#aa82d5" />
            <circle r="4" fill="#512e61" />
          </g>
        ))}
        <circle cx="89" cy="52" r="5.3" fill="#fffbcb" />
        <circle cx="89" cy="52" r="23" fill="url(#warm-light)" />
      </g>
    </g>
  )
}
