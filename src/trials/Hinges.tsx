import { dragFrame } from '../dragFrame'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { playSound } from '../audio'
import { withGraph } from './graph'
import type { Trial, TrialProps } from './types'
import './hinges.css'

type Arm = { word: string; x: number; y: number; pin: number; down: boolean }
type Design = { title: string; line: string; arms: Arm[]; initial?: number[] }
type Cell = { x: number; y: number; letter: string; down: boolean }
type Grab = {
  pointer: number
  index: number
  x: number
  y: number
  cell: number
  frame: ReturnType<typeof dragFrame<number>>
  clear: () => void
}

const designs: Design[] = [
  {
    title: 'Sun Meets Sea',
    line: 'The sun makes a road across the sea. We take it.',
    arms: [
      { word: 'SUN', x: 6, y: 4, pin: 2, down: false },
      { word: 'SEA', x: 4, y: 5, pin: 1, down: true },
    ],
  },
  {
    title: 'Night Crossing',
    line: 'We paddle home by the glow of a second moon.',
    arms: [
      { word: 'NIGHT', x: 5, y: 5, pin: 2, down: true },
      { word: 'MOON', x: 2, y: 3, pin: 0, down: false },
      { word: 'GLOW', x: 4, y: 1, pin: 0, down: true },
    ],
  },
  {
    title: 'On the Wing',
    line: 'In the lighthouse glow, a letter takes wing.',
    initial: [1, 0, 1, 1],
    arms: [
      { word: 'SHINE', x: 5, y: 2, pin: 1, down: true },
      { word: 'LETTER', x: 3, y: 5, pin: 2, down: false },
      { word: 'WING', x: 6, y: 4, pin: 3, down: false },
      { word: 'GLOW', x: 3, y: 1, pin: 0, down: true },
    ],
  },
  {
    title: 'Return Flight',
    line: 'The kite comes back with a letter. The ink is still wet.',
    arms: [
      { word: 'KITE', x: 2, y: 4, pin: 0, down: false },
      { word: 'WET', x: 5, y: 5, pin: 2, down: true },
      { word: 'SHINE', x: 3, y: 2, pin: 0, down: true },
      { word: 'LETTER', x: 5, y: 6, pin: 3, down: false },
    ],
  },
]

function cells(arm: Arm, flipped: number): Cell[] {
  const down = flipped ? !arm.down : arm.down
  return [...arm.word].map((letter, i) => ({
    x: arm.x + (down ? 0 : i - arm.pin),
    y: arm.y + (down ? i - arm.pin : 0),
    letter,
    down,
  }))
}

function valid(arms: Arm[], state: number[]) {
  if (state.length !== arms.length || state.some(n => n !== 0 && n !== 1)) return false
  const occupied = new Map<number, Cell & { count: number }>()
  for (const [i, arm] of arms.entries()) {
    for (const c of cells(arm, state[i])) {
      if (c.x < 0 || c.x > 8 || c.y < 0 || c.y > 8) return false
      const key = c.y * 9 + c.x
      const previous = occupied.get(key)
      if (previous && (previous.count === 2 || previous.letter !== c.letter || previous.down === c.down)) return false
      occupied.set(key, { ...c, count: previous ? 2 : 1 })
    }
  }
  return true
}

function blockers(arms: Arm[], state: number[], index: number) {
  const swept = cells(arms[index], 1 - state[index])
  return arms.flatMap((arm, i) => {
    if (i === index) return []
    const other = cells(arm, state[i])
    return swept.some(c => other.some(d => c.x === d.x && c.y === d.y && (c.letter !== d.letter || c.down === d.down)))
      ? [i]
      : []
  })
}

function flip(state: number[], index: number) {
  return state.map((value, i) => (i === index ? 1 - value : value))
}

