import type { Chapter } from './books/catalog'
import { Ark, Dawn, Emmaus, Linen, Shepherd } from './ChapterArt'

export type Subject = NonNullable<Chapter['subject']>

// In Levels the sea is still rising and the boat is pitching. Finishing the
// chapter shows what became of that same scene on the other side of the page.
function Covenant() {
  return (
    <>
      <g className="promise-bow" fill="none" strokeWidth="6" opacity=".77">
        {['#ff9787', '#ffca79', '#fff6b0', '#96f8cc', '#90e2ff', '#c4bafa'].map((color, i) => (
          <path
            key={color}
            stroke={color}
            d={`M${-169 + i * 5} 169 A${169 - i * 5} ${146 - i * 5} 0 0 1 ${169 - i * 5} 169`}
          />
        ))}
      </g>
      <g transform="translate(21 41) scale(.76)">
        <Ark />
      </g>
    </>
  )
}

function FarShore() {
  return (
    <g fill="currentColor">
      <path d="M-470 179Q-324 166-225 183T-61 204L44 226L-460 247Z" />
      <path fill="#ffe09d" opacity=".76" d="M-247 183Q-104 202-78 201L-63 205Q-131 202-247 183Z" />
      <g transform="translate(-70 156) rotate(-24)">
        <path fill="#fa9075" d="M-9 25Q-30 55-70 29Q-54 55-48 50L-44 62Q-14 65 0 34Z" />
        <path fill="#6edbdb" d="M7 30Q-2 67 28 71L22 62L37 65Q11 59 16 31Z" />
        <ellipse cy="5" rx="50" ry="44" fill="#833855" />
        <ellipse rx="50" ry="44" fill="#ffa777" />
        <ellipse rx="42" ry="36" fill="#fff0ba" />
        <ellipse rx="36" ry="30" fill="none" stroke="#e79466" strokeWidth="2" />
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`rotate(${45 * i}) translate(0 -44)`}>
            <ellipse rx="9" ry="4" fill="#aa5465" />
            <ellipse cy="-3" rx="9" ry="3" fill="#ffef9d" />
          </g>
        ))}
      </g>
    </g>
  )
}

function Pasture() {
  return (
    <g fill="currentColor">
      <g transform="translate(-135 154)">
        <path d="M-30 40V-8L0-33L30-8V40Z M-42-5L0-43L42-5L33-5L0-32L-33-5Z" />
        <path fill="#ffe9a4" d="M-8 37V5A8 8 0 0 1 8 5V37ZM-22 4H-14V16H-22ZM14 4H22V16H14Z" />
      </g>
      <Shepherd />
    </g>
  )
}

function StillWater() {
  return (
    <g transform="translate(-58 176)" fill="currentColor">
      <path d="M-112 0Q-32 10 98 0L64 28H-74ZM-20-103H-16V3H-20Z" />
      <path fill="#fff6cb" d="M-25-94Q-75-62-91-9L-25-4Z" />
      <path fill="#ffae87" d="M-10-85Q38-65 72-12L-10-5Q9-44-10-85Z" />
      <path opacity=".58" d="M-86 33H92L49 36H-47ZM-40 41H61L13 44H-69ZM-70 49H5L-20 51Z" />
    </g>
  )
}

const scene = {
  dawn: Dawn,
  ark: Covenant,
  crossing: FarShore,
  shepherd: Pasture,
  storm: StillWater,
  emmaus: Emmaus,
  linen: Linen,
}

export function PassageEnding({ subject, ink }: { subject: Subject; ink: string }) {
  const Art = scene[subject]
  return (
    <g color={ink} data-passage-ending={subject}>
      <Art />
    </g>
  )
}
