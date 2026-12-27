import { dragFrame } from '../dragFrame'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { withGraph } from './graph'
import { playSound } from '../audio'
import type { Trial, TrialProps } from './types'
import './drift.css'

type End = 0 | 1
type Transfer = { from: number; end: End; to: number; side: End; letter: string; next: number[] }
type Design = { title: string; line: string; start: string; goal: string; lexicon: string }

const designs: Design[] = [
  {
    title: 'Loose Ends',
    line: 'You draw a kite in the sand and tie its string to the stars.',
    start: 'SAND STAR',
    goal: 'AND STARS',
    lexicon: 'SAND AND STAR STARS SANDS TARS',
  },
  {
    title: 'In Hand',
    line: 'You tear out a page and fold a kite in the palm of my hand.',
    start: 'HEART EAR AND',
    goal: 'EAR TEAR HAND',
    lexicon: 'HEART HEAR EAR TEAR HAND AND',
  },
  {
    title: 'Passing Rain',
    line: 'The train outruns the rain for almost a minute.',
    start: 'RAIN DRAIN TRAIN',
    goal: 'RAIN TRAIN DRAIN',
    lexicon: 'RAIN DRAIN TRAIN RAINED DRAINS TRAINS',
  },
  {
    title: 'Tidal Pool',
    line: 'I hold a stone to my ear. The sea is still in there.',
    start: 'EARS HEART AND TONE',
    goal: 'EAR TEAR HAND STONE',
    lexicon: 'EARS EAR HEART HEAR TEAR HAND AND TONE STONE TONES HEARS TEARS HANDS STONES',
  },
]

function prepare(design: Design) {
  const words = [...new Set(design.lexicon.split(' '))]
  const index = (word: string) => words.indexOf(word)
  const initial = design.start.split(' ').map(index)
  const goal = design.goal.split(' ').map(index)
  const spell = (state: number[]) => state.map(i => words[i])
  const transfers = (state: number[]) => {
    const row = spell(state)
    const options: Transfer[] = []
    row.forEach((word, from) => {
      if (word.length < 3) return
      for (const end of [0, 1] as const) {
        const letter = end === 0 ? word[0] : word[word.length - 1]
        const rest = index(end === 0 ? word.slice(1) : word.slice(0, -1))
        if (rest < 0) continue
        row.forEach((recipient, to) => {
          if (from === to || recipient.length >= 7) return
          for (const side of [0, 1] as const) {
            const added = index(side === 0 ? letter + recipient : recipient + letter)
            if (added < 0) continue
            const next = state.slice()
            next[from] = rest
            next[to] = added
            if (new Set(next).size !== next.length || next.every((v, i) => v === state[i])) continue
            options.push({ from, end, to, side, letter, next })
          }
        })
      }
    })
    return options
  }
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i])
  const describe = (state: number[], next: number[]) => {
    const move = transfers(state).find(m => same(m.next, next))
    if (!move) return 'Choose a gold letter, then a glowing end.'
    return (
      'Move ' +
      move.letter +
      ' from ' +
      words[state[move.from]] +
      ' to the ' +
      (move.side === 0 ? 'left' : 'right') +
      ' of ' +
      words[state[move.to]] +
      '.'
    )
  }
  return { words, initial, goal, spell, transfers, same, describe }
}

function trial(design: Design): Trial {
  const puzzle = prepare(design)
  const { initial, goal, transfers, same, describe } = puzzle
  function Board(props: TrialProps) {
    return <DriftBoard {...props} puzzle={puzzle} />
  }
  return withGraph({
    title: design.title,
    line: design.line,
    initial,
    guide: state => {
      if (same(state, goal)) return 'Every letter found its place.'
      if (state.length === 2) return 'Drag the gold S to STAR, or tap it and then tap +.'
      if (design.start.startsWith('RAIN')) return 'Match the words below. You can borrow a space in RAIN.'
      return 'Match the words below each strip. Tap a gold letter to see where it fits.'
    },
    solved: state => same(state, goal),
    moves: state => transfers(state).map(m => m.next),
    describe,
    Board,
  })
}

type Puzzle = ReturnType<typeof prepare>
type Selection = { key: string; row: number; end: End }
type Flight = {
  id: number
  key: string
  letter: string
  x: number
  y: number
  dx: number
  dy: number
  row: number
  end: End
}
type Hit = { x: number; y: number; best?: Transfer }
type Drag = {
  row: number
  end: End
  pointer: number
  x: number
  y: number
  moved: boolean
  rect: DOMRect
  candidates: Transfer[]
  frame: ReturnType<typeof dragFrame<Hit>>
}
const cell = (n: number) => (n * 100) / 9
const percent = (n: number) => cell(n) + '%'
const rowY = (row: number, count: number) =>
  (9 - ((count - 1) * (count === 4 ? 2.05 : 2.55) + 1.5)) / 2 + row * (count === 4 ? 2.05 : 2.55)
