import { SolvedActions } from './SolvedActions'
import { Emblem } from './Emblem'
import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type CSSProperties } from 'react'
import { Check, Lightbulb, RotateCcw, Undo2 } from 'lucide-react'
import { useSize } from '../still/useSize'
import { Rewind } from '../Rewind'
import { playSound } from '../audio'
import { lights } from './Strips'
import {
  choices,
  guide,
  kiteSpace,
  replay,
  turned,
  turnGroup,
  turnHint,
  type Gathering,
  type Chunk,
  type Match,
  type State,
  type Tile,
} from './islands'
import { usePages } from './session'
import { printBoard } from './poster'
import './gather.css'

// Try each row break (at most eight layouts). Keep the letter pitch equal
// across groups so crossings line up exactly while dragging.
function arrange(groups: Chunk[], width: number, height: number) {
  let best = { size: 0, places: [] as { x: number; y: number }[] }
  const gap = width < 326 ? 0.5 : height < 390 ? 0.75 : 1.15
  for (let mask = 0; mask < 1 << (groups.length - 1); mask++) {
    const rows: Chunk[][] = [[]]
    groups.forEach((g, i) => {
      if (i && mask & (1 << (i - 1))) rows.push([])
      rows.at(-1)!.push(g)
    })
    const widths = rows.map(row => row.reduce((n, g) => n + g.width + gap, -gap))
    const heights = rows.map(row => Math.max(...row.map(g => g.height)))
    const h = heights.reduce((n, v) => n + v + gap, -gap)
    const size = Math.min(65, width / Math.max(...widths), height / h)
    if (size <= best.size) continue
    let y = (height - size * h) / 2
    const places = rows.flatMap((row, i) => {
      let x = (width - size * widths[i]) / 2
      const points = row.map(g => {
        const p = { x, y: y + ((heights[i] - g.height) * size) / 2 }
        x += (g.width + gap) * size
        return p
      })
      y += (heights[i] + gap) * size
      return points
    })
    best = { size, places }
  }
  return best
}
type Grip = {
  pointer: number
  group: number
  tile: Tile
  x: number
  y: number
  offsetX: number
  offsetY: number
  started: number
  dragging: boolean
  element: HTMLElement
}
type Motion = { group: number; dx: number; dy: number; snap?: Match; blocked?: string }

// Keep the two tints in the same order as the joined words, whichever
// group is on top. A third word can arrive at an existing crossing.
function glass(tile: Tile, preview?: Match) {
  if (!preview && tile.writers.length === 1) return
  const first = (preview?.u ?? tile).writers[0]
  const last = (preview?.v ?? tile).writers.at(-1)!
  return { '--first': lights[first % lights.length], '--last': lights[last % lights.length] } as CSSProperties
}

// Capture the visible axis, including a turn interrupted by another tap.
function pose(el: HTMLElement) {
  const box = el.getBoundingClientRect()
  const x = box.left + box.width / 2,
    y = box.top + box.height / 2
  if (!el.dataset.bar) return { x, y, thickness: box.width, dx: 0, dy: 0 }
  const style = getComputedStyle(el)
  const matrix = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform)
  const width = parseFloat(style.width),
    height = parseFloat(style.height)
  const down = height > width
  const thickness = down ? width * Math.hypot(matrix.a, matrix.b) : height * Math.hypot(matrix.c, matrix.d)
  const axisX = down ? matrix.c : matrix.a,
    axisY = down ? matrix.d : matrix.b
  const length = Math.max(width, height) - thickness / Math.hypot(axisX, axisY)
  return { x, y, thickness, dx: length * axisX, dy: length * axisY }
}

