import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from 'react'
import { lights } from './Strips'
import { bendIndex, type Study } from './words'
import { turnMarker, wordStroke } from './stroke'

// Each end cap and each upright letter has a centre in viewport coordinates.
// Curved words follow a stroke. Straight square rows can also change their corners.
type Point = { x: number; y: number }
type DragPoint = Point & { slide?: number }
type Pose = { points: Point[]; thickness: number; font: number }
export type Flight = {
  i: number
  word: string
  origin: Pose
  originSlot: number
  tracks?: number[]
  anchor: number
  pointer: DragPoint
  down: Point
  follow: (point: DragPoint) => void
  listen: (wake?: () => void) => void
}

function dock(button: HTMLElement): Pose {
  const box = button.parentElement!.getBoundingClientRect()
  const style = getComputedStyle(button)
  const half = box.height / 2
  const y = box.top + half
  const tracking = parseFloat(style.letterSpacing) || 0
  const letters = Array.from(button.querySelectorAll('i'), el => {
    const r = el.getBoundingClientRect()
    return { x: r.left + (r.width - tracking) / 2, y: r.top + r.height / 2 }
  })
  return {
    points: [{ x: box.left + half, y }, ...letters, { x: box.right - half, y }],
    thickness: box.height,
    font: parseFloat(style.fontSize),
  }
}

function board(s: Study, slot: number, rect: DOMRect): Pose {
  const size = rect.width / s.width
  const letters = s.slots[slot].path.map(n => ({
    x: rect.left + ((n % s.width) + 0.5) * size,
    y: rect.top + (Math.floor(n / s.width) + 0.5) * size,
  }))
  return { points: [letters[0], ...letters, letters.at(-1)!], thickness: size, font: size * 0.48 }
}

