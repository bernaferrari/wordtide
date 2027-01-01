import { SolvedActions } from './SolvedActions'
import { Emblem } from './Emblem'
import { chapters } from './journey'
import { poster } from './poster'
import {
  useRef,
  useState,
  useMemo,
  useCallback,
  useLayoutEffect,
  useEffect,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { Check, Lightbulb, RotateCcw, Undo2 } from 'lucide-react'
import {
  bendIndex,
  changeKind,
  descriptions,
  impressions,
  put,
  startPage,
  suggest,
  type Page,
  type Study,
} from './words'
import { canAnimatePickup, pickup, Ribbon, type Flight } from './Ribbon'
import { bridgeSlots } from './River'
import { lights, Strips } from './Strips'
import { turnMarker } from './stroke'
import { playSound } from '../audio'
import { Rewind } from '../Rewind'
import { usePages } from './session'

const lessons: Partial<Record<Study['kind'], string>> = {
  nest: 'Encaixe a palavra menor dentro da maior, na mesma linha.',
  reverse: 'Toque na palavra sublinhada para invertê-la. Arraste para encaixar.',
  mirror: 'Os lados se refletem. Só um palíndromo atravessa a dobra.',
  shimmer: 'Toque na palavra sublinhada para rearranjar as letras.',
  bend: 'Siga a curva. Toque na palavra marcada para trocar uma letra.',
}
type Grab = {
  id: number
  i: number
  x: number
  y: number
  offset: number
  anchor: number
  threshold: number
  moved: boolean
  held: boolean
  flight?: Flight
  surfaces?: HTMLElement[]
  squareGrip?: { x: number; y: number; reflected: boolean; crossing: boolean; useColumn?: boolean }
  legal?: number[]
  cell?: number
  timer?: number
}

// Work in row coordinates, including for night prints where the board is transposed.
function squarePointer(grip: Grab['squareGrip'], x: number, y: number) {
  if (!grip) return { row: y, column: x }
  const dx = Math.abs(x - grip.x)
  const dy = Math.abs(y - grip.y)
  const sameX = Math.round(x) === Math.round(grip.x)
  const sameY = Math.round(y) === Math.round(grip.y)
  // Returning to the picked-up letter restores its original arm, even
  // after leaving the board. At the diagonal either arm can be pulled.
  if (sameX && sameY) grip.useColumn = undefined
  else if (grip.crossing) grip.useColumn ??= dx > dy
  else if (grip.reflected && !sameY && dy >= dx) grip.useColumn = false
  const useColumn = grip.useColumn ?? (grip.crossing ? dx > dy : grip.reflected)
  const row = useColumn ? x : y
  const start = useColumn ? grip.x : grip.y
  const delta = row - start
  const origin = Math.round(start)
  // Map the initial contact to the centre and the cell edges to themselves.
  // Once across a seam the preview and drop follow the pointer exactly.
  const distance = 0.5 - Math.sign(delta) * (start - origin)
  const position = Math.abs(delta) < distance ? origin + (0.5 * delta) / distance : row
  return { row: position, column: useColumn ? y : x }
}

// A square is two continuous strips. Measure the distance to each strip,
// so the gaps between letter centres never make a held word fold up.
function squareAim(s: Study, grab: Grab, x: number, y: number, previous?: number) {
  const legal = grab.legal!
  const vertical = s.slots[0].path[1] === s.width
  const { row, column } = vertical ? squarePointer(grab.squareGrip, y, x) : squarePointer(grab.squareGrip, x, y)
  const line = (j: number) => (vertical ? s.slots[j].path[0] % s.width : Math.floor(s.slots[j].path[0] / s.width))
  let slot: number | undefined
  let best = Infinity
  let onStrip = false
  for (const j of legal) {
    const path = s.slots[j].path
    const start = vertical ? Math.floor(path[0] / s.width) : path[0] % s.width
    const end = start + path.length - 1
    const axis = line(j)
    // Once the only possible crossing catches, keep it through a small
    // overshoot onto its neighbour. Leaving the square still releases it.
    const range = j !== previous ? 0.66 : legal.length === 1 ? 1.12 : 0.85
    const distance = (along: number, across: number) =>
      Math.hypot(Math.max(start - 0.5 - along, 0, along - end - 0.5), across - axis)
    const primary = distance(column, row)
    const reflected = distance(row, column)
    if (Math.min(primary, reflected) > range) continue
    const onRow = primary <= range
    // Between playable rows the visible strip follows the finger. Drop
    // on the nearer row and keep the last one only at an exact tie.
    const score = onRow ? primary : 1 + reflected - (j === previous ? 0.06 : 0)
    if (score > best || (score === best && j !== previous)) continue
    best = score
    slot = j
    onStrip = onRow
  }
  // Glide only across a shared edge between two playable rows. A blocked
  // neighbour or a hit on the reflection should hold the exact crossing.
  if (slot === undefined) return { slot, position: undefined }
  const axis = line(slot)
  const neighbour = axis + Math.sign(row - axis)
  const glide = onStrip && legal.some(j => line(j) === neighbour)
  return { slot, position: glide ? row : axis }
}

// Keep each row together when a strip leaves. If three words are above
// one, move the end nearest the vacancy, avoiding a diagonal across two words.
function drawerOrder(s: Study, page: Page) {
  const sorted = page.map((_, i) => i).sort((a, b) => s.words[a].at(-1)!.localeCompare(s.words[b].at(-1)!))
  const order = sorted.filter(i => page[i].slot < 0)
  // Collapse a 2×2 drawer by column so the right-hand word never sweeps
  // across the left-hand word when the first space empties.
  if (sorted.length === 4 && order.length < 4) {
    const [a, b, c, d] = sorted
    return { order: [a, c, b, d].filter(i => page[i].slot < 0) }
  }
  if (sorted.length !== 5 && sorted.length !== 6) return { order }
  const top = sorted.slice(0, 3).filter(i => page[i].slot < 0)
  const bottom = sorted.slice(3).filter(i => page[i].slot < 0)
  if (order.length === 4) {
    if (top.length === 3) {
      if (bottom[0] === sorted[3]) bottom.push(top.pop()!)
      else bottom.unshift(top.shift()!)
    } else if (bottom.length === 3) {
      if (top[0] === sorted[2]) top.unshift(bottom.shift()!)
      else top.push(bottom.pop()!)
    }
    return { order: [...top, ...bottom] }
  }
  return { order, shortTop: order.length === 5 && top.length === 2 }
}

// Stable keys let a repeated letter travel to its matching occurrence.
function Face({ word, twin }: { word: string; twin: string }) {
  const root = useRef<HTMLSpanElement>(null)
  const positions = useRef(new Map<HTMLElement, number>())
  useLayoutEffect(() => {
    const el = root.current!
    if (el.closest('.cg-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const previous = positions.current
    const next = new Map<HTMLElement, number>()
    for (const glyph of el.querySelectorAll('i')) next.set(glyph, glyph.offsetLeft)
    for (const [glyph, left] of next) {
      const prior = previous.get(glyph)
      if (!previous.size || prior === left) continue
      const dx = (prior ?? left) - left
      glyph.getAnimations().forEach(animation => animation.cancel())
      glyph.animate(
        [
          { transform: `translateX(${dx}px)`, opacity: prior === undefined ? 0 : 1 },
          { transform: `translate(${dx * 0.42}px, ${dx < 0 ? -6 : 6}px)`, opacity: 0.8 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 285, easing: 'cubic-bezier(.32,0,.17,1)' },
      )
    }
    positions.current = next
  }, [word])
  const single = changeKind([word, twin]) === 'bend'
  return (
    <span ref={root} className="cg-face" data-change={!single || undefined}>
      {[...word].map((letter, k) => (
        <i
          key={letter + word.slice(0, k).split(letter).length}
          data-change={(single && letter !== twin[k]) || undefined}>
          {letter}
        </i>
      ))}
    </span>
  )
}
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
  const [hover, point] = useState<number>()
  const [cursor, setCursor] = useState<number>()
  const [hint, show] = useState(false)
  const [note, say] = useState('')
  const [drag, float] = useState<{
    x: number
    y: number
    anchor: number
    slot?: number
    bend?: number
    returning: boolean
  }>()
  const [flight, fly] = useState<Flight>()
  const finish = useCallback(() => fly(undefined), [])
  const grip = useRef<Grab | null>(null)
  const handled = useRef(false)
  useEffect(() => () => window.clearTimeout(grip.current?.timer), [])
  const grid = useRef<HTMLDivElement>(null)
  const drawer = useRef<HTMLDivElement>(null)
  // Measure before the drawer rewraps, including a previous reflow that
  // is still moving. The board can also resize when the last row empties.
  const positions = useRef(new Map<HTMLElement, DOMRect>())
  function snapshot() {
    const board = grid.current!
    if (board.closest('.cg-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    positions.current.clear()
    for (const el of [board, ...(drawer.current?.querySelectorAll<HTMLElement>('.cg-strip') ?? [])])
      positions.current.set(el, el.getBoundingClientRect())
  }
  useLayoutEffect(() => {
    const elements = [...positions.current].filter(([el]) => el.isConnected)
    positions.current.clear()
    for (const [el] of elements) {
      for (const a of el.getAnimations({ subtree: true })) if (a.id === 'drawer') a.cancel()
    }
    const layout = elements.map(([el, from]) => ({ el, from, to: el.getBoundingClientRect() }))
    for (const { el, from, to } of layout) {
      const x = from.left - to.left + (from.width - to.width) / 2
      const y = from.top - to.top + (from.height - to.height) / 2
      if (Math.abs(x) + Math.abs(y) + Math.abs(from.width - to.width) < 1) continue
      const ratio = from.width / to.width
      const options = { id: 'drawer', duration: 220, easing: 'cubic-bezier(.24,.82,.26,1)' }
      el.animate(
        [{ transform: `translate(${x}px,${y}px) scale(${ratio},${from.height / to.height})` }, { transform: 'none' }],
        options,
      )
      if (el !== grid.current && Math.abs(ratio - 1) > 0.01)
        el.firstElementChild?.animate([{ transform: `scaleX(${1 / ratio})` }, { transform: 'none' }], options)
    }
  }, [page])
  const chapter = chapters.findIndex(c => c.pages.includes(s))
  const regular = chapter >= 0 && !id.includes('-')
  const night = id.startsWith('night.')
  const [heading, lesson] = descriptions[s.kind]
  const width = s.width
  const river = s.kind === 'bridge' && !night
  const bends = s.kind === 'bend' && !night
  const proposal = hint && !won ? suggest(s, page) : undefined
  const active = proposal?.i ?? chosen
  const ink = useMemo(() => impressions(s, page)!, [s, page])
  const visible = new Set(s.slots.flatMap(slot => slot.path.concat(slot.echo ?? [])))
  function legalSlots(i: number) {
    return s.slots.flatMap((_, j) => (impressions(s, put(page, i, j)) ? [j] : []))
  }
  const fits = active === undefined ? [] : legalSlots(active).map(j => ({ ...s.slots[j], j }))
  // Only the current choice restricts the gold paths. The animation
  // returning a dismissed word to the drawer has no destination to filter by.
  const guides =
    bends && proposal && proposal.slot >= 0
      ? [proposal.slot]
      : (river || bends) && chosen !== undefined && !proposal
        ? fits.map(f => f.j)
        : undefined
  // Centre both the marker and the letter on the arc. The square
  // pointer target stays in its original position.
  const turns = new Map<number, string>()
  if (s.kind === 'bend') {
    s.slots.forEach(({ path }, j) => {
      const k = bendIndex(path)
      if (k < 0 || (guides && !guides.includes(j) && !ink.has(path[k]))) return
      const cells = path.map(n => ({ x: n % width, y: Math.floor(n / width) }))
      const marker = turnMarker(cells, k)
      turns.set(path[k], `calc(var(--size) * ${marker.x - cells[k].x}) calc(var(--size) * ${marker.y - cells[k].y})`)
    })
  }
  function hit(n: number) {
    return fits.find(f => f.path.includes(n)) ?? fits.find(f => f.echo?.includes(n))
  }
  const slot = proposal?.slot ?? (drag ? drag.slot : (cursor ?? (hover !== undefined ? hit(hover)?.j : undefined)))
  // The gold thread describes the shape of the board. Only legal slots
  // can catch a word, but the other bends should still respond to a pointer.
  function bendAt(n: number) {
    if (!bends || ink.has(n)) return
    const j = s.slots.findIndex(({ path }) => path.includes(n) && bendIndex(path) >= 0)
    return j < 0 ? undefined : j
  }
  function bendAdvice(j: number, i?: number) {
    const size = s.slots[j].path.length
    if (i === undefined) return pt ? `A curva pede ${size} letras.` : `This bend takes ${size} letters.`
    const word = s.words[i][page[i].face]
    if (word.length !== size)
      return pt
        ? `${word} tem ${word.length} letras. A curva pede ${size}.`
        : `${word} has ${word.length} letters. This bend needs ${size}.`
    const other = s.words[i][1 - page[i].face]
    if (other && impressions(s, put(page, i, j, 1 - page[i].face)))
      return pt ? `Toque em ${word} para formar ${other}.` : `Tap ${word} to make ${other}.`
    return pt ? 'As letras precisam coincidir na curva.' : 'The letters on this bend need to match.'
  }
  const inspected = drag ? drag.bend : slot === undefined && hover !== undefined ? bendAt(hover) : undefined
  // Let the last crossing settle before the whole square turns gold.
  const solved = won && (s.kind !== 'square' || !flight)
  const carryingSquare = s.kind === 'square' && flight && drag
  const previewPage = carryingSquare
    ? put(page, flight.i, -1)
    : proposal?.slot === -1
      ? page
      : (proposal?.next ??
        (active !== undefined && (slot !== undefined || drag) ? put(page, active, slot ?? -1) : page))
  const shown = previewPage === page ? ink : impressions(s, previewPage)!
  function release() {
    window.clearTimeout(grip.current?.timer)
    for (const strip of grip.current?.surfaces ?? []) {
      if (!strip.style.transform) continue
      // Let a small nudge settle back even if it never became a drag.
      const transform = strip.style.transform
      strip.style.removeProperty('transform')
      strip.animate([{ transform }, { transform: 'none' }], {
        duration: 200,
        easing: 'cubic-bezier(.22,.8,.28,1)',
        composite: 'add',
      })
    }
    grip.current = null
    float(undefined)
  }
  function clear() {
    release()
    choose(undefined)
    point(undefined)
    setCursor(undefined)
    show(false)
    say('')
  }
  function restart() {
    clear()
    snapshot()
    reset()
  }
  function commit(next: Page) {
    clear()
    if (!impressions(s, next)) {
      say(pt ? 'As letras precisam coincidir.' : 'The letters need to agree.')
      return
    }
    if (next.some((p, i) => p.slot !== page[i].slot || p.face !== page[i].face)) {
      snapshot()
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
  function select(i: number, keep = false) {
    if (page[i].slot >= 0) return commit(put(page, i, -1))
    clear()
    if (!keep && s.words[i].length > 1) {
      if (flight?.i === i) finish()
      move(put(page, i, -1, 1 - page[i].face), 'rotate')
    } else {
      if (!keep && chosen === i) return
      playSound('pick')
    }
    choose(i)
  }
  function keyboardPick(i: number) {
    finish()
    select(i, true)
    const first = s.slots.findIndex((_, j) => impressions(s, put(page, i, j)))
    if (first >= 0) setCursor(first)
  }
  function transfer(i: number) {
    const { slot, face } = page[i]
    fly(pickup(s, grid.current!, i, s.words[i][face], slot, { x: 0, y: 0 }, 0))
  }
  function cell(n: number, pointer = false) {
    if (proposal) {
      commit(proposal.next)
      return
    }
    const match = hit(n)
    if (chosen !== undefined && match) {
      if (pointer && slot === undefined) transfer(chosen)
      commit(put(page, chosen, match.j))
      return
    }
    const bend = bendAt(n)
    if (bend !== undefined) return say(bendAdvice(bend, chosen))
    const i = ink.get(n)?.writers.at(-1)
    if (i !== undefined) {
      if (pointer) transfer(i)
      select(i)
    } else if (
      chosen !== undefined &&
      s.words[chosen].length > 1 &&
      s.slots.some((slot, j) => slot.path.includes(n) && impressions(s, put(page, chosen, j, 1 - page[chosen].face)))
    )
      say(pt ? 'Experimente a outra face.' : 'Tap the word to change it.')
    else say(pt ? 'Tente outro encaixe.' : 'Try a lit path or lift a word.')
  }
  function begin(
    e: PointerEvent,
    i: number,
    offset: number,
    cell?: number,
    anchor = (offset + 0.5) / s.words[i][0].length - 0.5,
  ) {
    if (won || !e.isPrimary || e.button || grip.current) return
    handled.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    const g: Grab = {
      id: e.pointerId,
      i,
      x: e.clientX,
      y: e.clientY,
      offset,
      anchor: Math.max(-0.46, Math.min(0.46, anchor)),
      cell,
      threshold: e.pointerType === 'touch' ? 10 : 5,
      moved: false,
      held: false,
    }
    if (s.kind === 'square') {
      const strip = e.currentTarget.closest<HTMLElement>('.cg-strip')
      const animate = canAnimatePickup(grid.current!)
      if (strip && animate) g.surfaces = [strip]
      else if (cell !== undefined) {
        const { path, echo } = s.slots[page[i].slot]
        const run = path.includes(cell) ? path : echo!
        const rect = e.currentTarget.getBoundingClientRect()
        const horizontal = run[1] - run[0] === 1
        const x = (e.clientX - rect.left) / rect.width
        const y = (e.clientY - rect.top) / rect.height
        const along = horizontal ? x : y
        const col = (cell % width) + x - 0.5
        const row = Math.floor(cell / width) + y - 0.5
        const vertical = path[1] - path[0] === width
        g.squareGrip = {
          x: vertical ? row : col,
          y: vertical ? col : row,
          reflected: run !== path,
          crossing: run === path && !!echo?.includes(cell),
        }
        g.anchor = Math.max(-0.46, Math.min(0.46, (offset + along) / run.length - 0.5))
        if (animate)
          g.surfaces = run.map(n => grid.current!.querySelector<HTMLElement>(`[data-cell-id="${n}"] .cg-letter`)!)
      }
    }
    grip.current = g
    if (cell === undefined && s.words[i].length > 1) {
      g.timer = window.setTimeout(() => {
        if (grip.current !== g || g.moved) return
        g.held = true
        choose(i)
        show(false)
        setCursor(undefined)
        point(undefined)
        say('')
        playSound('pick')
      }, 350)
    }
    return g
  }
  function aim(e: PointerEvent) {
    const grab = grip.current
    if (!grab || grab.id !== e.pointerId) return
    const dx = e.clientX - grab.x
    const dy = e.clientY - grab.y
    if (!grab.moved) {
      const distance = Math.hypot(dx, dy)
      // Preserve taps, but let the letters follow the first few pixels
      // on the strip that was actually pressed.
      const pull = grab.surfaces ? (0.75 * grab.threshold) / Math.max(grab.threshold, distance) : 0
      for (const el of grab.surfaces ?? [])
        el.style.setProperty('transform', `translate(${dx * pull}px,${dy * pull}px)`)
      if (distance < grab.threshold) return
      const { slot, face } = page[grab.i]
      grab.legal = legalSlots(grab.i)
      const bridges = river ? bridgeSlots(s).filter(j => grab.legal!.includes(j)) : []
      grab.flight = pickup(
        s,
        grid.current!,
        grab.i,
        s.words[grab.i][face],
        slot,
        grab,
        grab.anchor,
        bridges.length > 1 ? bridges : undefined,
      )
      // Dock measurements already include the nudge. Grid poses come
      // from the cell coordinates, so carry the visible offset across.
      if (grab.flight && slot >= 0 && pull) {
        const pose = grab.flight.origin
        const [x, y] = grab.squareGrip?.reflected ? [dy, dx] : [dx, dy]
        pose.points = pose.points.map(p => ({ x: p.x + x * pull, y: p.y + y * pull }))
      }
      grab.surfaces?.forEach(el => el.style.removeProperty('transform'))
      fly(grab.flight)
      grab.moved = true
    }
    window.clearTimeout(grab.timer)
    const rect = grid.current!.getBoundingClientRect(),
      unit = rect.width / width
    const x = (e.clientX - rect.left) / unit - 0.5,
      y = (e.clientY - rect.top) / unit - 0.5
    let target: number | undefined
    let position: number | undefined
    let returning = false
    if (s.kind === 'square') {
      const origin = page[grab.i].slot
      // The pointer crossing any edge releases both arms. Snap tolerance
      // applies only inside, even if a letter still overlaps the board.
      if (e.clientX < rect.left || e.clientX >= rect.right || e.clientY < rect.top || e.clientY >= rect.bottom) {
        returning = origin >= 0
      } else {
        const previous = drag || origin < 0 ? drag?.slot : origin
        const aim = squareAim(s, grab, x, y, previous)
        target = aim.slot
        position = aim.position
      }
    } else {
      let best = Infinity
      for (const j of grab.legal!) {
        const space = s.slots[j]
        for (const path of [space.path, space.echo ?? []])
          path.forEach((n, k) => {
            const dist = Math.hypot((n % width) - x, Math.floor(n / width) - y)
            const score =
              dist + Math.abs(k - grab.offset) * 0.08 + (path === space.path ? 0 : 0.14) - (drag?.slot === j ? 0.1 : 0)
            if (dist < 0.87 && score < best) {
              target = j
              best = score
            }
          })
      }
      if (page[grab.i].slot >= 0 && target === undefined) {
        const tray = drawer.current!.getBoundingClientRect()
        returning = tray.left >= rect.right ? e.clientX >= tray.left - 10 : e.clientY > rect.bottom + 8
      }
    }
    grab.flight?.follow({ x: e.clientX, y: e.clientY, position, lastSlot: target ?? grab.flight.pointer.lastSlot })
    const col = Math.round(x),
      row = Math.round(y)
    const bend = target === undefined && col >= 0 && col < width ? bendAt(row * width + col) : undefined
    return { x: e.clientX, y: e.clientY, anchor: grab.anchor, slot: target, bend, returning }
  }
  function follow(e: PointerEvent) {
    const a = aim(e)
    if (!a) return
    if (grip.current!.flight && drag && drag.slot === a.slot && drag.bend === a.bend && drag.returning === a.returning)
      return
    choose(grip.current!.i)
    point(undefined)
    setCursor(undefined)
    show(false)
    say('')
    float(a)
  }
  const hintOnly = !night && s.lesson === null
  const { order, shortTop } = drawerOrder(s, page)
  const returnLabel = pt ? 'Solte para devolver a palavra.' : 'Release to return the word.'
  function blockedAdvice(i: number) {
    const word = s.words[i][page[i].face]
    const flip = 1 - page[i].face
    const other = s.words[i][flip]
    if (other && s.slots.some((_, j) => impressions(s, put(page, i, j, flip))))
      return pt ? `Toque em ${word} para formar ${other}.` : `Tap ${word} to make ${other}.`
    if (s.kind === 'square') {
      const blocker = page.findIndex(
        (p, k) => p.slot >= 0 && k !== i && s.slots.some((_, j) => impressions(s, put(put(page, k, -1), i, j))),
      )
      if (blocker >= 0) {
        const placed = s.words[blocker][page[blocker].face]
        return pt ? `Mova ${placed} para encaixar ${word}.` : `Move ${placed} to make room for ${word}.`
      }
    }
    return pt ? 'Retire uma palavra do tabuleiro.' : 'Lift a word to make room.'
  }
  function advice() {
    if (drag?.returning && s.kind !== 'square') return returnLabel
    if (proposal) {
      const word = s.words[proposal.i][proposal.next[proposal.i].face]
      if (proposal.slot < 0) return (pt ? 'Retire ' : 'Lift ') + word
      if (!pt) {
        const current = page[proposal.i]
        const from = s.words[proposal.i][current.face]
        if (from !== word) return current.slot < 0 ? `Tap ${from} to make ${word}.` : `Change ${from} to ${word}.`
        if (bends && bendIndex(s.slots[proposal.slot].path) >= 0) return `Place ${word} on the gold path.`
        const bridges = river ? bridgeSlots(s) : []
        if (bridges.length === 2 && bridges.includes(proposal.slot)) {
          const side = s.slots[proposal.slot].path[0] < width ? 'upper' : 'lower'
          return `Place ${word} on the ${side} bridge.`
        }
      }
      return (pt ? 'Coloque ' : 'Place ') + word
    }
    if (inspected !== undefined && chosen !== undefined) return bendAdvice(inspected, chosen)
    if (note) return note
    if (chosen !== undefined && !fits.length) return blockedAdvice(chosen)
    if (cursor !== undefined)
      return pt ? 'Use as setas para escolher e Enter para encaixar.' : 'Arrows to choose. Enter to place.'
    if (hintOnly) return ''
    if (drag && s.kind === 'square') return s.lesson ?? lesson
    if (drag) {
      if (drag.slot === undefined)
        return pt ? 'Leve a palavra até um caminho iluminado.' : 'Move the word to a lit path.'
      return pt ? 'Solte para encaixar a palavra.' : 'Release to place the word.'
    }
    if (chosen !== undefined) {
      const word = s.words[chosen][page[chosen].face]
      if (bends && !pt && fits.some(f => bendIndex(f.path) >= 0)) return `Drag ${word} onto a path. It bends to fit.`
      return pt ? 'Arraste ' + word + ' ou toque em um caminho iluminado.' : 'Drag ' + word + ' or tap a lit path.'
    }
    if (night) return 'Pick up a word to light its paths.'
    return pt ? (s.lesson ?? lessons[s.kind]) : (s.coach?.(page) ?? s.lesson ?? lesson)
  }
  return (
    <section
      data-hint-only={hintOnly || undefined}
      data-rows={s.words.length > 3 ? 2 : 1}
      className={'cg-play cg-' + s.kind + (won ? ' cg-won' : '')}
      onKeyDown={e => {
        if (e.key === 'Escape') {
          clear()
          return
        }
        if (cursor === undefined || chosen === undefined) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          // The placed button will disappear. Keep keyboard focus in the drawer.
          const next = order[(order.indexOf(chosen) + 1) % order.length]
          if (next !== chosen) drawer.current?.querySelector<HTMLElement>('[data-strip="' + next + '"]')?.focus()
          commit(put(page, chosen, cursor))
        } else if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          const delta = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1
          const index = fits.findIndex(f => f.j === cursor)
          setCursor(fits[(index + delta + fits.length) % fits.length].j)
        } else if (e.key === 'Tab') setCursor(undefined)
      }}
      onPointerMove={follow}
      onPointerCancel={e => {
        if (grip.current?.id === e.pointerId) clear()
      }}
      onLostPointerCapture={e => {
        if (grip.current?.id === e.pointerId) clear()
      }}
      onPointerUp={e => {
        const g = grip.current
        if (!g || g.id !== e.pointerId) return
        const to = aim(e)
        release()
        if (!to) {
          if (g.cell !== undefined) cell(g.cell, true)
          else if (!g.held) select(g.i)
        } else if (to.slot !== undefined) commit(put(page, g.i, to.slot))
        else if (to.returning) commit(put(page, g.i, -1))
        else if (to.bend !== undefined) {
          clear()
          if (page[g.i].slot < 0) choose(g.i)
          say(bendAdvice(to.bend, g.i))
        } else {
          clear()
          if (s.kind === 'square' && !g.legal?.length) say(blockedAdvice(g.i))
        }
      }}>
      <header>
        <small>
          {regular && <Emblem chapter={chapter} />}
          {night ? 'Night print · ' + heading : pt ? 'Curiosidades' : heading}
        </small>
        <h1>{s.title}</h1>
      </header>
      <div className="cg-space" style={{ '--w': width, '--h': s.height } as CSSProperties}>
        <div ref={grid} className="cg-matrix" data-solved={solved || undefined} onPointerLeave={() => point(undefined)}>
          <Strips
            study={s}
            page={carryingSquare ? page : previewPage}
            placed={page}
            moving={flight?.i}
            guides={guides}
            inspected={inspected}
            preview={slot !== undefined && slot >= 0 ? active : undefined}
            visible={visible}
            night={night}
            won={solved}
          />
          {Array.from({ length: width * s.height }, (_, n) => {
            if (!visible.has(n)) return <span key={n} onPointerMove={() => point(undefined)} />
            const mark = shown.get(n)
            const layers = mark?.writers ?? []
            const preview = active !== undefined && slot !== undefined && slot >= 0 && layers.includes(active)
            const letter = mark?.letter ?? s.pins[n]
            const top = ink.get(n)?.writers.at(-1)
            // Keep the uncovered letter visible behind a returning square
            // until the moving strip hands its crossings back to the grid.
            const landing = s.kind === 'square' && flight && !drag && layers.includes(flight.i)
            const canPlace = chosen !== undefined && !!hit(n)
            const bright =
              canPlace && !(s.kind === 'square' && drag) && !preview && (slot === undefined || river || bends || !!drag)
            return (
              <button
                key={n}
                data-cell-id={n}
                data-beneath={landing ? (layers.some(i => i !== flight.i) ? letter : (s.pins[n] ?? '·')) : undefined}
                disabled={won}
                aria-label={[
                  (pt ? 'Linha ' : 'Row ') + (Math.floor(n / width) + 1),
                  (pt ? 'coluna ' : 'column ') + ((n % width) + 1),
                  letter,
                  canPlace && (pt ? 'Colocar ' : 'Place ') + s.words[chosen][page[chosen].face],
                  !won &&
                    !canPlace &&
                    top !== undefined &&
                    !preview &&
                    (pt ? 'Retirar ' : 'Lift ') + s.words[top][page[top].face],
                  s.folds.includes(n) && (pt ? 'curva' : 'bend'),
                  river && s.pins[n] && 'fixed',
                  river && s.water.includes(n) && 'bridge',
                ]
                  .filter(Boolean)
                  .join(' ')}
                className={[
                  mark && 'printed',
                  bright && 'cg-fit',
                  layers.length > 1 && 'cg-join',
                  s.pins[n] && 'cg-pin',
                  preview && 'cg-ghost',
                  proposal?.slot === -1 && ink.get(n)?.writers.includes(proposal.i) && 'cg-lift',
                  preview && layers.length > 1 && 'cg-lock',
                  s.folds.includes(n) && 'cg-turn',
                  s.water.includes(n) && 'cg-water',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onPointerMove={e => {
                  // A returning word can uncover a stationary pointer. Only
                  // deliberate mouse motion should override a keyboard preview.
                  if (
                    e.pointerType === 'mouse' &&
                    !grip.current &&
                    !hint &&
                    (chosen !== undefined || bends) &&
                    hover !== n
                  ) {
                    setCursor(undefined)
                    if (canPlace) say('')
                    point(n)
                  }
                }}
                onPointerDown={e => {
                  handled.current = false
                  if (top !== undefined) {
                    const { path, echo } = s.slots[page[top].slot]
                    begin(e, top, path.includes(n) ? path.indexOf(n) : (echo?.indexOf(n) ?? 0), n)
                  }
                }}
                onClick={e => {
                  if (!e.detail || !handled.current) cell(n, !!e.detail)
                }}>
                <span
                  className="cg-letter"
                  style={mark && turns.has(n) ? { translate: turns.get(n) } : undefined}
                  data-uncover={(carryingSquare && ink.get(n)?.writers.includes(flight.i)) || undefined}
                  data-arrival={
                    landing || (flight && !s.pins[n] && layers.length === 1 && layers[0] === flight.i) || undefined
                  }>
                  {letter || (bends && turns.has(n) ? null : '·')}
                </span>
                {layers.length > 1 && s.kind === 'nest' && <i />}
                {s.kind !== 'square' && ripple?.points.includes(n) && (
                  <b className="cg-wave" key={ripple.id} aria-hidden="true" />
                )}
              </button>
            )
          })}
        </div>
      </div>
      {flight && (
        <Ribbon
          key={flight.i}
          flight={flight}
          ink={ink}
          study={s}
          slot={drag ? (drag.slot ?? -1) : page[flight.i].slot}
          held={!!drag}
          finish={finish}
          onCatch={
            won
              ? undefined
              : (e, offset) => {
                  const g = begin(e, flight.i, offset)
                  if (!g) return
                  g.threshold = 0
                  follow(e)
                }
          }
        />
      )}
      {!flight && drag && active !== undefined && drag.slot === undefined && (
        <div
          className="cg-floating"
          style={{
            left: drag.x,
            top: drag.y,
            translate: -50 - drag.anchor * 100 + '% -50%',
            background: lights[active % lights.length],
          }}>
          {s.words[active][page[active].face]}
        </div>
      )}
      {!won ? (
        <div
          ref={drawer}
          className="cg-rack"
          role="group"
          aria-label={pt ? 'Palavras disponíveis' : 'Available words'}
          data-return={drag?.returning || undefined}
          data-short-top={shortTop || undefined}
          data-count={order.length}>
          {order.map(i => {
            const away = flight?.i === i && (!!drag || s.kind === 'square')
            const p = page[i],
              word = s.words[i][p.face],
              twin = s.words[i][1 - p.face],
              action = twin
                ? pt
                  ? `Toque para mudar para ${twin}. Arraste para encaixar ${word}.`
                  : `Tap to change to ${twin}. Drag to place ${word}.`
                : undefined
            return (
              <div
                key={i}
                data-arrival={(flight?.i === i && !away) || undefined}
                data-away={away || undefined}
                className={'cg-strip' + (active === i ? ' selected' : '') + (drag && active === i ? ' dragging' : '')}
                style={{ '--paint': lights[i % lights.length] } as CSSProperties}>
                <button
                  data-strip={i}
                  data-twin={twin}
                  aria-pressed={active === i}
                  aria-label={word}
                  aria-description={action}
                  title={action}
                  onContextMenu={e => e.preventDefault()}
                  onKeyDown={e => {
                    if (cursor === undefined && e.key.startsWith('Arrow')) {
                      e.preventDefault()
                      e.stopPropagation()
                      keyboardPick(i)
                    }
                  }}
                  onPointerDown={e => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    const fraction = (e.clientX - rect.left) / rect.width
                    begin(e, i, Math.floor(fraction * word.length), undefined, fraction - 0.5)
                  }}
                  onClick={e => {
                    if (!e.detail) select(i)
                  }}>
                  {twin ? (
                    <Face word={word} twin={twin} />
                  ) : (
                    <span>
                      {[...word].map((letter, k) => (
                        <i key={k}>{letter}</i>
                      ))}
                    </span>
                  )}
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <blockquote className={regular ? 'cg-reward' : ''}>{s.line}</blockquote>
      )}
      {!won && (
        <p role="status">
          {s.kind === 'square' ? (
            <>
              <span aria-hidden={!!drag?.returning}>{advice()}</span>
              <span aria-hidden={!drag?.returning}>{returnLabel}</span>
            </>
          ) : (
            advice()
          )}
        </p>
      )}
      {won ? (
        <SolvedActions
          next={next}
          last={id.startsWith('bonus.')}
          pt={pt}
          onPoster={() => poster(s, ink)}
          onRestart={restart}
        />
      ) : (
        <footer>
          <Rewind
            {...rewind}
            onSeek={n => {
              clear()
              rewind.onSeek(n)
            }}
            onUndo={() => {
              clear()
              snapshot()
              rewind.onUndo()
            }}
            pt={pt}
            disabled={!rewind.count}
            label={pt ? 'Desfazer' : 'Undo'}>
            <Undo2 />
          </Rewind>
          <button
            aria-label={pt ? 'Recomeçar' : 'Restart'}
            onClick={() => {
              clear()
              snapshot()
              reset()
            }}>
            <RotateCcw />
          </button>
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
        </footer>
      )}
    </section>
  )
}
