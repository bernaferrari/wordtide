import { useRef, useState, type PointerEvent } from 'react'
import { ArrowRight, Check, Copy, Link2, Pencil, Play, RotateCcw, Undo2, X, HelpCircle } from 'lucide-react'
import {
  cleared,
  colors,
  encode,
  glassStart,
  pigments,
  playable,
  replay,
  stroke,
  type Glass,
  type Hue,
  type Stroke,
  type WindowPane,
} from './glass'
import { Flower, Token } from './Art'
import { read, usePages } from './session'
import { remember } from '../shores/save'
import { Rewind } from '../Rewind'
import { playSound } from '../audio'

const name = (h: Hue) => colors[h][0] + ' ' + colors[h][2]
function Goals({ g, remove }: { g: Glass; remove?: (i: number) => void }) {
  return (
    <div className="cg-goals">
      <Flower g={g} />
      {g.petals.map((h, i) => (
        <button
          key={i}
          disabled={!remove}
          aria-label={(remove ? 'Remove ' : g.filled[i] ? 'Painted ' : 'Goal ') + name(h)}
          onClick={() => remove?.(i)}>
          <Token h={h} />
          {g.filled[i] && <Check />}
        </button>
      ))}
    </div>
  )
}
type Drag = { from: number; at: number; x: number; y: number }
function Surface({
  g,
  select,
  chosen,
  moving,
  hover,
  onDrag,
  edit,
  bloom,
}: {
  g: Glass
  select: (n: number) => void
  chosen?: number
  moving?: (a: number, b: number) => void
  hover?: Drag
  onDrag?: (v?: Drag) => void
  edit?: boolean
  bloom?: Hue
}) {
  const grab = useRef<{ id: number; x: number; y: number; from: number } | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const skip = useRef(false)
  const thread = g.pieces.filter(p => p.tie)
  const target = hover && stroke(g, [hover.from, hover.at])
  const held = hover && g.pieces.find(p => p.at === hover.from)
  const mate = !edit && held?.tie && thread.find(p => p !== held)
  function drag(e: PointerEvent) {
    const p = grab.current
    if (!p || p.id !== e.pointerId || (!hover && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5)) return
    const r = board.current!.getBoundingClientRect()
    const x = ((e.clientX - r.left) * 5) / r.width,
      y = ((e.clientY - r.top) * 5) / r.height
    return {
      from: p.from,
      at: x < 0 || x >= 5 || y < 0 || y >= 5 ? -1 : Math.floor(y) * 5 + Math.floor(x),
      x: x - 0.5,
      y: y - 0.5,
    }
  }
  function pos(n: number) {
    const x = n % 5,
      y = Math.floor(n / 5)
    if (hover && (hover.from === n || (mate && mate.at === n))) {
      const snap = target && g.pieces.some(p => p.at === hover.at)
      const tx = snap ? hover.at % 5 : hover.x,
        ty = snap ? Math.floor(hover.at / 5) : hover.y
      return [x + tx - (hover.from % 5), y + ty - Math.floor(hover.from / 5)]
    }
    return [x, y]
  }
  return (
    <div
      className="cg-window"
      ref={board}
      onPointerMove={e => {
        const d = drag(e)
        if (d) onDrag?.(d)
      }}
      onPointerUp={e => {
        if (grab.current?.id !== e.pointerId) return
        const d = drag(e)
        grab.current = null
        onDrag?.()
        if (d) {
          skip.current = true
          if (d.at >= 0) moving?.(d.from, d.at)
        }
      }}
      onLostPointerCapture={e => {
        if (grab.current?.id === e.pointerId) {
          grab.current = null
          onDrag?.()
        }
      }}
      onPointerCancel={() => {
        grab.current = null
        onDrag?.()
      }}>
      {bloom && <i className="cg-bloom" key={g.pieces.length} style={{ background: colors[bloom][1] }} />}
      {thread.length === 2 && (
        <svg className="cg-thread" viewBox="-.5 -.5 5 5">
          <polyline
            points={thread.map(t => pos(t.at).join(',')).join(' ')}
            fill="none"
            stroke="#123f43"
            strokeDasharray=".12 .08"
            strokeWidth=".04"
          />
        </svg>
      )}
      {Array.from({ length: 25 }, (_, n) => {
        const piece = g.pieces.find(p => p.at === n),
          [x, y] = pos(n)
        const mark = hover?.at === n && n !== hover.from
        const split =
          target &&
          held &&
          piece &&
          (held.h === 'p' || piece.h === 'p') &&
          target.next.pieces.find(p => p.at === held.at)
        const tip = target?.bloom ?? target?.next.pieces.find(p => p.at === n)?.h
        return (
          <button
            key={n}
            data-at={n}
            className={[
              piece && 'cg-piece',
              piece?.glass && 'cg-glass',
              mark && (edit || target ? 'cg-good' : 'cg-bad'),
              chosen === n && 'cg-selected',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label={[
              piece ? name(piece.h) : 'Empty',
              piece?.glass ? 'opens with ' + name(piece.glass) : '',
              piece?.tie ? 'tethered' : '',
              'row ' + (1 + Math.floor(n / 5)) + ' column ' + ((n % 5) + 1),
            ]
              .filter(Boolean)
              .join(', ')}
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0 || grab.current) return
              skip.current = false
              if (!piece || (!edit && piece.glass) || !moving) return
              e.currentTarget.setPointerCapture(e.pointerId)
              grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: n }
            }}
            onClick={e => {
              if (!e.detail || !skip.current) select(n)
              skip.current = false
            }}>
            {piece ? (
              <span
                className="cg-shape"
                style={{
                  transform: `translate(${(x - (n % 5)) * 100}%,${(y - Math.floor(n / 5)) * 100}%)`,
                  zIndex: held === piece ? 5 : mate === piece ? 4 : 1,
                }}>
                <Token h={piece.h} />
                {piece.glass && (
                  <b>
                    <Token h={piece.glass} />
                  </b>
                )}
                {piece.tie && <Link2 size={16} />}
              </span>
            ) : (
              <i />
            )}
            {mark && target && piece && (
              <strong>
                {split && <Token h={split.h} />}
                {tip ? <Token h={tip} /> : <X />}
              </strong>
            )}
          </button>
        )
      })}
    </div>
  )
}
function Proof({ text }: { text: string }) {
  const [show, set] = useState(false),
    [copied, copy] = useState(false)
  const url = new URL('?glass=shared#' + text, location.href).href
  const value = location.protocol === 'file:' ? text : url
  return (
    <div className="cg-proof">
      <button
        className="cg-main"
        onClick={async () => {
          set(true)
          try {
            await navigator.clipboard.writeText(value)
            copy(true)
          } catch {
            /* Selection below is also available offline. */
          }
        }}>
        {copied ? <Check /> : <Copy />}
        {copied ? 'Copied' : location.protocol === 'file:' ? 'Copy code' : 'Copy link'}
      </button>
      {show && <input readOnly value={value} aria-label="Puzzle link or code" onFocus={e => e.target.select()} />}
    </div>
  )
}
export function Tideglass({ pane, id, next, back }: { pane: WindowPane; id: string; next: string; back?: () => void }) {
  const { start, title, lesson } = pane
  const valid = (path: Stroke[]) => Array.isArray(path) && !!replay(start, path)
  const { current: path, move, won, reset, rewind } = usePages<Stroke[]>(id, [], valid, p => cleared(replay(start, p)!))
  const g = replay(start, path)!
  const [chosen, choose] = useState<number>()
  const [hover, onDrag] = useState<Drag>()
  const [note, say] = useState('')
  const [help, open] = useState(false)
  const [bloom, shine] = useState<Hue>()
  function clear() {
    choose(undefined)
    onDrag(undefined)
    say('')
    shine(undefined)
  }
  function merge(from: number, to: number) {
    clear()
    if (from === to || won) return
    const result = stroke(g, [from, to])
    if (!result) {
      say('Try a different pairing or leave room for the thread.')
      return
    }
    if (back && path.length >= 900) {
      say('Restart for a shorter share code.')
      return
    }
    shine(result.bloom)
    move([...path, [from, to]], g.pieces.some(p => p.at === to) ? 'match' : 'drop')
  }
  function tap(n: number) {
    const p = g.pieces.find(p => p.at === n)
    if (p?.glass) {
      say('Paint the ' + name(p.glass).toLowerCase() + ' to release this piece.')
      return
    }
    if (chosen !== undefined) merge(chosen, n)
    else if (p) {
      choose(n)
      say('Tap a second shape to combine, or an empty spot to move.')
    }
  }
  const preview = hover && stroke(g, [hover.from, hover.at])
  const blocked = !won && !g.pieces.some(a => g.pieces.some(b => stroke(g, [a.at, b.at])))
  const proof = won && back && encode(start, path)
  return (
    <section className={'cg-play cg-color' + (won ? ' cg-won' : '')}>
      <header>
        <small>Tideglass</small>
        <h1>{title}</h1>
      </header>
      <Goals g={g} />
      <div className="cg-space">
        {won ? (
          <div className="cg-finish">
            <Flower g={g} />
          </div>
        ) : (
          <Surface {...{ g, chosen, hover, onDrag, bloom }} select={tap} moving={merge} />
        )}
      </div>
      <p role="status">
        {won
          ? 'Every petal is painted.'
          : preview?.bloom
            ? 'Paint ' + name(preview.bloom).toLowerCase()
            : note || (blocked ? 'No pairs left. Undo a move to try another mix.' : lesson)}
      </p>
      <footer>
        {!won && (
          <Rewind
            label="Undo"
            {...rewind}
            disabled={!path.length}
            onSeek={n => {
              clear()
              rewind.onSeek(n)
            }}
            onUndo={() => {
              clear()
              rewind.onUndo()
            }}>
            <Undo2 />
          </Rewind>
        )}
        <button
          onClick={() => {
            clear()
            reset()
          }}
          aria-label="Restart">
          <RotateCcw />
        </button>
        {back && (
          <button
            onClick={() => {
              reset()
              back()
            }}>
            <Pencil />
            Edit
          </button>
        )}
        {!won ? (
          <button aria-label="Mixing guide" onClick={() => open(true)}>
            <HelpCircle />
          </button>
        ) : proof ? (
          <Proof text={proof} />
        ) : (
          <a className="cg-main" href={next}>
            Continue
            <ArrowRight />
          </a>
        )}
      </footer>
      {help && (
        <dialog
          className="cg-guide"
          ref={d => {
            if (d && !d.open) d.showModal()
          }}
          onCancel={() => open(false)}>
          <h2>Mixing guide</h2>
          <p>
            Paint every symbol above the window and use up all the pieces. Pair twins, or mix two different pigments.
          </p>
          {['byg', 'brv', 'ryo'].map(pair => (
            <div key={pair}>
              {[...pair].map((h, i) => (
                <span key={h}>
                  {i === 1 ? '+' : i === 2 ? '=' : ''}
                  <Token h={h as Hue} />
                </span>
              ))}
            </div>
          ))}
          <p>
            A prism splits a blend. A pearl copies a color. A black cross erases both shapes. Glass opens when its small
            symbol blooms. A thread pulls both pieces until one meets another shape.
          </p>
          <button autoFocus className="cg-main" onClick={() => open(false)}>
            Back to play
          </button>
        </dialog>
      )}
    </section>
  )
}
const draftKey = 'wordtide.glass.draft.1'
export function Workshop() {
  const [g, save] = useState<Glass>(() => {
    const draft = read<Glass | undefined>(draftKey, undefined)
    return draft &&
      Array.isArray(draft.pieces) &&
      draft.pieces.every(p => p && Object.hasOwn(colors, p.h) && (!p.glass || Object.hasOwn(colors, p.glass))) &&
      Array.isArray(draft.petals) &&
      draft.petals.every(h => Object.hasOwn(colors, h)) &&
      Array.isArray(draft.filled)
      ? draft
      : glassStart('b11 y13', 'g')
  })
  const [tone, pick] = useState<Hue>('r')
  const [tool, set] = useState('Paint')
  const [testing, test] = useState(false)
  const [hover, onDrag] = useState<Drag>()
  function edit(pieces: Glass['pieces'], petals = g.petals) {
    const next = { pieces, petals, filled: petals.map(() => false) }
    save(next)
    remember(draftKey, next)
    playSound('tap')
  }
  function change(at: number) {
    const other = g.pieces.filter(p => p.at !== at)
    if (tool === 'Paint' && other.length < 16) edit([...other, { at, h: tone }])
    if (tool === 'Lift') edit(other)
    if (tool === 'Glass' && pigments.includes(tone))
      edit(g.pieces.map(p => (p.at === at ? { at, h: p.h, glass: p.glass === tone ? undefined : tone } : p)))
    if (tool === 'Tie') edit(g.pieces.map(p => (p.at === at ? { at, h: p.h, tie: !p.tie } : p)))
  }
  if (testing)
    return (
      <Tideglass
        pane={{ title: 'Test print', lesson: 'Paint every petal and clear the window to share.', start: g }}
        id={'test.' + JSON.stringify(g)}
        next="?glass"
        back={() => test(false)}
      />
    )
  return (
    <section className="cg-play cg-color cg-editor">
      <header>
        <small>Tideglass</small>
        <h1>Workshop</h1>
      </header>
      <Goals
        g={g}
        remove={i =>
          edit(
            g.pieces,
            g.petals.filter((_, j) => j !== i),
          )
        }
      />
      <div className="cg-space">
        <Surface
          g={g}
          select={change}
          edit
          hover={hover}
          onDrag={onDrag}
          moving={(from, at) =>
            edit(g.pieces.map(p => (p.at === from ? { ...p, at } : p.at === at ? { ...p, at: from } : p)))
          }
        />
      </div>
      <div className="cg-tools">
        {(Object.keys(colors) as Hue[]).map(h => (
          <button
            key={h}
            aria-label={name(h)}
            aria-pressed={tone === h}
            onClick={() => {
              pick(h)
              if (tool !== 'Glass') set('Paint')
            }}>
            <Token h={h} />
          </button>
        ))}
      </div>
      <div className="cg-tools">
        {['Paint', 'Lift', 'Glass', 'Tie'].map(t => (
          <button key={t} aria-pressed={tool === t} onClick={() => set(t)}>
            {t}
          </button>
        ))}
        <button
          disabled={!pigments.includes(tone) || g.petals.length >= 8}
          onClick={() => edit(g.pieces, [...g.petals, tone])}>
          + Petal
        </button>
      </div>
      <p>
        {tool === 'Glass'
          ? 'Choose a pigment, then tap a piece to set its release color.'
          : tool === 'Tie'
            ? 'Tap two pieces to join them. Tap again to untie.'
            : tool === 'Lift'
              ? 'Tap a piece or a goal above the window to remove it.'
              : 'Choose a shape and tap a spot. Drag to move it. Tap a goal to remove it.'}
      </p>
      <footer>
        <button onClick={() => edit([], [])}>Clear</button>
        <button className="cg-main" disabled={!playable(g)} onClick={() => test(true)}>
          <Play />
          Test & share
        </button>
      </footer>
    </section>
  )
}
