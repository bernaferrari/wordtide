import { ArrowDown, ArrowRight } from 'lucide-react'
import { contour } from '../game/contour'
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { Placement, Pos } from '../game/types'
import type { Move } from '../game/movement'
import { cells, samePlacement } from '../game/rules'
import { echoMove, inspectEcho, limits, tray, type Echo } from './echo'
import './echo.css'

type Props = {
  echo: Echo
  board: Placement[]
  hint: Move | null
  pt: boolean
  blocked: boolean
  onMove: (m: Move) => void
  clear: () => void
}

type Grip = {
  id: number
  index: number
  x: number
  y: number
  size: number
  left: number
  top: number
  pivot: number
}
type Preview = { move: Move; floating?: Placement }
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max))
const translate = ({ x, y }: Pos) => 'translate3d(calc(var(--cell) * ' + x + '),calc(var(--cell) * ' + y + '),0)'
const strip = (p: Placement, length: number) => ({ '--home': translate(p), '--length': length }) as CSSProperties
const tint = (i: number) => (i === 0 ? ' echo-gold' : ' echo-ice')
const address = ({ x, y }: Pos) => x + y * 9

// The top rack has room between the columns for a thumb. The gap before
// the reserve also marks the end of both beams.
function lane(e: Echo, x: number) {
  const n = e.sources.length
  const spare = n > e.goals[0].length
  const step = Math.min(2.1, (spare ? 6.35 : 6) / (n - 1))
  return 4 + (x - (n - 1) / 2) * step + (spare ? (x === n - 1 ? 0.34 : -0.34) : 0)
}
function display(e: Echo, p: Placement, i: number): Placement {
  if (i < e.sources.length) return { ...p, x: lane(e, p.x) }
  return p.y === 6 ? { ...p, y: 6.36 } : p
}

