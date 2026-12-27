// A strip has three lives: the miniature in Levels, the word on the board
// and a word in the story. Keep its center and direction across each handoff.
type Origin = { x: number; y: number; length: number; width: number; angle: number; carry?: boolean }
export type Flight = { kind: 'intro' | 'preview' | 'next' | 'reset' | 'undo'; from: Origin[]; fold?: boolean }
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const glide = 'cubic-bezier(.2,.78,.25,1)'
const center = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
const words = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('.word'))

function pose(word: HTMLElement): Origin {
  const rect = word.getBoundingClientRect()
  const cell = Math.min(rect.width, rect.height)
  return {
    ...center(rect),
    length: Math.max(rect.width, rect.height) - 0.19 * cell,
    width: 0.81 * cell,
    angle: word.classList.contains('vertical') ? 90 : 0,
  }
}

export function returning(board: HTMLElement, kind: 'reset' | 'undo' | 'next'): Flight {
  if (reduced()) return { kind, from: [] }
  // If Undo interrupts a reset or a turn, start from the two ends of
  // the moving strip, not the grid coordinates it was travelling to.
  const from = words(board).map(word => {
    const ends = word.querySelectorAll('.tile')
    const a = center(ends[0].getBoundingClientRect())
    const b = center(ends[ends.length - 1].getBoundingClientRect())
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const width = (0.81 * length) / (ends.length - 1)
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      length: length + width,
      width,
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    }
  })
  return { kind, from }
}

export function departing(dialog: HTMLDialogElement, id: number, nextWords?: string[]): Flight {
  if (reduced()) return { kind: 'intro', from: [] }
  const glyph = dialog.querySelector('[data-level="' + id + '"] .miniature')
  if (glyph) {
    glyph.closest('button')?.setAttribute('data-chosen', '')
    const from = Array.from(glyph.querySelectorAll('line'), line => {
      const rect = line.getBoundingClientRect()
      const width = (line.getScreenCTM()?.a ?? 1) * 0.79
      return {
        ...center(rect),
        length: Math.max(rect.width, rect.height) + width,
        width,
        angle: rect.height > rect.width ? 90 : 0,
      }
    })
    return { kind: 'preview', from }
  }
  // Only advancing to the last board launches the boats. Replaying this
  // page still deals from its sentence. Measure the fixed wrappers so a
  // quick tap during the tear gives us the same launch points.
  const notes = dialog.querySelector<HTMLElement>(`.last-letters[data-next="${id}"]`)
  if (notes && !dialog.parentElement?.querySelector('.art.still')) {
    const boats = Array.from(notes.children, paper => center(paper.getBoundingClientRect()))
    const from = Array.from(notes.dataset.origins!, i => ({
      ...boats[Number(i)],
      width: 24,
      length: 24,
      angle: 0,
    }))
    return { kind: 'next', from, fold: true }
  }
  const from: Origin[] = []
  const dots: Origin[] = []
  for (const word of dialog.querySelectorAll<HTMLElement>('[data-reveal]:not([inert] *)')) {
    const rect = word.getBoundingClientRect()
    const start = { ...center(rect), length: rect.height, width: rect.height, angle: 0 }
    if (!nextWords) {
      from[Number(word.dataset.reveal)] = start
      continue
    }
    // A shared word travels intact from the sentence to its own place
    // on the next board, even when the author changed the piece order.
    const letters = Array.from(word.querySelectorAll('em'), el => el.textContent)
      .join('')
      .toUpperCase()
    const destination = nextWords.indexOf(letters)
    if (destination < 0) dots.push(start)
    else {
      word.dataset.carry = ''
      from[destination] = { ...start, length: rect.width, carry: true }
    }
  }
  if (nextWords) for (const i of nextWords.keys()) if (!from[i] && dots.length) from[i] = dots.shift()!
  return { kind: from.length ? 'next' : 'intro', from }
}

// The native dialog remains modal only for its short exit. Repeated clicks
// share one exit, and the continuation runs on animation finish or cancel.
export function leave(dialog: HTMLDialogElement | null, flight: Flight | undefined, done: () => void) {
  if (!dialog || reduced()) {
    done()
    return
  }
  if (dialog.dataset.leaving) return
  if (flight?.fold) dialog.dataset.fold = ''
  const duration = flight?.fold ? 690 : flight?.kind === 'next' ? 165 : 135
  dialog.dataset.leaving = flight?.kind ?? 'back'
  if (flight?.kind === 'next' && !flight.fold) {
    for (const band of dialog.querySelectorAll<HTMLElement>('[data-reveal]:not([data-carry]) i')) {
      const box = band.getBoundingClientRect()
      const cut = (box.width - box.height) / 2
      band.animate([{ clipPath: 'inset(0 0px round 100px)' }, { clipPath: 'inset(0 ' + cut + 'px round 100px)' }], {
        duration,
        easing: 'cubic-bezier(.4,0,.6,1)',
        fill: 'forwards',
      })
    }
  }
  const opacity = flight?.from.length ? 0.96 : 0
  const exit = dialog.animate([{ opacity: 1 }, { opacity }], { duration, fill: 'forwards' })
  exit.finished.then(done, done)
}

