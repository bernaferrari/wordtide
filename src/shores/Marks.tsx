import {
  Moon,
  Heart,
  Leaf,
  Diamond,
  Fish,
  Sun,
  Triangle,
  KeyRound,
  Feather,
  Flower2,
  Bird,
  Bell,
  Shell,
  Umbrella,
  Apple,
  Cloud,
  Music,
  Star,
  Sailboat,
  Snowflake,
  Flame,
  Mountain,
  Sprout,
  Zap,
  Plus,
  Infinity as Loop,
} from 'lucide-react'
import type { Level, Placement } from '../game/types'

const marks = [
  Moon,
  Heart,
  Leaf,
  Diamond,
  Fish,
  Sun,
  Triangle,
  KeyRound,
  Feather,
  Flower2,
  Bird,
  Bell,
  Shell,
  Umbrella,
  Apple,
  Cloud,
  Music,
  Star,
  Sailboat,
  Snowflake,
  Flame,
  Mountain,
  Sprout,
  Zap,
  Plus,
  Loop,
]

// A one-to-one substitution, fixed for this page even when a word moves.
// The rules, saved positions and hint engine never see the substitution.
export function symbolsFor(level: Level) {
  const letters = [...new Set(level.words.join(''))]
  return new Map(
    letters.map((c, i) => {
      const Icon = marks[i]
      return [c, <Icon key={c} className="sh-mark" aria-hidden="true" />]
    }),
  )
}

export function Constellation({ level, board }: { level: Level; board: Placement[] }) {
  return (
    <svg className="sh-sky" viewBox="-1 -1 10 10" aria-hidden="true">
      {board.map(({ x, y, vertical }, i) => {
        const length = level.words[i].length - 1
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={x + (vertical ? 0 : length)}
            y2={y + (vertical ? length : 0)}
            className={'color-' + i}
            stroke="var(--start)"
            strokeWidth=".38"
            strokeLinecap="round"
          />
        )
      })}
      {level.stars?.map(({ x, y }, i) => (
        <circle key={i} cx={x} cy={y} r=".39" fill="#fff7ce" />
      ))}
    </svg>
  )
}
