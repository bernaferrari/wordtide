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
type Pair = Match & { turn?: number }
type Grip = {
  pointer: number
  group: number
  tile: Tile
  x: number
  y: number
  offsetX: number
  offsetY: number
  targets: Pair[]
}
type Motion = { group: number; dx: number; dy: number; snap?: Pair }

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
  const moved = useRef(false)
  const grip = useRef<Grip | null>(null)
  const suggestion = useMemo(() => guide(s, groups), [s, groups])
  const nextTurn = useMemo(() => (suggestion ? undefined : turnHint(s, groups)), [s, groups, suggestion])
  // A glowing partner can turn to meet the selected letter. Retain its
  // current coordinates so dragging the highlighted pair works too.
  const partners = useMemo(() => {
    const targets = new Map<string, Pair>()
    if (!selected) return targets
    const include = (m: Match, turn?: number) => {
      const other = m.u.id === selected.id ? m.v : m.v.id === selected.id ? m.u : undefined
      if (!other || targets.has(other.id)) return
      if (turn === undefined) targets.set(other.id, m)
      else {
        const tile = groups[turn].tiles.find(t => t.id === other.id)!
        targets.set(other.id, { ...m, turn, [turn === m.i ? 'u' : 'v']: tile })
      }
    }
    for (const m of options) include(m)
    if (s.ring)
      groups.forEach((g, j) => {
        if (g.tiles.some(t => t.id === selected.id)) return
        for (const m of choices(s, turnGroup(s, groups, j))) if (m.i === j || m.j === j) include(m, j)
      })
    return targets
  }, [selected, s, groups, options])
  const assist: Pair | undefined = hint ? suggestion : drag?.snap
  // A single translation may line up two different pairs of letters.
  const crossings =
    assist?.turn !== undefined
      ? [assist]
      : assist
        ? options.filter(
            ({ i, j, u, v }) =>
              i === assist.i &&
              j === assist.j &&
              u.x - v.x === assist.u.x - assist.v.x &&
              u.y - v.y === assist.u.y - assist.v.y,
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
      el.animate(frames(from, to), { duration: 270, easing: 'cubic-bezier(.22,.85,.27,1.04)' })
    })
    before.current.clear()
  }, [current])
  function restart() {
    clear()
    reset()
  }
  function join(m: Pair) {
    snapshot()
    clear()
    move([...(m.turn === undefined ? current : turned(current, m.turn)), [m.u.id, m.v.id]])
  }
  function rotate(j: number, tile?: Tile) {
    snapshot()
    clear()
    move(turned(current, j), 'rotate')
    if (tile && tile.id !== selected?.id) choose(tile)
  }
  function tap(t: Tile, j: number) {
    const pair = partners.get(t.id)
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
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y
    if (Math.hypot(dx, dy) < 5 && !drag) return
    let closest = size * 0.71
    const result: Motion = { group: g.group, dx, dy }
    for (const m of g.targets) {
      if (m.i !== g.group && m.j !== g.group) continue
      const a = point(m.i, m.u),
        b = point(m.j, m.v)
      const sign = m.i === g.group ? 1 : -1
      const x = (b.x - a.x) * sign,
        y = (b.y - a.y) * sign
      // A direct drop counts even if the finger starts and ends at
      // opposite edges of the two tiles. Other letters still snap by proximity.
      if (
        (g.tile === m.u || g.tile === m.v) &&
        Math.abs(dx - x + g.offsetX) <= size / 2 &&
        Math.abs(dy - y + g.offsetY) <= size / 2
      )
        return { group: g.group, dx: x, dy: y, snap: m }
      if (m.turn !== undefined) continue
      const d = Math.hypot(dx - x, dy - y)
      if (d < closest) {
        closest = d
        result.snap = m
        result.dx = x
        result.dy = y
      }
    }
    return result
  }
  const advice =
    nextTurn !== undefined
      ? hint
        ? 'Tap the glowing group to turn it.'
        : 'Try turning a group to line up the letters.'
      : !suggestion
        ? 'This join blocks another group. Tap Undo to try a different crossing.'
        : hint && assist
          ? crossings.length > 1
            ? 'Line up both glowing pairs in one move.'
            : 'Join the two glowing ' + assist.u.letter + 's.'
          : partners.size
            ? 'Tap a glowing ' + selected?.letter + ' in another group to join.'
            : note ||
              (groups.length === 2 && current.length && !s.ring
                ? 'One last join. Drag either group by any letter.'
                : s.lesson)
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
            if (grip.current?.pointer !== e.pointerId) return
            const step = motion(e)
            grip.current = null
            if (!step) return
            moved.current = true
            if (step.snap) join(step.snap)
            else {
              slide(undefined)
              say('Overlap the same letter in a row and a column.')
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
            const focus = g.tiles.some(t => t.id === selected?.id)
            const target = (hint && nextTurn === j) || (assist && (assist.i === j || assist.j === j))
            const name = g.words.map(w => s.words[w.i]).join(', ')
            return (
              <div
                key={g.words[0].i}
                className={'gather-group' + (held ? ' held' : '') + (focus || target ? ' lit' : '')}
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
                  const marked =
                    (partners.size > 0 && selected?.id === t.id) ||
                    crossings.some(({ u, v }) => t.id === u.id || t.id === v.id) ||
                    partners.has(t.id)
                  return (
                    <button
                      key={t.id}
                      data-tile={t.id}
                      className={(t.writers.length > 1 ? 'cross ' : '') + (marked ? 'mark' : '')}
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
                        if (!e.isPrimary || e.button !== 0) return
                        moved.current = false
                        e.currentTarget.setPointerCapture(e.pointerId)
                        const rect = e.currentTarget.getBoundingClientRect()
                        grip.current = {
                          pointer: e.pointerId,
                          group: j,
                          tile: t,
                          targets: [...options, ...[...partners.values()].filter(m => m.turn !== undefined)],
                          x: e.clientX,
                          y: e.clientY,
                          offsetX: e.clientX - rect.left - rect.width / 2,
                          offsetY: e.clientY - rect.top - rect.height / 2,
                        }
                      }}
                      onClick={e => {
                        if (!e.detail || !moved.current) tap(t, j)
                      }}>
                      <span>{t.letter}</span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      {won ? <blockquote className="cg-reward">{s.line}</blockquote> : <p role="status">{advice}</p>}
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