const wordX = (length: number) => (9 - length) / 2
const matches = (m: Transfer, row: number, end: End) => m.from === row && m.end === end
const endX = (length: number, end: End) => wordX(length) + (end === 0 ? 0.5 : length - 0.5)
const sideX = (length: number, side: End) => wordX(length) + (side === 0 ? -0.35 : length + 0.35)

function DriftBoard({ state, hint, onMove, onMessage, blocked, puzzle }: TrialProps & { puzzle: Puzzle }) {
  const { words, spell, transfers, same, goal } = puzzle
  const row = spell(state)
  const targets = spell(goal)
  const key = state.join(',')
  const options = transfers(state)
  const [selection, select] = useState<Selection | null>(null)
  const [held, setHeld] = useState<Selection | null>(null)
  const selected = held ?? (selection?.key === key ? selection : null)
  const flying = useRef<HTMLSpanElement>(null)
  const [flight, setFlight] = useState<Flight | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const gesture = useRef<Drag | null>(null)
  const suppress = useRef(false)
  function stop() {
    if (!gesture.current) return
    gesture.current.frame.cancel()
    setHeld(null)
    gesture.current = null
    if (flying.current) flying.current.textContent = ''
    board.current?.querySelector('.over')?.classList.remove('over')
  }
  useLayoutEffect(() => stop, [state, blocked])
  const serial = useRef(0)
  useEffect(() => {
    if (!flight) return
    const timer = window.setTimeout(() => setFlight(null), 340)
    return () => window.clearTimeout(timer)
  }, [flight])
  const hinted = hint && options.find(m => same(m.next, hint))
  const active = selected ?? (hinted ? { row: hinted.from, end: hinted.end } : null)
  const destinations = active ? options.filter(m => matches(m, active.row, active.end)) : []
  const actualDestinations = selected ? destinations : []
  const destKey = (m: Transfer) => m.to + '-' + m.side

  function commit(m: Transfer, release?: { x: number; y: number }) {
    if (blocked) return
    const y1 = release?.y ?? rowY(m.from, row.length) + 0.42
    const y2 = rowY(m.to, row.length) + 0.42
    const x1 = release?.x ?? endX(row[m.from].length, m.end)
    const x2 = endX(words[m.next[m.to]].length, m.side)
    setFlight({
      id: ++serial.current,
      key: m.next.join(','),
      letter: m.letter,
      x: x1,
      y: y1,
      dx: x2 - x1,
      dy: y2 - y1,
      row: m.to,
      end: m.side,
    })
    select(null)
    stop()
    onMove(m.next)
  }

  function choose(i: number, end: End) {
    if (blocked) return
    if (selected?.row === i && selected.end === end) {
      select(null)
      return
    }
    if (!options.some(m => matches(m, i, end))) {
      onMessage('Choose a gold letter that can move.')
      return
    }
    select({ key, row: i, end })
    playSound('pick')
  }

  function nearest(clientX: number, clientY: number, source: Drag) {
    const { rect: r, candidates } = source
    if (!r.width) return
    const x = ((clientX - r.left) * 9) / r.width
    const y = ((clientY - r.top) * 9) / r.width
    let best: Transfer | undefined
    let distance = 1.05
    // Accept the whole receiving strip. Only distinguish its two halves
    // when both transfers are legal (TONE can become STONE or TONES).
    for (const m of candidates) {
      const length = row[m.to].length
      const edge = sideX(length, m.side)
      const end = candidates.some(other => other.to === m.to && other.side !== m.side)
        ? 4.5
        : sideX(length, m.side === 0 ? 1 : 0)
      const dx = Math.max(0, Math.min(edge, end) - x, x - Math.max(edge, end))
      const d = Math.hypot(dx, y - rowY(m.to, row.length) - 0.42)
      if (d < distance) {
        distance = d
        best = m
      }
    }
    return { best, x, y }
  }

  function start(e: PointerEvent<HTMLButtonElement>, i: number, end: End) {
    if (gesture.current || blocked || e.button !== 0 || !e.isPrimary) return
    const candidates = options.filter(m => matches(m, i, end))
    if (!candidates.length) return
    setHeld({ key, row: i, end })
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = board.current!.getBoundingClientRect()
    const token = flying.current!
    const letter = row[i][end === 0 ? 0 : row[i].length - 1]
    let over: HTMLElement | null = null
    const frame = dragFrame<Hit>(({ x, y, best }) => {
      if (!token.textContent) token.textContent = letter
      token.style.transform = `translate3d(calc(var(--cell) * ${x}), calc(var(--cell) * ${y}), 0)`
      if (over?.dataset.destination === (best && destKey(best))) return
      const target = best
        ? board.current!.querySelector<HTMLElement>('[data-destination="' + destKey(best) + '"]')
        : null
      over?.classList.remove('over')
      over = target
      over?.classList.add('over')
    })
    gesture.current = {
      row: i,
      end,
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      rect,
      candidates,
      frame,
    }
    suppress.current = false
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId || blocked) return
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return
    if (!g.moved) {
      g.moved = true
      suppress.current = true
      playSound('pick')
    }
    const hit = nearest(e.clientX, e.clientY, g)
    if (!hit) return
    g.frame.request(hit)
  }
  function finish(e: PointerEvent<HTMLButtonElement>, cancel = false) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    stop()
    if (!g.moved) return
    suppress.current = true
    const hit = !cancel && nearest(e.clientX, e.clientY, g)
    if (hit && hit.best && !blocked) commit(hit.best, hit)
    else select(cancel ? null : { key, row: g.row, end: g.end })
  }

  return (
    <div
      ref={board}
      className="drift-board"
      onKeyDown={e => {
        if (e.key === 'Escape' && (selected || gesture.current)) {
          e.preventDefault()
          stop()
          select(null)
        }
      }}>
      {row.map((word, i) => {
        const y = rowY(i, row.length)
        const isHintSource = hinted?.from === i
        return (
          <div key={i} className={'drift-row color-' + i} style={{ top: percent(y) }}>
            <div className="drift-strip" style={{ left: percent(wordX(word.length)), width: percent(word.length) }}>
              {[...word].map((letter, n) => {
                const end: End | undefined = n === 0 ? 0 : n === word.length - 1 ? 1 : undefined
                const movable = end !== undefined && options.some(m => matches(m, i, end))
                const incoming =
                  flight?.key === key && flight.row === i && n === (flight.end === 0 ? 0 : word.length - 1)
                const glyph = <span className={incoming ? 'drift-incoming' : undefined}>{letter}</span>
                if (!movable || end === undefined)
                  return (
                    <span key={n} className="drift-letter">
                      {glyph}
                    </span>
                  )
                const picked = selected?.row === i && selected.end === end
                const hinting = isHintSource && hinted?.end === end
                return (
                  <button
                    key={n}
                    type="button"
                    className={'drift-letter movable' + (picked ? ' picked' : '') + (hinting ? ' drift-hint' : '')}
                    aria-label={'Move ' + letter + ' from ' + word + ', ' + (end === 0 ? 'left' : 'right') + ' end'}
                    aria-pressed={picked}
                    disabled={blocked}
                    onPointerDown={e => start(e, i, end)}
                    onPointerMove={move}
                    onPointerUp={e => finish(e)}
                    onPointerCancel={e => finish(e, true)}
                    onLostPointerCapture={e => finish(e, true)}
                    onClick={e => {
                      if (suppress.current && e.detail !== 0) {
                        suppress.current = false
                        return
                      }
                      choose(i, end)
                    }}>
                    {glyph}
                  </button>
                )
              })}
            </div>
            {actualDestinations
              .filter(m => m.to === i)
              .map(m => (
                <button
                  key={destKey(m)}
                  type="button"
                  className="drift-destination"
                  data-destination={destKey(m)}
                  style={{ left: percent(sideX(word.length, m.side)), top: 'calc(var(--cell) * .42)' }}
                  aria-label={'Add ' + m.letter + ' to ' + word + ' on the ' + (m.side === 0 ? 'left' : 'right')}
                  disabled={blocked}
                  onClick={() => commit(m)}>
                  +
                </button>
              ))}
            {hinted?.to === i && !selected && (
              <span
                aria-hidden="true"
                className="drift-destination hint-destination"
                style={{ left: percent(sideX(word.length, hinted.side)), top: 'calc(var(--cell) * .42)' }}>
                +
              </span>
            )}
            <div
              className={'drift-target' + (word === targets[i] ? ' matched' : '')}
              style={{ width: percent(targets[i].length * 0.84) }}
              aria-label={'Target ' + targets[i]}>
              {[...targets[i]].map((c, n) => (
                <span key={n}>{c}</span>
              ))}
            </div>
          </div>
        )
      })}
      <span ref={flying} className="drift-flying drag" aria-hidden="true" />
      {flight?.key === key && (
        <span
          key={flight.id}
          aria-hidden="true"
          className="drift-flying"
          style={
            {
              left: percent(flight.x),
              top: percent(flight.y),
              '--dx': 'calc(var(--cell) * ' + flight.dx + ')',
              '--dy': 'calc(var(--cell) * ' + flight.dy + ')',
            } as CSSProperties
          }>
          {flight.letter}
        </span>
      )}
    </div>
  )
}

export const drift: Trial[] = designs.map(trial)