const turn = (degrees: number) => 'rotate(' + degrees + 'deg)'
const frame = (x: number, y: number, degrees: number, sx: number, sy: number) =>
  'translate(' + x + 'px,' + y + 'px) ' + turn(degrees) + ' scale(' + sx + ',' + sy + ')'

// Animate a visual layer. Button geometry and pointer coordinates always
// belong to the new puzzle, even when the player interrupts a landing.
export function arrive(shell: HTMLElement, { kind, from }: Flight) {
  if (reduced()) return
  const pieces = words(shell)
  const returning = kind === 'reset' || kind === 'undo'
  const animations: Animation[] = []
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const cancel = () => {
    for (const animation of animations) animation.cancel()
    shell.removeEventListener('pointerdown', cancel, true)
    shell.removeEventListener('keydown', cancel, true)
    media.removeEventListener('change', cancel)
  }
  if (returning) {
    // The normal tap/drag transition would otherwise move the destination
    // during the return trip. Resolve it before measuring the new layout.
    finishTurn(shell)
  }
  const targets = pieces.map(pose)
  const middle = center(shell.getBoundingClientRect())
  const duration = kind === 'undo' ? 235 : kind === 'reset' ? 365 : kind === 'intro' ? 415 : 485
  let rank = 0
  pieces.forEach((word, i) => {
    const body = word.querySelector<HTMLElement>('.word-body')!
    const to = targets[i]
    const src = from[i]
    const dx = (src?.x ?? middle.x) - to.x
    const dy = (src?.y ?? middle.y) - to.y
    if (returning && (!src || (Math.hypot(dx, dy) < 0.5 && Math.abs(src.angle - to.angle) < 0.1))) return
    const side = i % 2 ? 1 : -1
    const circle = kind === 'next' && src && !src.carry
    const angle = src && !circle ? src.angle - to.angle : side * 7
    const across = src ? src.width / to.width : 0.6
    const along = circle ? across : src ? src.length / to.length : 0.25
    const start = src ? 1 : 0.19
    const arc = Math.min(to.width * 0.62, Math.hypot(dx, dy) * 0.16)
    const delay = (kind === 'intro' ? 43 : kind === 'undo' ? 0 : 24) * rank++
    const options = { duration, delay, fill: 'backwards' } as const
    const first = frame(dx * start, dy * start, angle, to.angle ? across : along, to.angle ? along : across)
    const hop = frame(
      dx * start * 0.47 + side * arc * 0.46,
      dy * start * 0.47 - arc,
      angle * 0.47,
      0.55 + 0.45 * (to.angle ? across : along),
      0.55 + 0.45 * (to.angle ? along : across),
    )
    animations.push(
      body.animate(
        [
          { transform: first, opacity: src ? 0.95 : 0, easing: 'cubic-bezier(.23,0,.56,.52)' },
          { transform: hop, opacity: 1, offset: 0.32, easing: 'cubic-bezier(.18,.58,.29,1)' },
          { transform: frame(-dx * 0.014, -dy * 0.014, -angle * 0.025, 1.036, 1.036), offset: 0.72, easing: glide },
          { transform: frame(0, 0, 0, 1, 1) },
        ],
        options,
      ),
    )
    if (circle) {
      // Open the dot from its center. A uniform transform keeps the caps
      // round while the visible part of the strip grows to its full length.
      const gap = (to.width * 0.095) / 0.81
      const inset = (to.length - to.width) / 2 + gap
      const strip = body.querySelector('.strip')!
      animations.push(
        strip.animate(
          [
            { clipPath: 'inset(' + gap + 'px ' + inset + 'px round 100px)' },
            { clipPath: 'inset(' + gap + 'px ' + gap + 'px round 100px)', offset: 0.8 },
            { clipPath: 'inset(-30px -30px round 100px)' },
          ],
          { duration: 327, delay, easing: 'cubic-bezier(.42,0,.33,1)', fill: 'backwards' },
        ),
      )
    }
    if ((returning || src?.carry) && angle) {
      // Counterrotate the type so the letters stay readable in flight.
      for (const face of body.querySelectorAll('.face')) {
        animations.push(
          face.animate(
            [
              { rotate: -angle + 'deg', easing: 'cubic-bezier(.23,0,.56,.52)' },
              { rotate: -0.47 * angle + 'deg', offset: 0.32, easing: 'cubic-bezier(.18,.58,.29,1)' },
              { rotate: 0.025 * angle + 'deg', offset: 0.72, easing: glide },
              { rotate: '0deg' },
            ],
            options,
          ),
        )
      }
    } else if (!returning && !src?.carry) {
      body.querySelectorAll('.face').forEach((letter, j) => {
        animations.push(
          letter.animate(
            [
              { opacity: 0, scale: '.6' },
              { opacity: 1, scale: '1.13', offset: 0.63 },
              { opacity: 1, scale: '1' },
            ],
            { duration: 180, delay: delay + (src ? 175 : 94) + j * 13, fill: 'backwards' },
          ),
        )
      })
    }
  })
  const edge = shell.querySelector<SVGPathElement>('.edge')
  if (!returning && edge) {
    const length = (edge.getTotalLength() * shell.clientWidth) / 900
    animations.push(
      edge.animate(
        [
          { strokeDasharray: length + 'px', strokeDashoffset: length + 'px' },
          { strokeDasharray: length + 'px', strokeDashoffset: '0px' },
        ],
        { duration: 490, easing: 'cubic-bezier(.28,.52,.31,1)' },
      ),
    )
  }
  const tool = shell.parentElement?.querySelector('.' + kind + '-action svg')
  if (tool) {
    animations.push(
      tool.animate(
        kind === 'reset'
          ? [{ rotate: '0deg' }, { rotate: '-375deg', offset: 0.8 }, { rotate: '-360deg' }]
          : [{ translate: '0px' }, { translate: '-4px', offset: 0.35 }, { translate: '0px' }],
        { duration, easing: glide },
      ),
    )
  }
  shell.addEventListener('pointerdown', cancel, true)
  shell.addEventListener('keydown', cancel, true)
  media.addEventListener('change', cancel)
  return cancel
}

