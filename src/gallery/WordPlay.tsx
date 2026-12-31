import { Emblem } from './Emblem'
import { chapters } from './journey'
import { poster } from './poster'
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import {
  Replace,
  ArrowLeftRight,
  Check,
  Download,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Undo2,
  ArrowRight,
} from 'lucide-react'
import { changeKind, descriptions, impressions, put, startPage, suggest, type Page, type Study } from './words'
import { lights, Strips } from './Strips'
import { playSound } from '../audio'
import { Rewind } from '../Rewind'
import { usePages } from './session'

const lessons: Partial<Record<Study['kind'], string>> = {
  nest: 'Encaixe a palavra menor dentro da maior, na mesma linha.',
  reverse: 'Toque na seta para inverter a palavra. Arraste até um cruzamento.',
  mirror: 'Os lados se refletem. Só um palíndromo atravessa a dobra.',
  shimmer: 'Toque no brilho para trocar as letras de lugar.',
  bend: 'Siga a curva. Toque na palavra marcada para trocar uma letra.',
}
type Grab = { id: number; i: number; x: number; y: number; offset: number }
export function WordPlay({ s, id, next, pt }: { s: Study; id: string; next: string; pt: boolean }) {
  const {
    current: page,
    move,
    won,
    reset,
    rewind,
    ripple,
  } = usePages(
    id,
    startPage(s),
    p => !!impressions(s, p),
    p => p.every(q => q.slot >= 0),
  )
  const [chosen, choose] = useState<number>()
  const [hint, show] = useState(false)
  const [note, say] = useState('')
  const [drag, float] = useState<{ x: number; y: number; slot?: number }>()
  const grip = useRef<Grab | null>(null)
  const handled = useRef(false)
  const grid = useRef<HTMLDivElement>(null)
  const chapter = chapters.findIndex(c => c.pages.includes(s))
  const regular = chapter >= 0 && !id.includes('-')
  const boundary = regular && chapters[chapter].pages.at(-1) === s
  const night = id.startsWith('night.')
  const [heading, lesson] = descriptions[s.kind]
  const width = s.width
  const proposal = hint && !won ? suggest(s, page) : undefined
  const active = proposal?.i ?? chosen
  const ink = impressions(s, page)!
  const visible = new Set(s.slots.flatMap(slot => slot.path.concat(slot.echo ?? [])))
  const fits =
    active === undefined
      ? []
      : s.slots.flatMap((slot, j) => (impressions(s, put(page, active, j)) ? [{ ...slot, j }] : []))
  const slot = proposal?.slot ?? drag?.slot
  const ghosts =
    slot !== undefined && slot >= 0 && active !== undefined
      ? impressions(s, proposal?.next ?? put(page, active, slot))
      : undefined
  function clear() {
    choose(undefined)
    show(false)
    say('')
    grip.current = null
    float(undefined)
  }
  function commit(next: Page) {
    clear()
    if (!impressions(s, next)) {
      say(pt ? 'As letras precisam coincidir.' : 'The letters need to agree.')
      return
    }
    if (next.some((p, i) => p.slot !== page[i].slot || p.face !== page[i].face)) {
      const added = next.some((p, i) => p.slot >= 0 && p.slot !== page[i].slot)
      const after = impressions(s, next)!
      const crossed = [...after].filter(
        ([n, c]) => c.writers.length > 1 && c.writers.length > (ink.get(n)?.writers.length ?? 0),
      )
      move(
        next,
        added && crossed.length ? 'match' : 'drop',
        crossed.map(([n]) => n),
      )
    }
  }
  function transform(i: number) {
    const p = page[i],
      other = put(page, i, p.slot, 1 - p.face)
    const next = impressions(s, other) ? other : put(page, i, -1, 1 - p.face)
    move(next, 'rotate')
    choose(next[i].slot < 0 ? i : undefined)
    show(false)
    say('')
  }
  function select(i: number) {
    if (page[i].slot >= 0) commit(put(page, i, -1))
    else if (chosen === i && s.words[i].length > 1) transform(i)
    else if (chosen === i) clear()
    else {
      choose(i)
      show(false)
      say('')
      playSound('pick')
    }
  }
  function cell(n: number) {
    if (proposal) {
      commit(proposal.next)
      return
    }
    const hit = fits.find(f => f.path.includes(n)) ?? fits.find(f => f.echo?.includes(n))
    if (chosen !== undefined && hit) {
      commit(put(page, chosen, hit.j))
      return
    }
    const i = ink.get(n)?.writers.at(-1)
    if (i !== undefined && chosen === undefined) select(i)
    else if (
      chosen !== undefined &&
      s.words[chosen].length > 1 &&
      s.slots.some((slot, j) => slot.path.includes(n) && impressions(s, put(page, chosen, j, 1 - page[chosen].face)))
    )
      say(pt ? 'Experimente a outra face.' : 'Try the other side of this strip.')
    else say(pt ? 'Tente outro encaixe.' : 'Try another opening. Tap a checked strip to lift it.')
  }
  function begin(e: PointerEvent, i: number, offset: number) {
    if (won || !e.isPrimary || e.button || grip.current) return
    handled.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    grip.current = { id: e.pointerId, i, x: e.clientX, y: e.clientY, offset }
  }
  function aim(e: PointerEvent) {
    const grab = grip.current
    if (!grab || grab.id !== e.pointerId || (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 5 && !drag)) return
    const rect = grid.current!.getBoundingClientRect(),
      unit = rect.width / width
    const x = (e.clientX - rect.left) / unit - 0.5,
      y = (e.clientY - rect.top) / unit - 0.5
    let best = Infinity,
      target: number | undefined
    for (const [j, space] of s.slots.entries()) {
      if (!impressions(s, put(page, grab.i, j))) continue
      for (const path of [space.path, space.echo ?? []])
        path.forEach((n, k) => {
          const dist = Math.hypot((n % width) - x, Math.floor(n / width) - y)
          const score = dist + Math.abs(k - grab.offset) * 0.08 + (path === space.path ? 0 : 0.14)
          if (dist < 0.87 && score < best) {
            target = j
            best = score
          }
        })
    }
    return { x: e.clientX, y: e.clientY, slot: target }
  }
  const order = page.map((_, i) => i).sort((a, b) => s.words[a].at(-1)!.localeCompare(s.words[b].at(-1)!))
  const advice = proposal
    ? (proposal.slot < 0 ? (pt ? 'Retire ' : 'Lift ') : pt ? 'Coloque ' : 'Place ') +
      s.words[proposal.i][proposal.next[proposal.i].face]
    : note ||
      (chosen !== undefined && !fits.length
        ? pt
          ? 'Toque na seta ou retire uma palavra.'
          : s.words[chosen].length > 1
            ? 'Try the other side, or lift a checked strip.'
            : 'Tap a checked strip to make room.'
        : night
          ? 'Pick up a strip to light its paths. Only the crossings stay lit.'
          : pt
            ? lessons[s.kind]
            : (s.coach?.(page) ?? s.lesson ?? lesson))
  return (
    <section
      className={'cg-play cg-' + s.kind + (won ? ' cg-won' : '')}
      onPointerMove={e => {
        const a = aim(e)
        if (!a) return
        choose(grip.current!.i)
        show(false)
        say('')
        float(a)
      }}
      onPointerCancel={clear}
      onLostPointerCapture={e => {
        if (grip.current?.id === e.pointerId) clear()
      }}
      onPointerUp={e => {
        const g = grip.current
        if (!g || g.id !== e.pointerId) return
        const to = aim(e)
        grip.current = null
        float(undefined)
        if (!to) {
          if ((e.target as HTMLElement).closest('[data-cell-id]')) select(g.i)
          else if (s.words[g.i].length > 1 && page[g.i].slot < 0) transform(g.i)
          else select(g.i)
        } else if (to.slot !== undefined) commit(put(page, g.i, to.slot))
        else if (page[g.i].slot >= 0 && e.clientY > grid.current!.getBoundingClientRect().bottom + 8)
          commit(put(page, g.i, -1))
        else choose(g.i)
      }}>
      <header>
        {regular && <Emblem chapter={chapter} />}
        <small>{night ? 'Night print · ' + heading : pt ? 'Curiosidades' : heading}</small>
        <h1>{s.title}</h1>
      </header>
      <div className="cg-space">
        <div ref={grid} className="cg-matrix" style={{ '--w': width, '--h': s.height } as CSSProperties}>
          <Strips study={s} page={page} visible={visible} night={night} won={won} />
          {Array.from({ length: width * s.height }, (_, n) => {
            if (!visible.has(n)) return <span key={n} />
            const mark = ink.get(n),
              shadow = ghosts?.get(n)
            const preview = shadow && shadow.writers.includes(active!)
            const letter = preview ? shadow.letter : (mark?.letter ?? s.pins[n])
            const layers = mark?.writers ?? [],
              top = layers.at(-1)
            const bright = fits.some(f => f.path.includes(n) || f.echo?.includes(n))
            return (
              <button
                key={n}
                data-cell-id={n}
                disabled={won}
                aria-label={[
                  (pt ? 'Linha ' : 'Row ') + (Math.floor(n / width) + 1),
                  (pt ? 'coluna ' : 'column ') + ((n % width) + 1),
                  letter,
                ].join(' ')}
                className={[
                  mark && 'printed',
                  bright && 'cg-fit',
                  layers.length > 1 && 'cg-join',
                  s.pins[n] && 'cg-pin',
                  preview && 'cg-ghost',
                  s.folds.includes(n) && 'cg-turn',
                  s.water.includes(n) && 'cg-water',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ '--paint': lights[(preview ? active! : (top ?? 0)) % lights.length] } as CSSProperties}
                onPointerDown={e => {
                  handled.current = false
                  if (top !== undefined && chosen === undefined && !hint) {
                    const { path, echo } = s.slots[page[top].slot]
                    begin(e, top, path.includes(n) ? path.indexOf(n) : (echo?.indexOf(n) ?? 0))
                  }
                }}
                onClick={e => {
                  if (!e.detail || !handled.current) cell(n)
                }}>
                <span className="cg-letter">
                  {night && !won && layers.length === 1 && !preview && !s.pins[n] ? '·' : letter || '·'}
                </span>
                {layers.length > 1 && s.kind === 'nest' && <i />}
                {ripple?.points.includes(n) && <b className="cg-wave" key={ripple.id} aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </div>
      {drag && active !== undefined && drag.slot === undefined && (
        <div className="cg-floating" style={{ left: drag.x, top: drag.y, background: lights[active % lights.length] }}>
          {s.words[active][page[active].face]}
        </div>
      )}
      {!won ? (
        <div className="cg-rack">
          {order.map(i => {
            const p = page[i],
              word = s.words[i][p.face],
              dual = changeKind(s.words[i])
            return (
              <div
                key={i}
                className={'cg-strip' + (p.slot >= 0 ? ' seated' : '') + (active === i ? ' selected' : '')}
                style={{ '--paint': lights[i % lights.length] } as CSSProperties}>
                <button
                  disabled={won}
                  data-strip={i}
                  data-twin={dual ? s.words[i][1 - p.face] : undefined}
                  aria-pressed={active === i}
                  aria-label={(p.slot >= 0 ? (pt ? 'Retirar ' : 'Lift ') : '') + word}
                  onPointerDown={e => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    begin(e, i, Math.floor(((e.clientX - rect.left) / rect.width) * word.length))
                  }}
                  onClick={e => {
                    if (!e.detail) select(i)
                  }}>
                  {p.slot >= 0 && <Check size={14} />}
                  <span key={word}>
                    {[...word].map((l, k) =>
                      dual === 'bend' && l !== s.words[i][1 - p.face][k] ? <u key={k}>{l}</u> : l,
                    )}
                  </span>
                </button>
                {dual && (
                  <button
                    className="cg-flip"
                    aria-label={(pt ? 'Transformar em ' : 'Change to ') + s.words[i][1 - p.face]}
                    onClick={() => transform(i)}>
                    {dual === 'shimmer' ? (
                      <Sparkles size={18} />
                    ) : dual === 'bend' ? (
                      <Replace size={18} />
                    ) : (
                      <ArrowLeftRight size={18} />
                    )}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <blockquote className={regular ? 'cg-reward' : ''}>{s.line}</blockquote>
      )}
      {!won && <p role="status">{advice}</p>}
      <footer>
        {!won && (
          <Rewind
            {...rewind}
            onSeek={n => {
              clear()
              rewind.onSeek(n)
            }}
            onUndo={() => {
              clear()
              rewind.onUndo()
            }}
            pt={pt}
            disabled={!rewind.count}
            label={pt ? 'Desfazer' : 'Undo'}>
            <Undo2 />
          </Rewind>
        )}
        <button
          aria-label={pt ? 'Recomeçar' : 'Restart'}
          onClick={() => {
            clear()
            reset()
          }}>
          <RotateCcw />
        </button>
        {won ? (
          <>
            <button onClick={() => poster(s, ink)}>
              <Download />
              {pt ? 'Salvar' : 'Poster'}
            </button>
            <a className="cg-main" href={next}>
              {pt ? 'Avançar' : boundary ? chapters[chapter + 1].title : 'Continue'}
              <ArrowRight />
            </a>
          </>
        ) : (
          <button
            className={hint ? 'cg-main' : ''}
            aria-label={hint ? (pt ? 'Aplicar' : 'Place') : pt ? 'Dica' : 'Hint'}
            onClick={() => {
              if (proposal) commit(proposal.next)
              else {
                clear()
                show(true)
                playSound('hint')
              }
            }}>
            {hint ? (
              <>
                <Check />
                {pt ? 'Aplicar' : 'Place'}
              </>
            ) : (
              <Lightbulb />
            )}
          </button>
        )}
      </footer>
    </section>
  )
}