// The letters travel upright. Interpolate the strip's endpoints along the
// same paths so a long word swings through the diagonal without ballooning.
function frames(from: ReturnType<typeof pose>, to: ReturnType<typeof pose>) {
  const down = to.dy > 0
  const length = Math.hypot(to.dx, to.dy) + to.thickness
  const turning = Math.abs(from.dx * to.dy - from.dy * to.dx) > 1
  const steps = turning ? 12 : 1
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = 1 - i / steps
    const mix = (a: number, b: number) => b + (a - b) * t
    const dx = mix(from.dx, to.dx),
      dy = mix(from.dy, to.dy)
    const thickness = mix(from.thickness, to.thickness)
    const along = (Math.hypot(dx, dy) + thickness) / length
    const across = thickness / to.thickness
    const angle = Math.atan2(dy, dx) - (down ? Math.PI / 2 : 0)
    return {
      transform: `translate(${(from.x - to.x) * t}px, ${(from.y - to.y) * t}px) rotate(${angle}rad) scale(${down ? across : along}, ${down ? along : across})`,
    }
  })
}
export function Gather({ s, id, next, last }: { s: Gathering; id: string; next: string; last: boolean }) {
  const { current, move, reset, rewind } = usePages<State>(
    id,
    [],
    p => !!replay(s, p),
    p => p.filter(step => step.length === 2).length === s.groups.length - 1,
  )
  const groups = useMemo(() => replay(s, current)!, [s, current])
  const options = useMemo(() => choices(s, groups), [s, groups])
  const won = groups.length === 1
  const kite = won && last ? kiteSpace(groups[0]) : undefined
  const stage = useRef<HTMLDivElement>(null)
  const { width, height } = useSize(stage, won)
  const { size, places } = arrange(groups, Math.max(1, width), Math.max(1, height))
  const [hint, show] = useState(false)
  const [selected, choose] = useState<Tile>()
  const [drag, slide] = useState<Motion>()
  const [note, say] = useState('')
  const grip = useRef<Grip | null>(null)
  const suggestion = useMemo(() => guide(s, groups), [s, groups])
  const nextTurn = useMemo(() => (suggestion ? undefined : turnHint(s, groups)), [s, groups, suggestion])
  // Hints reveal pairs. During a drag, preview only the crossings that
  // would be made by releasing here, including a simultaneous second join.
  const assist = hint ? suggestion : undefined
  const alignment = drag?.snap ?? assist
  const crossings = alignment
    ? options.filter(
        ({ i, j, u, v }) =>
          i === alignment.i &&
          j === alignment.j &&
          u.x - v.x === alignment.u.x - alignment.v.x &&
          u.y - v.y === alignment.u.y - alignment.v.y,
      )
    : []
  const point = (i: number, t: Tile) => ({ x: places[i].x + size * t.x, y: places[i].y + size * t.y })
  function clear() {
    choose(undefined)
    slide(undefined)
    show(false)
    say('')
    grip.current = null
  }
  // Snapshot both islands before React reparents their letters. Animate
  // each from its actual pickup position, including an interrupted glide.
  const before = useRef(new Map<string, ReturnType<typeof pose>>())
  const parts = () => stage.current?.querySelectorAll<HTMLElement>('[data-bar],[data-tile]')
  function snapshot() {
    before.current.clear()
    if (stage.current?.closest('.cg-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    parts()?.forEach(el => before.current.set(el.dataset.bar ?? el.dataset.tile!, pose(el)))
  }
  useLayoutEffect(() => {
    if (!before.current.size) return
    const elements = Array.from(parts() ?? [])
    for (const el of elements) el.getAnimations().forEach(a => a.cancel())
    const destinations = elements.map(pose)
    elements.forEach((el, i) => {
      const from = before.current.get(el.dataset.bar ?? el.dataset.tile!)
      const to = destinations[i]
      if (!from || !to.thickness) return
      el.animate(frames(from, to), { id: 'gather', duration: 270, easing: 'cubic-bezier(.22,.85,.27,1.04)' })
    })
    before.current.clear()
  })
  function restart() {
    clear()
    reset()
  }
  function join(m: Match) {
    snapshot()
    clear()
    move([...current, [m.u.id, m.v.id]])
  }
  function rotate(j: number, tile?: Tile) {
    snapshot()
    clear()
    move(turned(current, j), 'rotate')
    if (tile) choose(tile)
  }
  function tap(t: Tile, j: number) {
    const pair =
      selected &&
      options.find(({ u, v }) => (u.id === selected.id && v.id === t.id) || (v.id === selected.id && u.id === t.id))
    if (pair) return join(pair)
    if (s.ring && !(hint && suggestion)) return rotate(j, t)
    clear()
    if (t.id === selected?.id) return
    if (options.some(m => m.u.id === t.id || m.v.id === t.id)) {
      choose(t)
    } else
      say(
        groups.some(g => !g.tiles.includes(t) && g.tiles.some(v => v.letter === t.letter))
          ? 'Those letters match, but the words can’t cross there.'
          : 'Find a letter shared by two groups.',
      )
  }
  function motion(e: PointerEvent) {
    const g = grip.current
    if (!g || g.pointer !== e.pointerId) return
    // Latch the gesture on the pointer itself. Returning to the pickup
    // point, even before React paints the first move, is still a drag.
    if (!g.dragging) {
      const travelled = (p: { clientX: number; clientY: number }) => Math.hypot(p.clientX - g.x, p.clientY - g.y) >= 4
      if (!travelled(e) && !e.nativeEvent.getCoalescedEvents?.().some(travelled)) return
      g.dragging = true
      for (const a of g.element.getAnimations({ subtree: true })) if (a.id === 'gather') a.cancel()
    }
    // Anchor to the letter actually grabbed, even during a turn or reflow.
    const field = stage.current!.getBoundingClientRect()
    const origin = point(g.group, g.tile)
    const dx = e.clientX - g.offsetX - field.left - origin.x - size / 2
    const dy = e.clientY - g.offsetY - field.top - origin.y - size / 2
    const result: Motion = { group: g.group, dx, dy }
    // Honour a deliberate letter-to-letter drop, including at the edge of
    // a tile. An invalid pair must not light up an unrelated nearby join.
    const under = document
      .elementsFromPoint(e.clientX, e.clientY)
      .find(el => el.hasAttribute('data-tile') && !g.element.contains(el) && stage.current!.contains(el))
    const direct = under?.textContent === g.tile.letter ? under.getAttribute('data-tile') : null
    let closest = size * 0.71
    for (const m of options) {
      if (m.i !== g.group && m.j !== g.group) continue
      const forward = m.i === g.group
      const source = forward ? m.u : m.v
      const target = forward ? m.v : m.u
      if (direct && (g.tile !== source || target.id !== direct)) continue
      const a = point(g.group, source)
      const b = point(forward ? m.j : m.i, target)
      const x = b.x - a.x,
        y = b.y - a.y
      const d = Math.hypot(dx - x, dy - y)
      if (direct || d < closest) {
        closest = d
        result.snap = m
        result.dx = x
        result.dy = y
      }
    }
    if (direct && !result.snap) result.blocked = direct
    return result
  }
  function explainDrop(g: Grip, blocked: string) {
    // A possible turn is advice only. Never mutate or light a group on a miss.
    if (
      s.ring &&
      choices(s, turnGroup(s, groups, g.group)).some(
        ({ u, v }) => (u.id === g.tile.id && v.id === blocked) || (v.id === g.tile.id && u.id === blocked),
      )
    )
      return 'Tap either group to turn it, then match the ' + g.tile.letter + 's.'
    return 'Those letters match, but other words overlap.'
  }
  function advice() {
    if (hint && nextTurn !== undefined) return 'Tap the glowing group to turn it.'
    if (hint && assist)
      return crossings.length > 1
        ? 'Line up both glowing pairs in one move.'
        : 'Join the two glowing ' + assist.u.letter + 's.'
    if (!suggestion && nextTurn === undefined)
      return 'This join blocks another group. Tap Undo to try a different crossing.'
    if (selected && !s.ring) return 'Tap the same letter in another group to join.'
    if (note) return note
    if (nextTurn !== undefined) return 'Try turning a group to line up the letters.'
    if (groups.length === 2 && current.length && !s.ring) return 'One last join. Drag either group by any letter.'
    return s.lesson
  }
  return (
    <section className={'cg-play cg-gather' + (won ? ' cg-won' : '')}>
      <header>
        <Emblem chapter={7} />
        <small>Homecoming · {s.words.length} words</small>
        <h1>{s.title}</h1>
      </header>
      <div className="cg-space">
        <div
          ref={stage}
          className="gather-field"
          role="group"
          aria-label="Crossword groups"
          onPointerMove={e => {
            const step = motion(e)
            if (!step) return
            show(false)
            choose(undefined)
            say('')
            slide(step)
          }}
          onPointerUp={e => {
            const g = grip.current
            if (!g || g.pointer !== e.pointerId) return
            const step = motion(e)
            grip.current = null
            if (!step) {
              if (!s.ring || e.timeStamp - g.started < 320) tap(g.tile, g.group)
              return
            }
            if (step.snap) join(step.snap)
            else {
              snapshot()
              clear()
              if (step.blocked) say(explainDrop(g, step.blocked))
            }
          }}
          onPointerCancel={clear}
          onLostPointerCapture={() => {
            if (grip.current) clear()
          }}
          onKeyDown={e => {
            if (e.key === 'Escape') clear()
          }}>
          {groups.map((g, j) => {
            const { x, y } = places[j]
            const held = drag?.group === j
            const target = hint && nextTurn === j
            const name = g.words.map(w => s.words[w.i]).join(', ')
            return (
              <div
                key={g.words[0].i}
                className={'gather-group' + (held ? ' held' : '') + (target ? ' lit' : '')}
                data-words={g.words.length}
                role="group"
                aria-label={name}
                style={
                  {
                    left: x,
                    top: y,
                    width: size * g.width,
                    height: size * g.height,
                    '--pitch': size + 'px',
                    transform: held ? 'translate(' + drag.dx + 'px,' + drag.dy + 'px)' : undefined,
                  } as CSSProperties
                }>
                {kite && (
                  <svg
                    className="gather-kite"
                    style={{
                      left: kite.x * size,
                      top: kite.y * size,
                      height: kite.height * size,
                      width: (kite.height * size * 2) / 3,
                    }}
                    viewBox="0 0 100 150"
                    aria-hidden="true">
                    <path
                      d={kite.beside ? 'M100 125Q45 112 47 54' : 'M25 150Q75 129 47 54'}
                      stroke="#fffad6"
                      strokeWidth="1.7"
                      fill="none"
                    />
                    <g className="kite">
                      <path d="M63 8L16 35L39 101L91 55Z" fill="#fd645b" />
                      <path d="M63 8L47 43L16 35Z" fill="#ffe293" />
                      <path d="M39 101L47 43L91 55Z" fill="#d92b57" />
                      <path d="M63 8L47 43L91 55Z" fill="#ffac47" />
                      <path d="M63 8L47 43L39 101M16 35L47 43L91 55" stroke="#fff8d4" strokeWidth="1.5" fill="none" />
                      <path d="M39 101Q20 106 27 121T10 139" stroke="#ff9e7b" fill="none" strokeWidth="2" />
                      <path d="M15 104L33 117L37 108L12 114M17 123L32 136L36 128L13 130" fill="#ff7969" />
                    </g>
                  </svg>
                )}
                {g.words.map(({ i, at }) => (
                  <span
                    className="gather-strip"
                    data-bar={'word' + i}
                    key={i}
                    style={
                      {
                        left: (at.x + 0.06) * size,
                        top: (at.y + 0.06) * size,
                        width: ((at.vertical ? 1 : s.words[i].length) - 0.12) * size,
                        height: ((at.vertical ? s.words[i].length : 1) - 0.12) * size,
                        '--tone': lights[i % lights.length],
                      } as CSSProperties
                    }
                  />
                ))}
                {g.tiles.map(t => {
                  const crossing = crossings.find(({ u, v }) => t === u || t === v)
                  const preview = drag?.snap && crossing
                  return (
                    <button
                      key={t.id}
                      data-tile={t.id}
                      data-overlap={preview && (held ? 'held' : 'target')}
                      className={(t.writers.length > 1 ? 'cross ' : '') + (hint && crossing ? 'mark' : '')}
                      aria-label={
                        t.letter +
                        ' in ' +
                        t.writers.map(i => s.words[i]).join(' and ') +
                        ', row ' +
                        (t.y + 1) +
                        ', column ' +
                        (t.x + 1)
                      }
                      aria-pressed={selected?.id === t.id}
                      disabled={won}
                      style={{ left: t.x * size, top: t.y * size }}
                      onPointerDown={e => {
                        if (!e.isPrimary || e.button !== 0 || grip.current) return
                        e.currentTarget.setPointerCapture(e.pointerId)
                        const rect = e.currentTarget.getBoundingClientRect()
                        grip.current = {
                          pointer: e.pointerId,
                          group: j,
                          tile: t,
                          started: e.timeStamp,
                          dragging: false,
                          element: e.currentTarget.parentElement!,
                          x: e.clientX,
                          y: e.clientY,
                          offsetX: e.clientX - rect.left - rect.width / 2,
                          offsetY: e.clientY - rect.top - rect.height / 2,
                        }
                      }}
                      onClick={e => {
                        // Native keyboard and assistive activation have no pointer.
                        if (!e.detail && !('pointerType' in e.nativeEvent && e.nativeEvent.pointerType)) tap(t, j)
                      }}>
                      <span style={glass(t, preview)}>{t.letter}</span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      {won ? <blockquote className="cg-reward">{s.line}</blockquote> : <p role="status">{advice()}</p>}
      {won ? (
        <SolvedActions
          next={next}
          last={last}
          onPoster={() =>
            printBoard(
              s.title,
              s.line,
              s.words,
              groups[0].words.toSorted((a, b) => a.i - b.i).map(w => w.at),
            )
          }
          onRestart={restart}
        />
      ) : (
        <footer>
          <Rewind
            {...rewind}
            label="Undo"
            disabled={!rewind.count}
            onUndo={() => {
              clear()
              snapshot()
              rewind.onUndo()
            }}
            onSeek={n => {
              clear()
              rewind.onSeek(n)
            }}>
            <Undo2 />
          </Rewind>
          <button
            aria-label="Restart"
            onClick={() => {
              clear()
              reset()
            }}>
            <RotateCcw />
          </button>
          <button
            disabled={!suggestion && nextTurn === undefined}
            aria-label={hint ? (nextTurn !== undefined ? 'Turn' : 'Place') : 'Hint'}
            className={hint ? 'cg-main' : ''}
            onClick={() => {
              if (hint && nextTurn !== undefined) rotate(nextTurn)
              else if (hint && assist) join(assist)
              else {
                clear()
                show(true)
                playSound('hint')
              }
            }}>
            {hint ? (
              <>
                <Check />
                {nextTurn !== undefined ? 'Turn' : 'Place'}
              </>
            ) : (
              <Lightbulb />
            )}
          </button>
        </footer>
      )}
    </section>
  )
}