function crossings(arms: Arm[], state: number[]) {
  const counts = new Map<number, number>()
  for (const [i, arm] of arms.entries())
    for (const c of cells(arm, state[i])) {
      const key = c.y * 9 + c.x
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  return counts
}

function position(x: number, y: number): CSSProperties {
  return { left: 'calc(var(--cell) * ' + x + ')', top: 'calc(var(--cell) * ' + y + ')' }
}

function makeHinge(design: Design): Trial {
  const { arms, title, line } = design
  const initial = design.initial ?? arms.map(() => 1)
  const goal = arms.map(() => 0)
  const targets = [...crossings(arms, goal)]
    .filter(([, count]) => count === 2)
    .map(([key]) => ({
      x: key % 9,
      y: Math.floor(key / 9),
      letter: arms.flatMap(arm => cells(arm, 0)).find(c => c.y * 9 + c.x === key)!.letter,
    }))

  function moves(state: number[]) {
    return arms.map((_, i) => flip(state, i)).filter(next => valid(arms, next))
  }
  function lit(state: number[]) {
    const counts = crossings(arms, state)
    return targets.filter(c => counts.get(c.y * 9 + c.x) === 2).length
  }
  function guide(state: number[]) {
    const count = lit(state)
    if (count === targets.length) return 'Every crossing is lit.'
    if (arms.length === 2) return 'Tap or swing a word on its gold pin. Cross the two S letters in the square.'
    return 'Turn words on gold pins. Cross matching letters in the pale squares.'
  }

  function Board({ state, hint, onMove, onMessage, blocked }: TrialProps) {
    const grab = useRef<Grab | null>(null)
    const flashTimer = useRef<number | undefined>(undefined)
    const [blockedBy, setBlockedBy] = useState<number[]>([])
    useEffect(() => () => window.clearTimeout(flashTimer.current), [])
    const [held, setHeld] = useState<number | null>(null)
    const counts = crossings(arms, state)
    useLayoutEffect(() => stop, [state, blocked])
    const suggested = hint?.findIndex((n, i) => n !== state[i]) ?? -1

    function stop() {
      const active = grab.current
      if (!active) return
      active.frame.cancel()
      active.clear()
      grab.current = null
      setHeld(null)
    }
    function turn(index: number) {
      const next = flip(state, index)
      window.clearTimeout(flashTimer.current)
      if (!valid(arms, next)) {
        const nearby = blockers(arms, state, index)
        setBlockedBy(nearby)
        const names = nearby.map(i => arms[i].word).join(' and ')
        onMessage(
          names
            ? names +
                (nearby.length === 1
                  ? ' blocks this turn. Swing it aside first.'
                  : ' block this turn. Swing them aside first.')
            : 'There is no room to turn ' + arms[index].word + '.',
        )
        flashTimer.current = window.setTimeout(() => setBlockedBy([]), 850)
        return
      }
      setBlockedBy([])
      playSound('rotate')
      onMove(next)
    }
    function start(e: PointerEvent<HTMLButtonElement>, index: number) {
      if (blocked || !e.isPrimary || e.button !== 0 || grab.current) return
      e.currentTarget.setPointerCapture(e.pointerId)
      const arm = e.currentTarget
      const grid = arm.closest('.hinge-board')!
      const board = grid.getBoundingClientRect()
      const cell = board.width / 9
      const reach = Math.hypot(
        e.clientX - board.left - (arms[index].x + 0.5) * cell,
        e.clientY - board.top - (arms[index].y + 0.5) * cell,
      )
      const next = flip(state, index)
      const legal = valid(arms, next)
      const down = Boolean(state[index]) !== arms[index].down
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const future = crossings(arms, next)
      const rings = grid.querySelectorAll('.hinge-ring')
      const labels = grid.querySelectorAll('.hinge-target')
      let turned = false
      function preview(show: boolean) {
        if (show === turned) return
        turned = show
        const map = show ? future : counts
        targets.forEach((c, i) => {
          const count = map.get(c.y * 9 + c.x) ?? 0
          rings[i].classList.toggle('lit', count === 2)
          labels[i].classList.toggle('occupied', count > 0)
        })
      }
      const frame = dragFrame<number>(travel => {
        const show = legal && travel > cell * 0.25
        const fraction = Math.min(1, travel / Math.max(cell * 0.8, reach * 0.85))
        const swing = reduce ? (show ? 90 : 0) : fraction * (legal ? 90 : 7)
        if (!arm.classList.contains('swinging')) arm.classList.add('swinging')
        arm.style.setProperty('--turn', (down ? 90 - swing : swing) + 'deg')
        preview(show)
      })
      const clear = () => {
        preview(false)
        arm.classList.remove('swinging')
        arm.style.removeProperty('--turn')
      }
      grab.current = { pointer: e.pointerId, index, x: e.clientX, y: e.clientY, cell, frame, clear }
      setHeld(index)
    }
    function distance(e: PointerEvent<HTMLButtonElement>, active: Grab) {
      const down = Boolean(state[active.index]) !== arms[active.index].down
      return Math.abs(down ? e.clientX - active.x : e.clientY - active.y)
    }
    function drag(e: PointerEvent<HTMLButtonElement>) {
      const active = grab.current
      if (!active || active.pointer !== e.pointerId || blocked) return
      active.frame.request(distance(e, active))
    }
    function end(e: PointerEvent<HTMLButtonElement>) {
      const active = grab.current
      if (!active || active.pointer !== e.pointerId) return
      const tap = Math.hypot(e.clientX - active.x, e.clientY - active.y) < 7
      const shouldTurn = tap || distance(e, active) > active.cell * 0.25
      stop()
      if (!blocked && shouldTurn) turn(active.index)
    }

    return (
      <div className="hinge-board">
        <div className="hinge-field" aria-hidden="true" />
        {targets.map(c => {
          const count = counts.get(c.y * 9 + c.x) ?? 0
          return (
            <span
              key={c.x + ':' + c.y}
              className={'hinge-target' + (count === 2 ? ' lit' : count ? ' touched' : '')}
              style={position(c.x, c.y)}
              aria-hidden="true">
              <b>{c.letter}</b>
            </span>
          )
        })}
        {arms.map((arm, i) => {
          const down = state[i] ? !arm.down : arm.down
          const style = {
            ...position(arm.x - arm.pin, arm.y),
            '--length': arm.word.length,
            '--pin': arm.pin,
          } as CSSProperties
          return (
            <button
              key={arm.word}
              type="button"
              className={[
                'hinge-arm',
                'color-' + i,
                down && 'down',
                held === i && 'held',
                suggested === i && 'suggested',
                blockedBy.includes(i) && 'blocked-by',
              ]
                .filter(Boolean)
                .join(' ')}
              style={style}
              disabled={blocked}
              aria-label={arm.word + ', ' + (down ? 'down' : 'across') + ', turn on gold pin'}
              onPointerDown={e => start(e, i)}
              onPointerMove={drag}
              onPointerUp={end}
              onPointerCancel={stop}
              onLostPointerCapture={stop}
              onClick={e => {
                if (e.detail === 0 && !blocked && !grab.current) turn(i)
              }}>
              <span className="hinge-strip" aria-hidden="true">
                {[...arm.word].map((letter, j) => (
                  <span key={j} className="hinge-letter">
                    {letter}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
        {arms.map((arm, i) => (
          <span key={'pin' + i} className="hinge-pin" style={position(arm.x, arm.y)} aria-hidden="true" />
        ))}
        {targets.map(c => (
          <span
            key={'ring' + c.x + ':' + c.y}
            className={'hinge-ring' + (counts.get(c.y * 9 + c.x) === 2 ? ' lit' : '')}
            style={position(c.x, c.y)}
            aria-hidden="true"
          />
        ))}
        <span className="sr-only">
          {targets.map(c => 'Cross ' + c.letter + ' at row ' + (c.y + 1) + ', column ' + (c.x + 1) + '. ').join('')}
        </span>
      </div>
    )
  }

  return withGraph({
    title,
    line,
    initial,
    guide,
    solved: state => valid(arms, state) && lit(state) === targets.length,
    Board,
    moves,
    describe: (state, next) => {
      const i = next.findIndex((n, j) => n !== state[j])
      return 'Turn ' + arms[i].word + ' ' + ((next[i] ? !arms[i].down : arms[i].down) ? 'down' : 'across') + '.'
    },
  })
}

export const hinges: Trial[] = designs.map(makeHinge)
