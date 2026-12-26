import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPrismPass } from './refractionGL'
import type { LightPulse } from './refractionGL'
import { travel, travelTime, viewFor, type View } from './prismMotion'

// The two sets of panes disperse the same light in different directions.
// Each theme shifts the spectrum, keeping the middle of the field dark.
const spectra = [
  ['#100e31', '#7339f0', '#ff4cb8', '#ffb687', '#305df8', '#25d4ff', '#7affd6'],
  ['#091832', '#3658fe', '#42cfff', '#97ffd5', '#7533fc', '#bf79ff', '#ff99d6'],
  ['#210f37', '#ae32ef', '#ff557e', '#ffb578', '#403aff', '#32a8ff', '#79f9fc'],
  ['#131139', '#4562ff', '#c997ff', '#ffe3bc', '#126ccf', '#17ddcf', '#a5f9d1'],
  ['#061737', '#025ef8', '#1bb8fe', '#83ffe7', '#6c37ff', '#dc5bfc', '#ff939d'],
  ['#0d0a26', '#3930f6', '#a961ff', '#ff78ce', '#5020d9', '#ff428e', '#ffb363'],
]

type Theme = number | 'water' | 'stars'
function spectrum(theme: Theme) {
  if (theme === 'water') return ['#031935', '#1856c7', '#4adabf', '#b7fbf6', '#07399b', '#09aeef', '#52ffe0']
  if (theme === 'stars') return ['#170e31', '#6725c9', '#fb718c', '#ffd280', '#431897', '#ba6ffe', '#ffa6cc']
  return spectra[theme % spectra.length]
}

const panes = [
  0.035, 0.06, 0.095, 0.15, 0.23, 0.35, 0.52, 0.76, 1, 0.78, 0.57, 0.42, 0.3, 0.21, 0.15, 0.1, 0.065, 0.035,
]
type Point = [number, number]

