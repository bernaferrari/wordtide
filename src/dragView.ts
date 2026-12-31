import { colorClass } from './game/tones'
import { litCells } from './game/drag'
import type { Drag, Gesture } from './game/drag'
import { keyOf } from './game/movement'
import { partner } from './game/pieces'
import { cells, samePlacement } from './game/rules'
import type { Level, Placement, Pos } from './game/types'

export type Pickup = Pick<Gesture, 'index' | 'targets'> & {
  level: Level
  guided: boolean
  from: Placement
  cluster?: number[]
  board?: Placement[]
  exchanges: number[]
}

export function translate({ x, y }: Pos) {
  return `translate3d(calc(var(--cell) * ${x}), calc(var(--cell) * ${y}), 0)`
}

// React owns the resting layout. Paint temporary placements and marks
// between pickup and release without rerendering the board.
export function dragView(grid: HTMLElement, { level, index, from, targets, guided, board }: Pickup) {
  const strips = Array.from(grid.querySelectorAll<HTMLElement>('.word.held'), word => ({
    word,
    main: Number(word.dataset.wordIndex) === index,
    tiles: Array.from(word.querySelectorAll<HTMLElement>('.tile')),
  }))
  const outlines = grid.querySelectorAll<HTMLElement>('.outline')
  const stationary = grid.querySelectorAll<HTMLElement>('.word:not(.held) .tile')
  const dots = grid.querySelectorAll('.dots circle')
  const slots = grid.querySelector('.slots')
  slots?.classList.add(colorClass(level, index))
  let lit = new Set<number>()

  function markCrossings(options: Gesture['targets']) {
    lit = litCells(options)
    for (const tile of stationary) tile.classList.toggle('joinable', lit.has(Number(tile.dataset.cell)))
  }
  if (guided) markCrossings(targets)

  // Open slots stay visible for the whole grab. Only the crossing cues
  // follow the snap, so passing over a word doesn't erase the other fits.
  if (slots && (guided || !level.voyage)) {
    const marks = new Set<number>()
    const rects: SVGRectElement[] = []
    function add(i: number, to: Placement) {
      const word = level.words[i]
      for (const p of cells(word, to)) marks.add(keyOf(p))
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('x', String(to.x * 100 + 9.5))
      rect.setAttribute('y', String(to.y * 100 + 9.5))
      rect.setAttribute('width', String((to.vertical ? 1 : word.length) * 100 - 19))
      rect.setAttribute('height', String((to.vertical ? word.length : 1) * 100 - 19))
      rect.setAttribute('rx', '40.5')
      rects.push(rect)
    }
    for (const { to } of targets) {
      add(index, to)
      const other = partner(level, index, to)
      if (other) add(other.index, other.to)
    }
    slots.replaceChildren(...rects)
    for (const dot of dots) dot.classList.toggle('length-match', marks.has(Number(dot.getAttribute('data-cell'))))
  }

  // Let the second word preview the return trip. Keep its real placement
  // intact until release so moving away or cancelling needs no undo.
  let displaced: HTMLElement | null = null
  function exchange(swap?: number) {
    if (displaced) {
      displaced.style.removeProperty('transform')
      delete displaced.dataset.exchange
      displaced = null
    }
    if (swap === undefined) return
    displaced = grid.querySelector<HTMLElement>('[data-word-index="' + swap + '"]')!
    displaced.dataset.exchange = from.vertical ? 'down' : 'across'
    displaced.style.transform = translate(from)
  }

  function paint(drag: Drag, previous?: Drag) {
    if (drag.swap !== previous?.swap) exchange(drag.swap)
    const { position, target, valid, snapped } = drag
    const changed = !previous || previous.snapped !== snapped || !samePlacement(previous.target, target)
    if (previous && !changed && samePlacement(previous.position, position)) return
    if (!guided && changed && (snapped || previous?.snapped)) {
      markCrossings(snapped ? targets.filter(t => t.to === target) : [])
    }
    const pair = partner(level, index, position)
    const other = partner(level, index, target)
    let n = 0
    for (const { word, tiles, main } of strips) {
      const base = board?.[Number(word.dataset.wordIndex)]
      const relative = (v: Placement) =>
        base ? { ...base, x: base.x + v.x - from.x, y: base.y + v.y - from.y } : undefined
      const p = main ? position : (relative(position) ?? pair!.to)
      word.style.transform = translate(p)
      if (!changed) continue
      if (!previous) word.classList.add('moving')
      word.classList.toggle('vertical', p.vertical)
      word.classList.toggle('snapped', snapped)
      word.classList.toggle('invalid', !valid)
      const to = main ? target : (relative(target) ?? other!.to)
      for (const [i, tile] of tiles.entries()) {
        const cell = { x: to.x + (to.vertical ? 0 : i), y: to.y + (to.vertical ? i : 0) }
        const outline = outlines[n++]
        outline.style.transform = translate(cell)
        if (previous?.valid !== valid) outline.className = valid ? 'outline allowed' : 'outline forbidden'
        tile.classList.toggle('joining', valid && lit.has(keyOf(cell)))
      }
    }
  }

  function clear() {
    exchange()
    for (const { word, tiles } of strips) {
      word.style.removeProperty('transform')
      for (const tile of tiles) {
        tile.classList.remove('joining')
      }
    }
    markCrossings([])
    slots?.replaceChildren()
    for (const dot of dots) dot.classList.remove('length-match')
    slots?.classList.remove(colorClass(level, index))
  }
  return { paint, clear }
}