export function canAnimatePickup(grid: HTMLElement) {
  return !grid.closest('.cg-still') && !matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function pickup(
  s: Study,
  grid: HTMLElement,
  i: number,
  word: string,
  slot: number,
  pointer: DragPoint,
  anchor: number,
  tracks?: number[],
): Flight | undefined {
  if (!canAnimatePickup(grid)) return
  const origin =
    slot < 0
      ? dock(grid.closest('.cg-play')!.querySelector<HTMLElement>('[data-strip="' + i + '"]')!)
      : board(s, slot, grid.getBoundingClientRect())
  let wake: (() => void) | undefined
  return {
    i,
    word,
    origin,
    originSlot: slot,
    tracks,
    anchor,
    down: { x: pointer.x, y: pointer.y },
    get pointer() {
      return pointer
    },
    follow(point) {
      pointer = point
      wake?.()
    },
    listen(callback) {
      wake = callback
    },
  }
}

function carried(f: Flight, lift: number): Pose {
  const count = f.word.length
  const spacing = Math.min(22, (innerWidth - 52) / count)
  const thickness = 46
  const length = (count - 1) * spacing
  const half = (length + thickness) / 2
  const center = Math.max(half, Math.min(innerWidth - half, f.pointer.x - f.anchor * half * 2))
  // Follow the pointer immediately. Ease the spacing and end caps
  // independently so a wide drawer strip doesn't shrink in place.
  const source = f.origin.points
  const middle = (source[0].x + source.at(-1)!.x) / 2
  const width = source.at(-1)!.x - source[0].x + f.origin.thickness
  const mix = (from: number, to: number) => from + (to - from) * lift
  return {
    points: source.map((p, k) => ({
      x: mix(
        f.pointer.x - f.anchor * width + p.x - middle,
        center - length / 2 + Math.max(0, Math.min(count - 1, k - 1)) * spacing,
      ),
      y: f.pointer.y,
    })),
    thickness: mix(f.origin.thickness, thickness),
    font: mix(f.origin.font, spacing * 1.06),
  }
}

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

// A placed row can peel away across a blocked neighbour before the
// finger reaches the edge. Keep the legal drop area independent of the pull.
function peel(f: Flight, row: Pose, vertical: boolean) {
  const axis = vertical ? 'x' : 'y'
  const across = vertical ? 'y' : 'x'
  const line = f.origin.points[0][axis]
  const reflected = Math.abs(f.down[axis] - line) > row.thickness / 2
  const direction = reflected ? across : axis
  const distance = Math.abs(f.pointer[direction] - f.down[direction]) / row.thickness
  const pull = smooth((distance - 0.14) / 0.98)
  if (pull) {
    const hand = carried(f, 1)
    const mix = (a: number, b: number) => a + (b - a) * pull
    row.points = row.points.map((p, k) => ({ x: mix(p.x, hand.points[k].x), y: mix(p.y, hand.points[k].y) }))
    row.thickness = mix(row.thickness, hand.thickness)
    row.font = mix(row.font, hand.font)
  }
  return pull
}

// Between two legal spans, keep the word open. Pull gently toward a
// bridge near its centre. Release still uses the exact same hit test.
function glide(s: Study, f: Flight, rect: DOMRect, slot: number) {
  if (!f.tracks || f.pointer.x < rect.left || f.pointer.x > rect.right) return
  const unit = rect.width / s.width
  const y = (f.pointer.y - rect.top) / unit - 0.5
  const rows = f.tracks.map(j => Math.floor(s.slots[j].path[0] / s.width))
  if (y < Math.min(...rows) || y > Math.max(...rows)) return
  const nearest = slot >= 0 ? slot : f.tracks[0]
  const row = Math.floor(s.slots[nearest].path[0] / s.width)
  const distance = Math.abs(y - row)
  const t = slot < 0 ? 1 : Math.min(1, Math.max(0, (distance - 0.23) / 0.57))
  if (!t) return
  const pull = t * t * (3 - 2 * t)
  const goal = board(s, nearest, rect)
  const middle = rect.left + rect.width / 2
  goal.points = goal.points.map(p => ({
    x: p.x + (middle - p.x) * 0.065 * pull,
    y: p.y + (y - row) * unit * pull,
  }))
  goal.thickness *= 1 - 0.07 * pull
  return { ...goal, pull }
}

// Exact damped spring step. Retargeting changes only the destination, so a
// reversal keeps the momentum from the preceding frame at any refresh rate.
function spring(value: number, velocity: number, target: number, speed: number, dt: number) {
  const a = 0.8 * speed,
    b = 0.6 * speed
  const decay = Math.exp(-a * dt),
    cos = Math.cos(b * dt),
    sin = Math.sin(b * dt) / b
  const d = value - target
  return [
    target + decay * (d * cos + (velocity + a * d) * sin),
    decay * (velocity * cos - (a * velocity + speed * speed * d) * sin),
  ]
}

// Keep the reflected strip on the grid. It follows the same spring as
// the row between slots, but never follows the pickup arc from the drawer.
function reflection(s: Study, slot: number, vertical: boolean) {
  const first = s.slots[slot].path[0]
  const x = first % s.width,
    y = Math.floor(first / s.width)
  return { line: vertical ? x : y, start: vertical ? y : x, velocity: 0, opacity: 1, fade: 0 }
}

// Use the same four radii for the strip and its transpose. Only a corner
// touching the outside of the tablet stays fully round as the strip settles.
function corners(line: number, start: number, length: number, size: number, flat: number) {
  const radius = (x: number, y: number) => {
    const t = Math.min(1, Math.hypot(x, y))
    return 50 * (1 - flat * t * t * (3 - 2 * t))
  }
  const right = size - start - length
  const bottom = size - 1 - line
  return [radius(start, line), radius(right, line), radius(right, bottom), radius(start, bottom)]
}

// Match the original surface at pickup, including its gradient and shadows.
// Only its transform and corners change during the gesture.
function surface(f: Flight) {
  const { points, thickness } = f.origin
  return {
    width: Math.hypot(points.at(-1)!.x - points[0].x, points.at(-1)!.y - points[0].y) + thickness,
    height: thickness,
  }
}

// The moving surface scales in two axes. Compensate for the aspect ratio
// so a round end stays a semicircle as the word stretches.
function roundBox(box: HTMLElement, radii: number[], aspect: number) {
  const percent = (axis: number) => radii.map(r => r / axis + '%').join(' ')
  box.style.borderRadius = percent(Math.max(1, aspect)) + ' / ' + percent(Math.max(1, 1 / aspect))
}

function start(pose: Pose, mirror?: ReturnType<typeof reflection>) {
  return {
    points: pose.points.map(p => ({ ...p, vx: 0, vy: 0 })),
    thickness: pose.thickness,
    font: pose.font,
    compact: 0,
    vCompact: 0,
    lifted: mirror ? 0 : 1,
    flat: mirror ? 1 : 0,
    vFlat: 0,
    vt: 0,
    vf: 0,
    time: 0,
    blend: 0,
    slot: -1,
    turn: -1,
    mirror,
  }
}

export function Ribbon({
  flight,
  ink,
  study,
  slot,
  held,
  finish,
  onCatch,
}: {
  flight: Flight
  ink: ReadonlyMap<number, { writers: number[] }>
  study: Study
  slot: number
  held: boolean
  finish: () => void
  onCatch?: (e: PointerEvent, offset: number) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const echo = useRef<HTMLDivElement>(null)
  const square = study.kind === 'square'
  const vertical = square && study.slots[0].path[1] === study.width
  const target = square ? study.slots[slot >= 0 ? slot : flight.originSlot] : undefined
  const shared = (n?: number) => n !== undefined && ink.get(n)?.writers.some(i => i !== flight.i)
  const motion = useRef<ReturnType<typeof start> | null>(null)
  useLayoutEffect(() => {
    const el = root.current!
    const field = el.closest<HTMLElement>('.cg-play')!
    const grid = field.querySelector<HTMLElement>('.cg-matrix')!
    const bandSize = surface(flight)
    const band = el.querySelector<HTMLElement>('.cg-band')
    const line = el.querySelector('path')
    const gradient = el.querySelector('linearGradient')
    const glyphs = el.querySelectorAll<HTMLSpanElement>(':scope > span')
    const reflected = el.querySelectorAll<HTMLElement>('.cg-reflection i')
    // Pick up the ink exactly as it looked on the board, even on a tap
    // straight back to the drawer. The first spring step can then peel it away.
    if (!motion.current && square && flight.originSlot >= 0) {
      el.toggleAttribute('data-aligned', true)
      el.style.setProperty('--match', '1')
    }
    const state = (motion.current ??= start(
      flight.origin,
      square && flight.originSlot >= 0 ? reflection(study, flight.originSlot, vertical) : undefined,
    ))
    // The strip can still be bent while travelling away from its slot.
    // The extra end cap before the first glyph shifts the turn by one.
    if (study.kind === 'bend') {
      const route = study.slots[slot >= 0 ? slot : flight.originSlot]
      const turn = route ? bendIndex(route.path) : -1
      if (turn >= 0) state.turn = turn + 1
    }
    const destination = square && slot >= 0 ? reflection(study, slot, vertical) : undefined
    const free = held && slot < 0
    const returningHome = square && !held && slot < 0 && flight.originSlot < 0
    // Opening from the drawer covers much more distance than sliding
    // between neighbouring rows. Ease into the faster tracking speed.
    const opening = square && held && slot >= 0 && state.slot < 0 && flight.originSlot < 0
    const leaving = square && free && state.slot >= 0
    const button = field.querySelector<HTMLElement>('[data-strip="' + flight.i + '"]')
    let frame = 0
    function paint(blend: number, rect?: DOMRect) {
      const mirror = state.mirror
      if (band && echo.current) {
        const first = state.points[0]
        const last = state.points.at(-1)!
        const dx = last.x - first.x
        const dy = last.y - first.y
        const height = state.thickness
        const width = Math.hypot(dx, dy) + height
        band.style.transform =
          `translate3d(${first.x}px,${first.y}px,0) rotate(${Math.atan2(dy, dx)}rad) ` +
          `translate(${-height / 2}px,${-height / 2}px) scale(${width / bandSize.width},${height / bandSize.height})`
        const flat = Math.max(0, Math.min(1, state.flat))
        band.style.setProperty('--flat', String(Math.min(1, flat / 0.64)))
        // At a crossing the resting colour may belong to the other word.
        // Reveal the top surface as the corners lift, keeping glyphs opaque.
        // On release hold the current coverage until the surfaces align.
        if (slot < 0 || flight.originSlot !== slot) state.lifted = 1
        else if (held) state.lifted = Math.max(state.lifted, Math.min(1, (1 - flat) / 0.25))
        // Overlap the two surfaces so the dark grid never shows between them.
        const coverage = String(Math.min(1, 1.6 * state.lifted) * (destination ? 1 - blend : 1))
        band.style.opacity = coverage
        echo.current.style.setProperty('--lifted', coverage)
        const length = flight.word.length
        const radii = corners(mirror?.line ?? 0, mirror?.start ?? 0, length, study.width, flat)
        const [tl, tr, br, bl] = radii
        // In night prints the main strip rotates clockwise into a column.
        roundBox(band, vertical ? [bl, br, tr, tl] : radii, width / height)
        roundBox(echo.current, vertical ? radii : [tl, bl, br, tr], vertical ? length : 1 / length)
        band.style.pointerEvents = !held && blend < 0.5 ? 'auto' : 'none'
      } else if (line && gradient) {
        line.setAttribute('d', wordStroke(state.points, state.turn))
        line.setAttribute('stroke-width', String(state.thickness))
        const top = Math.min(...state.points.map(p => p.y)) - state.thickness / 2
        const bottom = Math.max(...state.points.map(p => p.y)) + state.thickness / 2
        gradient.setAttribute('y1', String(top))
        gradient.setAttribute('y2', String(bottom))
        line.style.pointerEvents = !held && blend < 0.5 ? 'stroke' : 'none'
      }
      glyphs.forEach((glyph, k) => {
        const p = k + 1 === state.turn ? turnMarker(state.points, state.turn) : state.points[k + 1]
        glyph.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0) scale(' + state.font / 40 + ')'
      })
      if (echo.current && mirror) {
        const box = rect ?? grid.getBoundingClientRect()
        const unit = box.width / study.width
        const x = box.left + ((vertical ? mirror.start : mirror.line) + 0.5) * unit
        const y = box.top + ((vertical ? mirror.line : mirror.start) + 0.5) * unit
        echo.current.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + unit / 40 + ')'
        echo.current.style.opacity = String(Math.min(1, Math.max(0, mirror.opacity)))
        const first = state.points[1]
        const crossing = (vertical ? first.x - box.left : first.y - box.top) / unit - 0.5
        // Cover the board dots before bringing in the reflected letters.
        const reveal = Math.min(1, Math.max(0, (mirror.opacity - 0.55) / 0.4))
        reflected.forEach((letter, k) => {
          const distance = Math.abs(crossing - (mirror.start + k))
          const visible = letter.hasAttribute('data-crossing') ? 1 : reveal
          letter.style.opacity = String(Math.min(visible, Math.max(0, (distance - 0.52) / 0.3)))
        })
      }
      state.blend = blend
      // On a square, only the coloured surfaces crossfade. The moving
      // letters stay sharp until the grid takes over at the identical pose.
      el.style.opacity = destination ? '1' : String(Math.min(1, (1 - blend) * 1.45))
      const ink = Math.max(blend, 1 - state.lifted)
      field.style.setProperty('--arrival', String(Math.min(1, ink * 1.45)))
    }
    function wake() {
      if (!frame) {
        if (!state.time) state.time = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const changed = performance.now()
    function tick(now: number) {
      const dt = Math.min(0.04, Math.max(0, (now - state.time) / 1000))
      state.time = now
      const rect = grid.getBoundingClientRect()
      const sliding = held && flight.tracks ? glide(study, flight, rect, slot) : undefined
      const elapsed = Math.max(0, now - changed)
      let error = 0
      let lift = 1
      if (square && free && flight.originSlot < 0) {
        // A small nudge should keep its drawer proportions, even if held.
        // Let the shape follow travel more softly than the pointer.
        const travel = Math.hypot(flight.pointer.x - flight.down.x, flight.pointer.y - flight.down.y)
        const t = Math.min(1, Math.max(0, (travel - 8) / flight.origin.thickness))
        const compact = t * t * (3 - 2 * t)
        ;[state.compact, state.vCompact] = spring(state.compact, state.vCompact, compact, 29, dt)
        lift = Math.max(0, Math.min(1, state.compact))
        error = Math.max(Math.abs(compact - state.compact) * 100, Math.abs(state.vCompact))
      }
      const goal = sliding ?? (free ? carried(flight, lift) : slot >= 0 ? board(study, slot, rect) : dock(button!))
      const alignment = destination ? goal.points : undefined
      let pull = 0
      let speed = returningHome ? 29 : 36
      if (opening) speed = Math.min(62, 24 + elapsed * 0.2)
      else if (leaving) speed = Math.min(114, 27 + elapsed * 0.42)
      else if (sliding) speed = 50
      else if (free) speed = Math.min(114, 48 + elapsed * 0.8)
      else if (square && held) speed = 62
      if (square && flight.originSlot >= 0 && held) speed = Math.min(speed, 54)
      if (destination) {
        const axis = vertical ? 'x' : 'y'
        const t = held ? Math.max(-0.5, Math.min(0.5, flight.pointer.slide ?? 0)) : 0
        const shift = t - Math.sin(2 * Math.PI * t) / (2 * Math.PI)
        if (shift) goal.points = goal.points.map(p => ({ ...p, [axis]: p[axis] + shift * goal.thickness }))
        // A placed word gives a little under the finger before it leaves
        // its slot. Let go and the spring returns it to exact alignment.
        if (held && flight.originSlot === slot) {
          const dx = flight.pointer.x - flight.down.x
          const dy = flight.pointer.y - flight.down.y
          const give = (0.4 / (1 + Math.hypot(dx, dy) / 18)) * (1 - Math.abs(shift) * 2)
          goal.points = goal.points.map(p => ({ x: p.x + dx * give, y: p.y + dy * give }))
          if (!shift) pull = peel(flight, goal, vertical)
        }
        const line = destination.line + shift
        const m = (state.mirror ??= { ...destination, line, opacity: 0 })
        ;[m.line, m.velocity] = spring(m.line, m.velocity, line, speed, dt)
        error = Math.max(error, Math.abs(m.line - line) * goal.thickness)
      }
      if (state.mirror) {
        // A held strip floats just above the board. Close the remaining
        // radius on release, preserving velocity if the player re-grabs it.
        const flat = destination ? (held ? 0.64 * (1 - pull) : 1) : 0
        ;[state.flat, state.vFlat] = spring(state.flat, state.vFlat, flat, 28, dt)
        error = Math.max(error, Math.abs(flat - state.flat) * goal.thickness * 0.5)
        const m = state.mirror
        const opacity = destination ? 1 - pull : 0
        ;[m.opacity, m.fade] = spring(m.opacity, m.fade, opacity, 36, dt)
        error = Math.max(error, Math.abs(opacity - m.opacity) * 40, Math.abs(m.fade))
      }
      for (const [k, p] of state.points.entries()) {
        const to = goal.points[k]
        // Keep square rows straight. Other words can flex around corners.
        const rate = square ? speed : speed - 5 * Math.abs((2 * k) / (state.points.length - 1) - 1)
        ;[p.x, p.vx] = spring(p.x, p.vx, to.x, rate, dt)
        ;[p.y, p.vy] = spring(p.y, p.vy, to.y, rate, dt)
        error = Math.max(
          error,
          Math.abs(p.x - to.x),
          Math.abs(p.y - to.y),
          Math.abs(p.vx) / speed,
          Math.abs(p.vy) / speed,
        )
      }
      ;[state.thickness, state.vt] = spring(state.thickness, state.vt, goal.thickness, 36, dt)
      ;[state.font, state.vf] = spring(state.font, state.vf, goal.font, 36, dt)
      error = Math.max(error, Math.abs(goal.font - state.font), Math.abs(goal.thickness - state.thickness))
      // Move the crossing discs and their ink together. A CSS transition
      // triggered by the pointer would trail behind a fast reversal.
      if (square) {
        const target = alignment ?? (flight.originSlot >= 0 ? flight.origin.points : undefined)
        const distance = target
          ? Math.max(...state.points.map((p, k) => Math.hypot(p.x - target[k].x, p.y - target[k].y)))
          : Infinity
        const match = smooth((0.52 - distance / (rect.width / study.width)) / 0.43)
        el.style.setProperty('--match', String(match))
        el.toggleAttribute('data-aligned', match > 0.9)
      }
      const landing = destination ? (held ? 0 : Math.min(1, Math.max(0, (elapsed - 55) / 100))) : 1
      const done = error < 0.35 && (held || landing === 1)
      const settled = done ? 1 : Math.max(0, 1 - error / 6)
      // Keep one visible word for a round trip to the same drawer slot.
      // Hand it back only once the glyphs and both caps are aligned.
      const blend = free || returningHome ? 0 : landing * settled * Math.max(0, 1 - (sliding?.pull ?? 0) * 6)
      // Reflowing the drawer can change the board bounds after release.
      // Once the ink starts coming through it must never fade back out.
      paint(held ? blend : Math.max(state.blend, blend), rect)
      frame = done ? 0 : requestAnimationFrame(tick)
      if (done) state.time = 0
      if (done && !held) finish()
    }
    if (free || (held && (flight.tracks || square))) flight.listen(wake)
    paint(!free && state.slot === slot ? state.blend : 0)
    state.slot = slot
    wake()
    return () => {
      cancelAnimationFrame(frame)
      flight.listen()
      field.style.removeProperty('--arrival')
    }
  }, [flight, study, slot, held, finish, square, vertical])
  function catchWord(e: PointerEvent) {
    // Re-grab the visible strip in mid-flight, even before it reaches the drawer.
    const points = motion.current!.points.slice(1, -1)
    const distance = (p: Point) => Math.hypot(e.clientX - p.x, e.clientY - p.y)
    const offset = points.reduce((best, p, k) => (distance(p) < distance(points[best]) ? k : best), 0)
    onCatch?.(e, offset)
  }
  const color = lights[flight.i % lights.length]
  return (
    <div
      className="cg-ribbon"
      ref={root}
      aria-hidden="true"
      style={{ '--paint': color } as CSSProperties}
      data-from-drawer={flight.originSlot < 0 || undefined}>
      {square && (
        <div
          ref={echo}
          className="cg-reflection"
          style={{
            opacity: 0,
            flexDirection: vertical ? 'row' : 'column',
          }}>
          {[...flight.word].map((letter, k) => (
            <i key={k} data-crossing={shared(target?.echo?.[k]) || undefined}>
              {letter}
            </i>
          ))}
        </div>
      )}
      {square ? (
        <div className="cg-band" onPointerDown={catchWord} style={surface(flight)} />
      ) : (
        <svg width="100%" height="100%">
          <linearGradient id="cg-carried" gradientUnits="userSpaceOnUse" x2="0">
            <stop stopColor={color} />
            <stop offset="1" stopColor={`color-mix(in srgb, ${color}, #301584 22%)`} />
          </linearGradient>
          <path
            fill="none"
            stroke="url(#cg-carried)"
            strokeLinecap="round"
            strokeLinejoin="round"
            onPointerDown={catchWord}
          />
        </svg>
      )}
      {[...flight.word].map((letter, k) => (
        <span
          key={k}
          data-crossing={shared(target?.path[k]) || (target && target.path[k] === target.echo?.[k]) || undefined}>
          {letter}
        </span>
      ))}
    </div>
  )
}