function paint(ctx: CanvasRenderingContext2D, theme: Theme, rising: boolean) {
  // Ten percent beyond each edge gives both families room to drift.
  const w = ctx.canvas.width / 1.2,
    h = ctx.canvas.height / 1.2
  const unit = Math.min(w, h)
  const portrait = w < h
  const [night, violet, rose, peach, blue, sky, mint] = spectrum(theme)
  ctx.globalCompositeOperation = 'source-over'
  ctx.translate(w * 0.1, h * 0.1)
  ctx.fillStyle = rising ? '#000' : night
  ctx.fillRect(-0.1 * w, -0.1 * h, w * 1.2, h * 1.2)

  function bloom(x: number, y: number, radius: number, color: string, strength: number) {
    const light = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * unit)
    light.addColorStop(0, color)
    light.addColorStop(1, color + '00')
    ctx.globalAlpha = strength
    ctx.fillStyle = light
    ctx.fillRect(-0.1 * w, -0.1 * h, w * 1.2, h * 1.2)
    ctx.globalAlpha = 1
  }

  // A ribbon narrows towards one end. Individual translucent faces have
  // slightly offset highlights, like a sheaf of overlapping glass slides.
  function ribbon(a: Point, b: Point, breadth: number, colors: string[], opacity: number, shear = 0.09) {
    const dx = (b[0] - a[0]) * w,
      dy = (b[1] - a[1]) * h
    const length = Math.hypot(dx, dy)
    const step = (breadth * unit) / panes.length
    ctx.save()
    ctx.translate(a[0] * w, a[1] * h)
    ctx.rotate(Math.atan2(dy, dx))
    const [low, mid, high] = colors
    for (const [i, energy] of panes.entries()) {
      const y = (i - 8) * step
      const shift = shear * y
      const g = ctx.createLinearGradient(shift, 0, length + shift, 0)
      g.addColorStop(0, low + '00')
      g.addColorStop(0.23, low + 'ab')
      g.addColorStop(0.46, mid)
      g.addColorStop(0.6, high)
      g.addColorStop(0.79, mid + '8b')
      g.addColorStop(1, low + '00')
      ctx.fillStyle = g
      ctx.globalAlpha = energy * opacity
      ctx.beginPath()
      ctx.moveTo(shift, y * 1.15)
      ctx.lineTo(length + shift, y * 0.85)
      ctx.lineTo(length + shift, (y + step) * 0.85 + 0.55)
      ctx.lineTo(shift, (y + step) * 1.15 + 0.55)
      ctx.fill()
    }
    ctx.restore()
  }

  ctx.globalCompositeOperation = 'screen'
  // Give each theme a different direction of light. The inner ends of
  // the beams dissolve before they reach the letters on the board.
  if (theme === 'water') {
    // Independent layers of backlit swell. Invert the second coastline
    // so the same curves frame the puzzle from opposite directions.
    if (rising) {
      ctx.translate(w, h)
      ctx.rotate(Math.PI)
    }
    bloom(0.92, 0.91, 0.75, sky, 0.17)
    bloom(0.11, 1.07, 0.65, blue, 0.52)
    for (let i = 0; i < 9; i++) {
      const f = i / 8
      const crest = (0.52 + f * 0.41) * h
      const sea = ctx.createLinearGradient(0.25 * w, 0, w, 0)
      sea.addColorStop(0, blue + '11')
      sea.addColorStop(0.58, sky + '49')
      sea.addColorStop(1, (i < 5 ? mint : sky) + 'e0')
      ctx.globalAlpha = 0.24 + 0.35 * f
      ctx.beginPath()
      ctx.moveTo(-0.2 * w, (0.81 + f * 0.21) * h)
      ctx.bezierCurveTo(0.37 * w, (0.71 + 0.36 * f) * h, 0.66 * w, (1.1 - 0.12 * f) * h, 1.22 * w, crest - 0.21 * h)
      ctx.bezierCurveTo(
        0.63 * w,
        (1.13 - 0.01 * f) * h,
        0.42 * w,
        (0.73 + 0.36 * f) * h,
        -0.2 * w,
        (0.81 + f * 0.21) * h,
      )
      ctx.fillStyle = sea
      ctx.fill()
      if (i === 1 || i === 4) {
        ctx.strokeStyle = sea
        ctx.lineWidth = unit * 0.002
        ctx.globalAlpha = 0.65
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  } else if (theme === 'stars') {
    // Thin trails of gold dust gather around the same four-point stars
    // used as crossing points on the board.
    if (rising) {
      ctx.translate(w, h)
      ctx.rotate(Math.PI)
    }
    bloom(0.03, 0.27, 0.69, violet, 0.34)
    bloom(0.08, 0.11, 0.51, rose, 0.19)
    ribbon([-0.37, 0.49], [0.47, -0.22], 0.38, [blue, rose, peach], 0.41)
    ribbon([-0.29, 0.58], [0.51, -0.27], 0.18, [blue, sky, mint], 0.3)
    for (let i = 0; i < 95; i++) {
      const x = (i * 0.618034 + (rising ? 0.02 : 0)) % 1
      const y = (i * i * 0.07257 + (rising ? 0.17 : 0.07)) % 1
      const size = unit * (i % 12 ? 0.0015 + (i % 5) * 0.00052 : 0.012)
      ctx.globalAlpha = Math.max(0.03, 0.92 - 1.3 * x - 1.13 * y)
      ctx.fillStyle = i % 3 ? '#fffadb' : peach
      ctx.beginPath()
      const px = x * w,
        py = y * h
      if (i % 12) ctx.arc(px, py, size, 0, 2 * Math.PI)
      else {
        ctx.moveTo(px - size, py)
        ctx.quadraticCurveTo(px, py, px, py - size * 1.5)
        ctx.quadraticCurveTo(px, py, px + size, py)
        ctx.quadraticCurveTo(px, py, px, py + size * 1.5)
        ctx.quadraticCurveTo(px, py, px - size, py)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1
  } else if (theme === 1) {
    if (!rising) {
      bloom(0.81, 0.13, 0.72, sky, 0.23)
      bloom(0.13, 0.84, 0.76, blue, 0.28)
      ribbon([0.53, -0.2], [1.28, 0.61], 0.54, [blue, sky, mint], 0.64)
      ribbon([-0.33, 0.47], [0.52, 1.2], 0.45, [violet, rose, peach], 0.64)
    } else {
      ribbon([0.42, 0.28], [1.42, 0.01], 0.49, [violet, rose, peach], 0.79)
      ribbon([-0.49, 0.97], [0.6, 0.62], 0.57, [blue, sky, mint], 0.73)
      ribbon([-0.32, 1.04], [0.41, 0.78], 0.18, [violet, rose, sky], 0.5)
    }
  } else if (theme === 2) {
    if (!rising) {
      bloom(0.1, 0.03, 0.72, rose, 0.27)
      bloom(0.92, 0.93, 0.72, violet, 0.36)
      ribbon([-0.21, -0.22], [0.48, 0.52], 0.38, [violet, rose, peach], 0.86)
      ribbon([0.66, 0.46], [1.15, 1.28], 0.6, [violet, rose, peach], 0.78)
    } else {
      ribbon([-0.21, 0.8], [0.26, -0.33], 0.55, [blue, violet, rose], 0.53)
      ribbon([0.59, 1.22], [1.32, 0.37], 0.4, [violet, blue, sky], 0.82)
      ribbon([-0.09, -0.28], [0.52, 0.52], 0.13, [violet, rose, peach], 0.66)
    }
  } else if (theme === 3) {
    if (!rising) {
      bloom(0.84, 0.1, 0.76, violet, 0.32)
      bloom(0.13, 0.75, 0.65, sky, 0.2)
      ribbon([0.43, -0.3], [1.19, 0.51], 0.57, [violet, rose, peach], 0.55)
      ribbon([-0.38, 0.47], [0.51, 1.21], 0.57, [blue, sky, mint], 0.55)
    } else {
      ribbon([-0.52, 0.69], [0.53, -0.34], 0.48, [violet, blue, sky], 0.88)
      ribbon([0.47, 1.29], [1.55, 0.29], 0.49, [blue, violet, rose], 0.83)
    }
  } else if (theme === 4) {
    const a = rising ? 0.83 : 0.18,
      b = rising ? 0.17 : 0.82
    if (!rising) {
      bloom(0.05, 0.55, 0.85, sky, 0.21)
      bloom(0.91, 0.51, 0.73, rose, 0.18)
    }
    ribbon([-0.24, a], [0.4, b], 0.38, [blue, violet, rose], 0.73)
    ribbon([0.61, b], [1.31, a], 0.54, [blue, sky, mint], 0.66)
    ribbon([0.69, b], [1.33, a], 0.23, [sky, blue, violet], 0.62)
  } else if (theme === 5) {
    if (!rising) {
      bloom(0.13, 0.13, 0.71, rose, 0.24)
      bloom(0.9, 0.83, 0.73, sky, 0.34)
      ribbon([-0.4, -0.12], [0.57, 0.4], 0.5, [blue, sky, mint], 0.7)
      ribbon([0.48, 0.54], [1.44, 1.06], 0.59, [violet, rose, peach], 0.73)
    } else {
      ribbon([-0.43, 0.72], [0.5, -0.3], 0.52, [violet, rose, sky], 0.69)
      ribbon([0.5, 1.3], [1.38, 0.33], 0.41, [rose, sky, mint], 0.83)
      ribbon([0.47, 1.16], [1.34, 0.26], 0.17, [blue, violet, rose], 0.62)
    }
  } else if (!rising) {
    bloom(0.09, 0.25, 0.78, violet, 0.3)
    bloom(0.94, 0.7, 0.73, blue, 0.31)
    bloom(0.31, 0.88, 0.73, violet, 0.12)
    bloom(0.71, 0.09, 0.82, blue, 0.12)
    if (portrait) {
      ribbon([-0.43, 0.01], [0.65, 0.39], 0.48, [blue, sky, mint], 0.55)
      ribbon([0.38, 0.58], [1.34, 0.92], 0.54, [violet, rose, peach], 0.59)
    } else {
      ribbon([-0.23, -0.19], [0.46, 0.72], 0.53, [blue, sky, mint], 0.64)
      ribbon([0.51, 0.17], [1.26, 1.04], 0.56, [violet, rose, peach], 0.53)
    }
  } else if (portrait) {
    ribbon([-0.48, 0.56], [0.65, -0.08], 0.61, [violet, rose, peach], 0.82, -0.5)
    ribbon([-0.36, 0.49], [0.45, 0.02], 0.19, [blue, violet, rose], 0.47)
    ribbon([0.24, 1.11], [1.37, 0.53], 0.62, [violet, sky, mint], 0.85, 0.38)
    ribbon([0.53, 1.09], [1.47, 0.59], 0.43, [blue, violet, rose], 0.53)
  } else {
    ribbon([-0.28, 0.88], [0.56, -0.25], 0.61, [violet, rose, peach], 0.84, -0.4)
    ribbon([-0.22, 0.91], [0.34, 0.12], 0.23, [blue, violet, rose], 0.46)
    ribbon([0.43, 1.26], [1.26, 0.16], 0.58, [violet, sky, mint], 0.84, 0.42)
    ribbon([0.61, 1.22], [1.24, 0.38], 0.37, [blue, violet, rose], 0.59)
  }
}

const fill: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }
const layer: CSSProperties = { ...fill, inset: '-10%', width: '120%', height: '120%' }

// With no hardware WebGL, the compositor moves the same two rasterized panes.
// The success ripple is a brief expanding gradient instead of a displacement.
function animatePanes(layers: HTMLCanvasElement[]) {
  if (!layers[0].animate) return []
  return layers.map((element, i) => {
    const path = Array.from({ length: 25 }, (_, frame) => {
      const phase = (frame / 24) * Math.PI * 2
      const offset = Math.sin(phase)
      const x = i ? -2 * offset : 1.8 * offset
      const y = i ? -3 * offset : -2.5 * offset
      const angle = Math.sin(phase * 2) * (i ? -1.8 : 1.75)
      return { transform: 'translate3d(' + x + '%, ' + y + '%,0) rotate(' + angle + 'deg)' }
    })
    return element.animate(path, { duration: i ? 26400 : 21900, iterations: Infinity })
  })
}

type RefractionProps = {
  theme: Theme
  stage: number
  pulse?: LightPulse | null
  still: boolean
  obscured: boolean
}

// Keep the outgoing painting just long enough to dissolve into the new
// theme. Within a theme both paintings and the shader stay alive.
export function Refraction(props: RefractionProps) {
  const { theme, still } = props
  const [previous, setPrevious] = useState(theme)
  const paintings = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (theme === previous) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finish = () => setPrevious(theme)
    if (still || motion.matches) {
      finish()
      return
    }
    const fade = paintings.current!.lastElementChild!.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 580,
      easing: 'cubic-bezier(.33,.04,.24,1)',
    })
    fade.onfinish = finish
    motion.addEventListener('change', finish)
    return () => {
      motion.removeEventListener('change', finish)
      fade.cancel()
    }
  }, [previous, theme, still])
  return (
    <div ref={paintings} style={fill} aria-hidden="true">
      {previous !== theme && <Painting key={previous} {...props} theme={previous} pulse={null} obscured />}
      <Painting key={theme} {...props} />
    </div>
  )
}