export function EchoBoard({ echo: e, board, hint, pt, blocked, onMove, clear }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const grip = useRef<Grip | null>(null)
  const [preview, setPreview] = useState<Preview>()
  const n = e.sources.length
  const count = e.goals[0].length
  const live = preview ? (echoMove(e, board, preview.move) ?? board) : board
  const { echoes, docks, won } = inspectEcho(e, live)
  const words = [...e.sources, ...echoes]
  const seated = inspectEcho(e, board).docks
  const goals = new Map<number, string>()
  e.slots.forEach((p, j) => cells(e.goals[j], p).forEach((q, k) => goals.set(address(q), e.goals[j][k])))
  const mask = Array.from({ length: 4 }, (_, y) =>
    Array.from({ length: 9 }, (_, x) => goals.has(address({ x, y: y + 8 }))),
  )
  const cross = e.anchor
    ? cells(e.anchor.word, e.anchor.at).find(c => goals.has(address(c)))!
    : { x: e.slots[1].x, y: e.slots[0].y }
  const crossKey = address(cross)
  const sockets = e.slots.map((p, j) => ({ p, j }))
  function move(index: number, to: Placement) {
    if (blocked) return
    if (echoMove(e, board, { index, to })) onMove({ index, to })
  }
  function cancel() {
    grip.current = null
    setPreview(undefined)
  }
  function begin(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (blocked || !event.isPrimary || event.button !== 0 || grip.current) return
    const box = grid.current!.getBoundingClientRect()
    const size = box.width / 9
    const p = display(e, board[index], index)
    const at = p.vertical ? (event.clientY - box.top) / size - p.y : (event.clientX - box.left) / size - p.x
    grip.current = {
      index,
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      pivot: clamp(Math.floor(at), 0, words[index].length - 1),
      left: box.left,
      top: box.top,
      size,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    clear()
  }
  function resolve(event: PointerEvent, g: Grip): Preview | undefined {
    const { index, size, pivot } = g
    const from = board[index]
    const dx = (event.clientX - g.x) / size,
      dy = (event.clientY - g.y) / size
    if (Math.hypot(dx, dy) < 0.16) return
    if (index < n) {
      const { low, high } = limits(e, index)
      const x = lane(e, from.x) + dx
      const closest = board
        .slice(0, n)
        .reduce((a, b) => (Math.abs(lane(e, a.x) - x) < Math.abs(lane(e, b.x) - x) ? a : b))
      const target =
        closest.x !== from.x ? { ...from, x: closest.x } : { ...from, y: clamp(Math.round(from.y + dy), low, high) }
      const snapX = lane(e, target.x)
      const pull = clamp(x, -0.12, 8.12)
      const snapY = target.y
      const floating = {
        x: Math.abs(pull - snapX) < 0.28 ? snapX : pull,
        y: target.x === from.x ? clamp(from.y + dy, low, high) : snapY,
        vertical: true,
      }
      return { move: { index, to: target }, floating }
    }
    const x = (event.clientX - g.left) / size - 0.5,
      y = (event.clientY - g.top) / size - 0.5
    const distance = (p: Placement) => {
      const line = cells(words[index], p)
      const to = (c: Pos) => Math.hypot(c.x - x, c.y - y)
      return Math.min(...line.map(to)) + 0.12 * to(line[pivot]) + (p.vertical === from.vertical ? 0 : 0.08)
    }
    const best = e.slots.toSorted((a, b) => distance(a) - distance(b))[0]
    if (distance(best) < 1.13) return { move: { index, to: best } }
    const original = display(e, from, index)
    const floating = {
      vertical: from.vertical,
      x: clamp(original.x + dx, 0, from.vertical ? 8 : 9 - count),
      y: clamp(original.y + dy, 0, from.vertical ? 12 - count : 11),
    }
    return { move: { index, to: y < 7.35 ? tray(e, index - n) : from }, floating }
  }
  function tap(i: number) {
    if (i < n) {
      const { low, high } = limits(e, i)
      move(i, { ...board[i], y: board[i].y === low ? high : board[i].y - 1 })
      return
    }
    const j = i - n,
      p = board[i]
    move(i, seated[j] < 0 ? tray(e, j, !p.vertical) : (e.slots.find(s => s.vertical !== p.vertical) ?? tray(e, j)))
  }
  function release(event: PointerEvent) {
    const g = grip.current
    if (!g || g.id !== event.pointerId) return
    const result = resolve(event, g)
    cancel()
    if (
      event.clientX < g.left - g.size ||
      event.clientX > g.left + 10 * g.size ||
      event.clientY < g.top - g.size ||
      event.clientY > g.top + 13 * g.size
    )
      return
    if (result) move(g.index, result.move.to)
    else tap(g.index)
  }
  function key(event: KeyboardEvent, i: number) {
    if (blocked) return
    if (event.key === 'Escape') {
      cancel()
      return
    }
    if (!event.key.startsWith('Arrow')) return
    event.preventDefault()
    const p = board[i],
      horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
    const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1
    if (i < n) move(i, { ...p, x: p.x + (horizontal ? delta : 0), y: p.y + (horizontal ? 0 : delta) })
    else if (event.key === 'ArrowUp') move(i, tray(e, i - n))
    else move(i, e.slots.find(q => q.vertical !== horizontal) ?? e.slots[0])
  }
  const across = pt ? 'horizontal' : 'across',
    down = pt ? 'vertical' : 'down'
  const label = e.goals.map((word, j) => word + ' ' + (e.slots[j].vertical ? down : across)).join(', ')
  const goalHint = hint && hint.index >= n ? e.slots.findIndex(p => samePlacement(p, hint.to)) : -1
  return (
    <div className="board-shell echo-shell">
      <div
        ref={grid}
        className="board echo-board"
        role="group"
        aria-label={(pt ? 'Forme ' : 'Make ') + label}
        onPointerDown={event => {
          if (event.target === event.currentTarget) clear()
        }}
        onPointerMove={event => {
          const g = grip.current
          if (g && g.id === event.pointerId) setPreview(resolve(event, g))
        }}
        onPointerUp={release}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={ev => {
          if (ev.key === 'Escape') cancel()
        }}>
        {e.sources.map((_, x) => {
          const i = live.findIndex((p, k) => k < n && p.x === x)
          const { low, high } = limits(e, i)
          return (
            <div
              key={x}
              className="echo-rail"
              aria-hidden="true"
              style={{
                transform: translate({ x: lane(e, x), y: low }),
                height: 'calc(var(--cell) * ' + (high - low + words[i].length) + ')',
              }}>
              {live[i].y > low && <i />}
              {live[i].y < high && <i className="bottom" />}
            </div>
          )
        })}
        {e.beams.map((beam, j) => {
          const start = lane(e, 0) + 0.5,
            end = lane(e, count - 1) + 0.5
          return (
            <div
              key={j}
              className={'echo-beam' + tint(j) + (beam < 0 ? ' reverse' : '')}
              aria-hidden="true"
              style={{
                transform: translate({ x: start - 0.99, y: Math.abs(beam) }),
                width: 'calc(var(--cell) * ' + (end - start + 1.98) + ')',
              }}>
              <i />
              <i />
            </div>
          )
        })}
        {docks.map((d, j) => {
          if (d < 0 || won || preview?.move.index === n + j || (!docks.every(k => k >= 0) && echoes[j] === e.goals[d]))
            return null
          const Arrow = e.slots[d].vertical ? ArrowDown : ArrowRight
          return (
            <span
              key={j}
              className={'echo-target' + tint(j)}
              aria-hidden="true"
              style={{
                transform: translate(display(e, tray(e, j), n + j)),
                width: 'calc(' + count + ' * var(--cell))',
              }}>
              <Arrow />
              {e.goals[d]}
            </span>
          )
        })}
        <svg className="echo-crossword" viewBox="0 0 900 400" aria-hidden="true">
          <path d={contour(mask)} vectorEffect="non-scaling-stroke" />
        </svg>
        {sockets.map(({ p, j }) => (
          <div
            key={j}
            aria-hidden="true"
            className={'echo-socket' + (p.vertical ? ' vertical' : '') + (goalHint === j ? ' echo-guide' : '')}
            style={strip(p, count)}>
            {cells(e.goals[j], p).map((q, k) =>
              address(q) === crossKey && (!!e.anchor || j === 1) ? null : (
                <span
                  key={k}
                  className="tile"
                  style={{ transform: translate({ x: p.vertical ? 0 : k, y: p.vertical ? k : 0 }) }}>
                  {e.goals[j][k]}
                </span>
              ),
            )}
          </div>
        ))}
        {e.anchor && (
          <div className="word fixed echo-anchor" style={strip(e.anchor.at, e.anchor.word.length)} aria-hidden="true">
            <span className="strip">
              {Array.from(e.anchor.word, (c, i) => (
                <span className="tile" key={i} style={{ transform: translate({ x: i, y: 0 }) }}>
                  <span className="face">{c}</span>
                </span>
              ))}
            </span>
          </div>
        )}
        {words.map((word, i) => {
          const top = i < n,
            j = i - n
          const pos = live[i],
            docked = !top && docks[j] >= 0
          const moving = preview?.move.index === i
          const p = (moving && preview.floating) || display(e, pos, i)
          const suggested = hint?.index === i || hint?.swap === i
          const sourceLabel = top
            ? (pt ? 'coluna ' : 'column ') +
              (pos.x + 1) +
              ', ' +
              (pos.x >= count ? (pt ? 'reserva' : 'reserve') : e.beams.map(b => word[Math.abs(b) - pos.y]).join(', '))
            : ''
          const outputLabel = top
            ? ''
            : (pt ? 'eco ' : 'echo ') +
              (j + 1) +
              ', ' +
              (docked ? (pt ? 'alvo ' : 'target ') + e.goals[docks[j]] : p.vertical ? down : across)
          return (
            <button
              key={i}
              type="button"
              data-word-index={i}
              data-word={word}
              className={[
                'word',
                top ? 'color-' + i : 'echo-output' + tint(j),
                p.vertical && 'vertical',
                moving && 'echo-held',
                moving && preview.floating && 'moving',
                suggested && 'suggested',
                docked && 'echo-seated',
              ]
                .filter(Boolean)
                .join(' ')}
              style={strip(p, word.length)}
              aria-label={word + ', ' + (top ? sourceLabel : outputLabel)}
              disabled={blocked}
              onPointerDown={ev => begin(ev, i)}
              onClick={ev => {
                if (ev.detail === 0) tap(i)
              }}
              onKeyDown={ev => key(ev, i)}>
              <span className="strip" aria-hidden="true">
                {Array.from(word, (c, k) => {
                  const beam = top && pos.x < count ? e.beams.findIndex(row => Math.abs(row) === pos.y + k) : -1
                  const target = docked && !(moving && preview.floating) ? e.goals[docks[j]][k] : undefined
                  const shared = target && address(cells(word, pos)[k]) === crossKey
                  return (
                    <span
                      key={k}
                      data-letter={k}
                      style={{ transform: translate({ x: k, y: 0 }) }}
                      className={[
                        'tile',
                        beam >= 0 && 'echo-lit' + tint(beam),
                        target && c !== target && 'echo-miss',
                        shared && c === target && 'echo-match',
                      ]
                        .filter(Boolean)
                        .join(' ')}>
                      <span className="face">{c}</span>
                    </span>
                  )
                })}
              </span>
            </button>
          )
        })}
        <span aria-live="polite" className="sr-only">
          {!preview && !won
            ? echoes
                .map((w, j) => w + (docks[j] >= 0 ? ', ' + (e.slots[docks[j]].vertical ? down : across) : ''))
                .join(', ')
            : ''}
        </span>
      </div>
    </div>
  )
}
