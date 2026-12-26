// A folded letter on the water, shared by the composer and the empty library.
export function Letter() {
  return (
    <svg className="letter" viewBox="0 0 360 214" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="envelope-fold" x2=".4" y2="1">
          <stop stopColor="#60f6ea" />
          <stop offset="1" stopColor="#309cde" />
        </linearGradient>
        <linearGradient id="envelope-front" x2=".3" y2="1">
          <stop stopColor="#92fff4" />
          <stop offset="1" stopColor="#4ad7e2" />
        </linearGradient>
        <linearGradient id="letter-paper" x2=".15" y2="1">
          <stop stopColor="#fffcdf" />
          <stop offset="1" stopColor="#ffdea7" />
        </linearGradient>
        <linearGradient id="letter-wake">
          <stop stopColor="#60ecff" stopOpacity="0" />
          <stop offset=".5" stopColor="#83fff6" />
          <stop offset="1" stopColor="#60ecff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="url(#letter-wake)">
        <ellipse cx="182" cy="173" rx="168" ry="1.3" opacity=".65" />
        <ellipse cx="167" cy="181" rx="109" ry="1.5" opacity=".45" />
        <ellipse cx="196" cy="191" rx="66" ry="1.3" opacity=".5" />
        <ellipse cx="177" cy="202" rx="40" ry="1" opacity=".38" />
      </g>
      <path
        d="M27 146c30 0 60-45 97-22s72 31 113 1 53-4 94-7"
        stroke="#9cd8ff"
        strokeDasharray="2 7"
        strokeLinecap="round"
        strokeWidth="1.6"
        opacity=".62"
      />
      <g transform="rotate(-7 180 110)">
        <path d="M108 83l64-50q8-6 16 0l64 50v78H108Z" fill="#378acc" />
        <path d="M108 83l72 51 72-51-62-44q-10-7-20 0Z" fill="#2656a0" />
        <g className="letter-note" transform="rotate(13 180 95)">
          <rect x="125" y="39" width="111" height="98" rx="6" fill="#e8ad85" />
          <rect x="125" y="36" width="111" height="98" rx="6" fill="url(#letter-paper)" />
          <path d="M180 77c-6-5-15-10-15-17a8 8 0 0 1 15-3 8 8 0 0 1 15 3c0 7-9 12-15 17" fill="#fc6173" />
          <path d="M148 88h64m-57 9h50" stroke="#c5806d" opacity=".48" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        <path d="M108 83l72 47 72-47v73q0 7-7 7H115q-7 0-7-7Z" fill="url(#envelope-fold)" />
        <path d="M109 160l61-43q10-7 20 0l61 43Z" fill="#2688bf" opacity=".54" />
        <path d="M109 160l61-39q10-6 20 0l61 39q-2 4-7 4H116q-5 0-7-4" fill="url(#envelope-front)" />
        <path d="M112 158l58-37q10-6 20 0l58 37" stroke="#b5ffff" strokeWidth="1.4" />
      </g>
      <g strokeLinecap="round" strokeWidth="3">
        <path d="M80 71l-10-7m21-6-5-13" stroke="#ffb580" />
        <path d="M262 58l9-11m1 24 12-4" stroke="#66e9f2" />
      </g>
      <circle cx="56" cy="104" r="3" fill="#4ae1ed" />
      <circle cx="298" cy="91" r="2.5" fill="#ffbb88" />
      <circle cx="233" cy="23" r="2.4" fill="#ff7f90" />
    </svg>
  )
}