function Painting({ theme, stage, pulse, still, obscured }: RefractionProps) {
  const setObscured = useRef<((hidden: boolean) => void) | null>(null)
  const aim = useRef<((to: View) => void) | null>(null)
  const view = useRef(viewFor(stage))
  const surface = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLCanvasElement>(null)
  const second = useRef<HTMLCanvasElement>(null)
  const shader = useRef<HTMLCanvasElement>(null)
  const send = useRef<((p: LightPulse) => void) | null>(null)
  const [night, , rose, , , sky] = spectrum(theme)
  useLayoutEffect(() => {
    const host = surface.current!,
      canvas = shader.current!
    const layers = [first.current!, second.current!]
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const paused = () => still || motion.matches
    let pass = paused() ? null : createPrismPass(canvas, rose, sky)
    let covered = false
    let animations: Animation[] = []
    let frame = 0,
      last = 0,
      elapsed = 0,
      interval = 0
    let width = 0,
      height = 0
    let journey: { from: View; to: View; start: number } | null = null
    function positionPanes() {
      // CSS translation percentages refer to the 120% overscan canvas.
      const { x, y, zoom } = view.current
      layers.forEach((pane, i) => {
        const factor = (i ? -100 : 100) / 1.2
        pane.style.translate = x * factor + '% ' + y * factor + '%'
        pane.style.scale = String(zoom)
      })
    }
    function tick(now: number) {
      if (document.hidden || covered || paused()) return
      if (journey) {
        const t = Math.max(0, (now - journey.start) / travelTime)
        view.current = t < 1 ? travel(journey.from, journey.to, t) : journey.to
        if (t >= 1) journey = null
        if (!pass) positionPanes()
      }
      if (pass && now - last >= interval) {
        elapsed += last ? now - last : 0
        last = now
        interval = pass.draw(elapsed, view.current) || journey ? 15 : 32
      }
      if (pass || journey) frame = requestAnimationFrame(tick)
    }
    function syncMotion() {
      cancelAnimationFrame(frame)
      last = 0
      const active = !paused() && !document.hidden && !covered
      const useShader = !!pass && !paused()
      canvas.hidden = !useShader
      for (const pane of layers) pane.hidden = useShader
      if (!active && journey) {
        view.current = journey.to
        journey = null
      }
      if (!useShader) positionPanes()
      if (active && (useShader || journey)) frame = requestAnimationFrame(tick)
      if (!pass && active && !animations.length) animations = animatePanes(layers)
      for (const animation of animations) {
        if (active) animation.play()
        else animation.pause()
      }
    }
    aim.current = to => {
      if (view.current === to || covered) return
      if (paused() || document.hidden) {
        view.current = to
        positionPanes()
        return
      }
      journey = { from: view.current, to, start: performance.now() }
      interval = 0
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(tick)
    }
    setObscured.current = hidden => {
      if (covered === hidden) return
      covered = hidden
      syncMotion()
    }
    function fallback() {
      pass?.dispose()
      pass = null
      syncMotion()
    }
    function resize() {
      const { clientWidth: w, clientHeight: h } = host
      if (!w || !h || (width === w && height === h)) return
      width = w
      height = h
      const pixel = Math.min(window.devicePixelRatio || 1, 2, 2220 / Math.max(w, h), Math.sqrt(1950000 / (w * h)))
      for (const [i, pane] of layers.entries()) {
        pane.width = Math.round(w * pixel * 1.2)
        pane.height = Math.round(h * pixel * 1.2)
        const ctx = pane.getContext('2d', { alpha: false })
        if (ctx) paint(ctx, theme, i === 1)
      }
      if (pass) {
        canvas.width = Math.round(w * pixel)
        canvas.height = Math.round(h * pixel)
        if (pass.upload(layers)) pass.draw(elapsed, view.current)
        else fallback()
      }
    }
    send.current = p => {
      if (paused() || document.hidden) return
      if (pass) {
        pass.pulse(p, elapsed)
        interval = 0
      } else if (typeof host.animate === 'function') {
        const wave = document.createElement('div')
        // Scale a small, soft gradient instead of allocating a texture
        // several times larger than the viewport on high-density displays.
        const diameter = 400
        const scale = (Math.hypot(width, height) * (p.win ? 1.6 : 1.28)) / diameter
        Object.assign(wave.style, {
          position: 'absolute',
          top: p.y * height - diameter / 2 + 'px',
          left: p.x * width - diameter / 2 + 'px',
          width: diameter + 'px',
          height: diameter + 'px',
          mixBlendMode: 'screen',
          opacity: '0',
          background:
            'radial-gradient(closest-side, transparent 57%, ' + rose + '33 74%, ' + sky + '61 86%, transparent 100%)',
        })
        host.appendChild(wave)
        const animation = wave.animate(
          [
            { opacity: 0, transform: 'scale(.03)' },
            { opacity: p.win ? 1 : 0.72, offset: 0.2 },
            { opacity: p.win ? 0.83 : 0.55, offset: 0.58 },
            { opacity: 0, transform: 'scale(' + scale + ')' },
          ],
          { duration: p.win ? 1650 : 1190, easing: 'ease-out' },
        )
        animations.push(animation)
        animation.onfinish = animation.oncancel = () => {
          wave.remove()
          animations = animations.filter(a => a !== animation)
        }
      }
    }
    resize()
    syncMotion()
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    canvas.addEventListener('webglcontextlost', fallback)
    motion.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', syncMotion)
    return () => {
      aim.current = null
      setObscured.current = null
      send.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', fallback)
      motion.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', syncMotion)
      for (const animation of animations) animation.cancel()
      pass?.dispose()
    }
  }, [theme, rose, sky, still])

  // The illustrated menu completely covers the prisms. Suspend the frame
  // loop while it is open, then pick up at the same point in the drift.
  useLayoutEffect(() => {
    setObscured.current?.(obscured)
  }, [obscured, theme, still])

  useLayoutEffect(() => {
    if (!obscured) aim.current?.(viewFor(stage))
  }, [stage, obscured, still])

  useLayoutEffect(() => {
    if (pulse) send.current?.(pulse)
  }, [pulse])

  return (
    <div
      ref={surface}
      aria-hidden="true"
      style={{ ...fill, overflow: 'hidden', isolation: 'isolate', background: night }}>
      <canvas ref={first} style={layer} />
      <canvas ref={second} style={{ ...layer, mixBlendMode: 'screen' }} />
      <canvas ref={shader} style={fill} />
      <div
        style={{
          ...fill,
          background: 'radial-gradient(ellipse 53% 53%, ' + night + 'bb 19%, ' + night + '74 53%, ' + night + '00)',
        }}
      />
    </div>
  )
}
