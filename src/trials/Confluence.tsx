import { dragFrame } from '../dragFrame'
import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { Link2 } from 'lucide-react'
import { playSound } from '../audio'
import { withGraph } from './graph'
import type { Trial, TrialProps } from './types'
import './confluence.css'

type Spec = {
  title: string
  line: string
  verses?: Record<string, string>
  words: string[]
  compounds: string[]
  starts: [number, number][]
}
type Pair = [number, number]
const place = ([x, y]: [number, number]): CSSProperties =>
  ({
    '--cx': x,
    '--cy': y,
  }) as CSSProperties
const width = (word: string) => `calc(var(--cell) * ${word.length})`

// A state holds -1 for a loose word. A receiving word holds its partner's
// index, and a moved word holds its partner's index plus the word count.
// Every loose slot has room for a partner on the appropriate side.
function makeTrial({ title, line, words, compounds, starts, verses }: Spec): Trial {
  const n = words.length
  const pairs: Pair[] = []
  words.forEach((a, i) =>
    words.forEach((b, j) => {
      if (i !== j && compounds.includes(a + b)) pairs.push([i, j])
    }),
  )
  const pairFor = (i: number, j: number) => pairs.find(([a, b]) => (a === i && b === j) || (a === j && b === i))
  const mate = (s: number[], i: number) => (s[i] < 0 ? -1 : s[i] % n)
  const join = (s: number[], i: number, j: number): number[] | undefined => {
    if (s[i] >= 0 || s[j] >= 0 || !pairFor(i, j)) return
    const next = s.slice()
    next[i] = j + n
    next[j] = i
    return next
  }
  const split = (s: number[], i: number) => {
    const next = s.slice()
    if (s[i] >= 0) next[mate(s, i)] = -1
    next[i] = -1
    return next
  }
  const at = (s: number[], i: number): [number, number] => {
    if (s[i] < n) return starts[i]
    const j = mate(s, i)
    const pair = pairFor(i, j)
    if (!pair) return starts[i]
    return [starts[j][0] + (pair[0] === i ? -words[i].length : words[j].length), starts[j][1]]
  }
  const solved = (s: number[]) => s.every(j => j >= 0)
  const moves = (s: number[]) => {
    if (solved(s)) return []
    const next: number[][] = []
    for (const [a, b] of pairs) {
      const joined = join(s, a, b)
      if (joined) next.push(joined)
      const reversed = join(s, b, a)
      if (reversed) next.push(reversed)
    }
    for (let i = 0; i < n; i++) if (mate(s, i) > i) next.push(split(s, i))
    return next
  }
  const describe = (s: number[], next: number[]) => {
    for (const [a, b] of pairs) {
      if (mate(s, a) !== b && mate(next, a) === b) return `Join ${words[a]} and ${words[b]}.`
    }
    const i = s.findIndex((j, k) => j >= 0 && next[k] < 0)
    return i < 0 ? 'Every word has a partner.' : `Split ${words[i]} and ${words[mate(s, i)]} at their seam.`
  }
  const canFinish = (s: number[]): boolean => {
    const i = s.findIndex(j => j < 0)
    if (i < 0) return true
    return pairs.some(([a, b]) => {
      if (a !== i && b !== i) return false
      const next = join(s, a, b)
      return !!next && canFinish(next)
    })
  }
  const guide = (s: number[]) => {
    const left = s.filter(j => j < 0).length
    if (!left) return 'Every word has found a partner.'
    if (!canFinish(s)) {
      const pair =
        pairs.find(([a, b]) => mate(s, a) === b && canFinish(split(s, a))) ?? pairs.find(([a, b]) => mate(s, a) === b)
      if (pair) return 'Tap the chain to split ' + words[pair[0]] + words[pair[1]] + '.'
    }
    if (left === n)
      return n === 2
        ? 'Drag SUN onto LIGHT, or tap both to join them.'
        : n === 6
          ? 'Make three compounds. More than one solution works.'
          : 'Pair every word. Some have just one possible partner.'
    return `${left} loose words. Pull a pair apart to split it.`
  }

  function Board({ state, hint, onMove, onMessage, blocked }: TrialProps) {
    const board = useRef<HTMLDivElement>(null)
    type Preview = { i: number; dx: number; dy: number; target: number | null }
    const gesture = useRef<{
      i: number
      id: number
      x: number
      y: number
      dragging: boolean
      rect: DOMRect
      frame: ReturnType<typeof dragFrame<Preview>>
      clear: () => void
    } | null>(null)
    const suppress = useRef(false)
    const [selected, setSelected] = useState<number | null>(null)
    const [held, setHeld] = useState<number | null>(null)
    function stop() {
      const active = gesture.current
      if (!active) return
      active.frame.cancel()
      active.clear()
      gesture.current = null
      setHeld(null)
    }
    useLayoutEffect(() => {
      setSelected(null)
      return stop
    }, [state, blocked])

    const select = (i: number) => {
      if (blocked) return
      onMessage('')
      if (selected !== null && selected !== i) {
        const next = join(state, selected, i)
        if (next) {
          setSelected(null)
          onMove(next)
          return
        }
        if (state[i] < 0) {
          onMessage(
            canFinish(state) ? words[selected] + ' and ' + words[i] + ' don’t join. Try a lit partner.' : guide(state),
          )
        }
      }
      if (state[i] >= 0) {
        setSelected(null)
        onMessage('Pull the words apart or tap the chain to split them.')
      } else {
        setSelected(selected === i ? null : i)
      }
    }
    const down = (e: PointerEvent<HTMLButtonElement>, i: number) => {
      if (blocked || !e.isPrimary || e.button !== 0 || gesture.current) return
      e.currentTarget.setPointerCapture(e.pointerId)
      suppress.current = false
      const word = e.currentTarget
      const rect = board.current!.getBoundingClientRect()
      const buttons = board.current!.querySelectorAll('.confluence-word')
      const [x, y] = at(state, i)
      let hot: Element | undefined
      const frame = dragFrame<Preview>(({ dx, dy, target }) => {
        const docked = target !== null && join(state, i, target)
        const [u, v] = docked ? at(docked, i) : [x + dx, y + dy]
        const next = target === null ? undefined : buttons[target]
        if (hot !== next) {
          hot?.classList.remove('hot')
          hot = next
          hot?.classList.add('hot')
        }
        word.classList.toggle('docked', !!docked)
        word.classList.toggle('floating', !docked)
        word.style.translate = `calc(var(--cell) * ${u}) calc(var(--cell) * ${v})`
      })
      const clear = () => {
        hot?.classList.remove('hot')
        word.classList.remove('floating', 'docked')
        word.style.removeProperty('translate')
      }
      gesture.current = { i, id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false, rect, frame, clear }
      setHeld(i)
    }
    const preview = (e: PointerEvent<HTMLButtonElement>) => {
      const g = gesture.current
      if (!g || g.id !== e.pointerId || !board.current) return null
      const { rect } = g
      const unit = rect.width / 9
      const dx = (e.clientX - g.x) / unit
      const dy = (e.clientY - g.y) / unit
      if (!g.dragging && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return null
      if (!g.dragging) playSound('pick')
      g.dragging = true
      if (state[g.i] >= 0) return { i: g.i, dx, dy, target: null }
      const x = (e.clientX - rect.left) / unit
      const y = (e.clientY - rect.top) / unit
      let target: number | null = null
      let distance = Infinity
      for (let j = 0; j < n; j++) {
        const joined = join(state, g.i, j)
        if (!joined) continue
        const [px, py] = at(state, j)
        // Accept either dropping onto the receiving strip or aligning the
        // moving edge with the seam, regardless of where the player grabbed it.
        const [tx, ty] = at(joined, g.i)
        const onWord = Math.hypot(Math.max(px - x, 0, x - px - words[j].length), y - py - 0.5)
        const aligned = Math.hypot(starts[g.i][0] + dx - tx, starts[g.i][1] + dy - ty)
        const d = Math.min(onWord, aligned)
        if (d < 0.88 && d < distance) {
          target = j
          distance = d
        }
      }
      return { i: g.i, dx, dy, target }
    }
    const move = (e: PointerEvent<HTMLButtonElement>) => {
      const p = preview(e)
      if (p) gesture.current!.frame.request(p)
    }
    const up = (e: PointerEvent<HTMLButtonElement>) => {
      const g = gesture.current
      if (!g || g.id !== e.pointerId) return
      const p = preview(e)
      stop()
      if (!p) return
      suppress.current = true
      if (state[p.i] >= 0) {
        if (Math.hypot(p.dx, p.dy) > 0.63) onMove(split(state, p.i))
        return
      }
      if (p.target !== null) {
        const next = join(state, p.i, p.target)
        if (next) onMove(next)
      } else if (Math.hypot(p.dx, p.dy) > 0.65) {
        setSelected(p.i)
        onMessage(canFinish(state) ? 'Join ' + words[p.i] + ' with a glowing word.' : guide(state))
      }
    }
    const active = held ?? selected
    const options = active === null ? [] : words.flatMap((_, j) => (join(state, active, j) ? [j] : []))
    const hintJoin = hint && pairs.find(([a, b]) => mate(hint, a) === b && mate(state, a) !== b)
    const hintSplit = hint && state.findIndex((j, i) => j >= 0 && hint[i] < 0)
    const hintMoved = hintJoin ? (hint![hintJoin[0]] >= n ? hintJoin[0] : hintJoin[1]) : null
    const hintAt = hintMoved !== null ? at(hint!, hintMoved) : null
    return (
      <div
        className="confluence-board"
        ref={board}
        role="group"
        aria-label="Compound word board"
        onKeyDown={e => {
          if (e.key === 'Escape' && selected !== null) {
            e.preventDefault()
            setSelected(null)
          }
        }}>
        {held === null && hintMoved !== null && hintAt && (
          <span className="confluence-ghost" style={{ ...place(hintAt), width: width(words[hintMoved]) }}>
            {words[hintMoved]}
          </span>
        )}
        {words.map((word, i) => {
          const j = state[i]
          const pair = j >= 0 && pairFor(i, mate(state, i))
          const isLeft = !!pair && pair[0] === i
          const isRight = !!pair && pair[1] === i
          const pos = at(state, i)
          const highlighted = hintJoin && hintJoin.includes(i)
          return (
            <button
              key={word}
              type="button"
              className={[
                'confluence-word',
                'color-' + ((pair ? pair[0] : i) % 6),
                selected === i && 'selected',
                options.includes(i) && 'available',
                isLeft && 'left-half',
                isRight && 'right-half',
                highlighted && 'suggested',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ ...place(pos), width: width(word) }}
              aria-label={word + (j >= 0 ? ', joined to ' + words[mate(state, i)] : ', loose')}
              aria-pressed={selected === i}
              disabled={blocked}
              onPointerDown={e => down(e, i)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={stop}
              onLostPointerCapture={stop}
              onClick={e => {
                if (suppress.current && e.detail !== 0) {
                  suppress.current = false
                  return
                }
                select(i)
              }}>
              <span className="confluence-strip">
                {[...word].map((c, k) => (
                  <span key={k}>{c}</span>
                ))}
              </span>
            </button>
          )
        })}
        {words.map((word, i) => {
          const j = state[i]
          if (j < 0 || pairFor(i, mate(state, i))?.[0] !== i) return null
          const [x, y] = at(state, i)
          return (
            <button
              key={'seam' + i}
              type="button"
              className={'confluence-seam' + (hintSplit === i || hintSplit === j ? ' suggested' : '')}
              style={place([x + word.length, y + 0.5])}
              aria-label={`Split ${word} and ${words[mate(state, i)]}`}
              disabled={blocked}
              onClick={() => onMove(split(state, i))}>
              <Link2 aria-hidden="true" />
            </button>
          )
        })}
        <span className="sr-only">Drag words together or select two words to join. Select a seam to split it.</span>
      </div>
    )
  }

  return withGraph({
    title,
    line,
    reveal: state => {
      const key = pairs
        .filter(([a, b]) => mate(state, a) === b)
        .map(([a, b]) => words[a] + words[b])
        .join(' ')
      return verses?.[key] ?? line
    },
    initial: words.map(() => -1),
    guide,
    solved,
    moves,
    describe,
    Board,
    identity: (s: number[]) => s.map((_, i) => mate(s, i)).join(','),
  })
}

export const confluence: Trial[] = [
  makeTrial({
    title: 'Paper Wings',
    line: 'Sunlight turns the folded paper into a tiny lantern.',
    words: ['SUN', 'LIGHT'],
    compounds: ['SUNLIGHT'],
    starts: [
      [0, 2],
      [4, 6],
    ],
  }),
  makeTrial({
    title: 'At the Shore',
    line: 'At sunrise, a starfish waves all five arms.',
    words: ['STAR', 'FISH', 'SUN', 'RISE'],
    compounds: ['STARFISH', 'SUNRISE', 'SUNFISH'],
    starts: [
      [0, 1],
      [4, 3],
      [1, 5],
      [4, 7],
    ],
  }),
  makeTrial({
    title: 'Three Horizons',
    line: 'Small lights drift across the water.',
    verses: {
      'SUNLIGHT MOONRISE STARFISH': 'One last thread of sunlight ties a starfish to the moonrise.',
      'SUNRISE MOONLIGHT STARFISH': 'At sunrise, a starfish still holds a little moonlight.',
      'SUNFISH MOONRISE STARLIGHT': 'At moonrise, a sunfish swims through starlight.',
    },
    words: ['SUN', 'MOON', 'STAR', 'LIGHT', 'RISE', 'FISH'],
    compounds: ['SUNLIGHT', 'SUNRISE', 'SUNFISH', 'MOONLIGHT', 'MOONRISE', 'STARLIGHT', 'STARFISH'],
    starts: [
      [0, 1],
      [0, 2],
      [0, 3],
      [4, 5],
      [4, 6],
      [4, 7],
    ],
  }),
  makeTrial({
    title: 'After the Storm',
    line: 'Snow falls on a seashell beneath the stars.',
    words: ['SEA', 'SNOW', 'RAIN', 'STAR', 'SHELL', 'FISH', 'FALL', 'BOW'],
    compounds: ['SEASHELL', 'SEAFISH', 'SNOWFALL', 'RAINBOW', 'RAINFALL', 'STARFISH', 'STARFALL'],
    starts: [
      [0, 0],
      [0, 2],
      [0, 4],
      [0, 6],
      [4, 1],
      [4, 3],
      [4, 5],
      [4, 7],
    ],
  }),
]
