import { SolvedActions } from './SolvedActions'
import { Emblem } from './Emblem'
import { chapters } from './journey'
import { poster } from './poster'
import { useRef, useState, useCallback, useLayoutEffect, useEffect, type CSSProperties, type PointerEvent } from 'react'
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
  strip?: HTMLElement
  legal?: number[]
  cell?: number
  timer?: number
}

// A square is two continuous strips. Measure the distance to each strip,
// so the gaps between letter centres never make a held word fold up.
function squareAim(s: Study, legal: number[], x: number, y: number, previous?: number) {
  const vertical = s.slots[0].path[1] === s.width
  const row = vertical ? x : y
  const column = vertical ? y : x
  const line = (j: number) => (vertical ? s.slots[j].path[0] % s.width : Math.floor(s.slots[j].path[0] / s.width))
  const inside = row >= -0.5 && column >= -0.5 && row <= s.width - 0.5 && column <= s.width - 0.5
  if (!inside && previous === undefined) return { slot: undefined, slide: 0 }
  let slot: number | undefined
  let best = Infinity
  let slide = 0
  for (const j of legal) {
    const path = s.slots[j].path
    const start = vertical ? Math.floor(path[0] / s.width) : path[0] % s.width
    const end = start + path.length - 1
    const axis = line(j)
    // Once the only possible crossing catches, keep it through a small
    // overshoot onto its neighbour. Leaving the square still releases it.
    const range = j !== previous ? 0.66 : inside && legal.length === 1 ? 1.12 : 0.85
    const distance = (along: number, across: number) =>
      Math.hypot(Math.max(start - along, 0, along - end), across - axis)
    const primary = distance(column, row)
    const reflected = distance(row, column)
    if (Math.min(primary, reflected) > range) continue
    const onRow = primary <= range
    const score = (onRow ? primary : 1 + reflected) - (j === previous ? 0.06 : 0)
    if (score >= best) continue
    best = score
    slot = j
    slide = onRow ? row - axis : 0
  }
  // Glide only across a shared edge between two playable rows. A blocked
  // neighbour or a hit on the reflection should hold the exact crossing.
  if (slot !== undefined && slide) {
    const neighbour = line(slot) + Math.sign(slide)
    if (!legal.some(j => line(j) === neighbour)) slide = 0
  }
  return { slot, slide }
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
  const ink = impressions(s, page)!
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
    const strip = grip.current?.strip
    if (strip?.style.transform) {
      // Below the drag threshold the real button is still moving. Let it
      // settle alongside the selection highlight instead of jumping back.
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
    if (s.kind === 'square' && cell === undefined && canAnimatePickup(grid.current!)) {
      g.strip = e.currentTarget.closest<HTMLElement>('.cg-strip') ?? undefined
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
    if (!grab.moved) {
      const dx = e.clientX - grab.x
      const dy = e.clientY - grab.y
      const distance = Math.hypot(dx, dy)
      // Keep taps forgiving, but let the actual drawer strip move from the
      // first pixel. Pickup measures that shifted strip before it is hidden.
      if (grab.strip) {
        const pull = (0.75 * grab.threshold) / Math.max(grab.threshold, distance)
        grab.strip.style.transform = `translate(${dx * pull}px,${dy * pull}px)`
      }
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
      grab.strip?.style.removeProperty('transform')
      fly(grab.flight)
      grab.moved = true
    }
    window.clearTimeout(grab.timer)
    const rect = grid.current!.getBoundingClientRect(),
      unit = rect.width / width
    const x = (e.clientX - rect.left) / unit - 0.5,
      y = (e.clientY - rect.top) / unit - 0.5
    let target: number | undefined
    let slide = 0
    if (s.kind === 'square') {
      // On the way back through a blocked row, pick up the same gradual
      // pull as on the way out, even after the pointer left the board.
      const original = grab.cell !== undefined && grab.legal!.length === 1 ? page[grab.i].slot : undefined
      const aim = squareAim(s, grab.legal!, x, y, drag?.slot ?? original)
      target = aim.slot
      slide = aim.slide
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
    }
    grab.flight?.follow({ x: e.clientX, y: e.clientY, slide })
    const tray = drawer.current!.getBoundingClientRect()
    const returning =
      page[grab.i].slot >= 0 &&
      target === undefined &&
      (tray.left >= rect.right ? e.clientX >= tray.left - 10 : e.clientY > rect.bottom + 8)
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
    if (chosen !== undefined && !fits.length) {
      if (!pt) {
        const other = s.words[chosen][1 - page[chosen].face]
        if (other && s.slots.some((_, j) => impressions(s, put(page, chosen, j, 1 - page[chosen].face))))
          return `Tap ${s.words[chosen][page[chosen].face]} to make ${other}.`
        return 'Lift a word to make room.'
      }
      if (s.words[chosen].length > 1) return 'Toque na palavra para mudá-la ou retire outra.'
      return 'Retire uma palavra do tabuleiro.'
    }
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
    return pt ? lessons[s.kind] : (s.coach?.(page) ?? s.lesson ?? lesson)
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
        } else clear()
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
                  if (top !== undefined && !hint) {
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
            const away = flight?.i === i && (!!drag || (s.kind === 'square' && flight.originSlot < 0))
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
        <SolvedActions next={next} pt={pt} onPoster={() => poster(s, ink)} onRestart={restart} />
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