// A short squeeze on contact. Scale only the artwork so a quick second
// grab still finds the same letter under the finger.
export function land(shell: HTMLElement, index: number, vertical: boolean) {
  if (reduced()) return
  const body = words(shell)[index].querySelector('.word-body')!
  body.animate(
    [
      { scale: '1 1' },
      { scale: vertical ? '1.065 .968' : '.968 1.065', offset: 0.27 },
      { scale: vertical ? '.974 1.013' : '1.013 .974', offset: 0.61 },
      { scale: '1 1' },
    ],
    { duration: 240, easing: 'ease-out' },
  )
}

// Capture the letter actually under the finger before React moves the
// button. The returned handoff runs after layout, before the next paint.
// A reversal can start at any angle, including halfway through a snap.
export function captureTurn(word: HTMLElement, pivot: number, duration: number) {
  if (reduced()) return
  const tiles = word.querySelectorAll('.tile')
  const a = center(tiles[0].getBoundingClientRect())
  const b = center(tiles[tiles.length - 1].getBoundingClientRect())
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const held = center(tiles[pivot].getBoundingClientRect())
  return () => {
    if (!word.isConnected || reduced()) return
    // Commit the new hit area immediately. Only the painted strip travels.
    finishTurn(word)
    const strip = word.querySelector<HTMLElement>('.strip')!
    const first = center(tiles[0].getBoundingClientRect())
    const last = center(tiles[pivot].getBoundingClientRect())
    const target = word.classList.contains('vertical') ? 90 : 0
    const offset = Math.hypot(last.x - first.x, last.y - first.y)
    const around = (point: typeof first, degrees: number) =>
      'translate(' +
      (point.x - first.x) +
      'px,' +
      (point.y - first.y) +
      'px) ' +
      turn(degrees) +
      ' translateX(' +
      -offset +
      'px)'
    const timing = { id: 'word-turn', duration, easing: glide }
    strip.animate([{ transform: around(held, angle) }, { transform: around(last, target) }], timing)
    if (Math.abs(angle - target) > 0.01) {
      for (const face of strip.querySelectorAll('.face')) {
        face.animate([{ transform: turn(-angle) }, { transform: turn(-target) }], timing)
      }
    }
  }
}

export function finishTurn(root: Element) {
  for (const animation of root.getAnimations({ subtree: true })) {
    if (animation.id === 'word-turn') animation.cancel()
    else if ('transitionProperty' in animation && animation.transitionProperty === 'transform') animation.finish()
  }
}
