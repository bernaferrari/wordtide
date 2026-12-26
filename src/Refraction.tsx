import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPrismPass } from './refractionGL'
import type { LightPulse } from './refractionGL'
import { travel, travelTime, viewFor, type View } from './prismMotion'

// The two sets of panes disperse the same light in different directions.
// Each chapter shifts the spectrum, keeping the middle of the field dark.
const spectra = [
  ['#100e31', '#7339f0', '#ff4cb8', '#ffb687', '#305df8', '#25d4ff', '#7affd6'],
  ['#091832', '#3658fe', '#42cfff', '#97ffd5', '#7533fc', '#bf79ff', '#ff99d6'],
  ['#210f37', '#ae32ef', '#ff557e', '#ffb578', '#403aff', '#32a8ff', '#79f9fc'],
  ['#131139', '#4562ff', '#c997ff', '#ffe3bc', '#126ccf', '#17ddcf', '#a5f9d1'],
  ['#061737', '#025ef8', '#1bb8fe', '#83ffe7', '#6c37ff', '#dc5bfc', '#ff939d'],
  ['#0d0a26', '#3930f6', '#a961ff', '#ff78ce', '#5020d9', '#ff428e', '#ffb363'],
]

const panes = [.035, .06, .095, .15, .23, .35, .52, .76, 1, .78, .57, .42, .3, .21, .15, .1, .065, .035]
type Point = [number, number]

function paint(ctx: CanvasRenderingContext2D, chapter: number, rising: boolean) {
  // Ten percent beyond each edge gives both families room to drift.
  const w = ctx.canvas.width / 1.2, h = ctx.canvas.height / 1.2
  const unit = Math.min(w, h)
  const portrait = w < h
  const [night, violet, rose, peach, blue, sky, mint] = spectra[chapter % spectra.length]
  ctx.globalCompositeOperation = 'source-over'
  ctx.translate(w * .1, h * .1)
  ctx.fillStyle = rising ? '#000' : night
  ctx.fillRect(-.1 * w, -.1 * h, w * 1.2, h * 1.2)

  function bloom(x: number, y: number, radius: number, color: string, strength: number) {
    const light = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * unit)
    light.addColorStop(0, color)
    light.addColorStop(1, color + '00')
    ctx.globalAlpha = strength
    ctx.fillStyle = light
    ctx.fillRect(-.1 * w, -.1 * h, w * 1.2, h * 1.2)
    ctx.globalAlpha = 1
  }

  // A ribbon narrows towards one end. Individual translucent faces have
  // slightly offset highlights, like a sheaf of overlapping glass slides.
  function ribbon(a: Point, b: Point, breadth: number, colors: string[], opacity: number, shear = .09) {
    const dx = (b[0] - a[0]) * w, dy = (b[1] - a[1]) * h
    const length = Math.hypot(dx, dy)
    const step = breadth * unit / panes.length
    ctx.save()
    ctx.translate(a[0] * w, a[1] * h)
    ctx.rotate(Math.atan2(dy, dx))
    const [low, mid, high] = colors
    for (const [i, energy] of panes.entries()) {
      const y = (i - 8) * step
      const shift = shear * y
      const g = ctx.createLinearGradient(shift, 0, length + shift, 0)
      g.addColorStop(0, low + '00')
      g.addColorStop(.23, low + 'ab')
      g.addColorStop(.46, mid)
      g.addColorStop(.60, high)
      g.addColorStop(.79, mid + '8b')
      g.addColorStop(1, low + '00')
      ctx.fillStyle = g
      ctx.globalAlpha = energy * opacity
      ctx.beginPath()
      ctx.moveTo(shift, y * 1.15)
      ctx.lineTo(length + shift, y * .85)
      ctx.lineTo(length + shift, (y + step) * .85 + .55)
      ctx.lineTo(shift, (y + step) * 1.15 + .55)
      ctx.fill()
    }
    ctx.restore()
  }

  ctx.globalCompositeOperation = 'screen'
  // Give each chapter a different direction of light. The inner ends of
  // the beams dissolve before they reach the letters on the board.
  if (chapter === 1) {
    if (!rising) {
      bloom(.81, .13, .72, sky, .23)
      bloom(.13, .84, .76, blue, .28)
      ribbon([.53, -.2], [1.28, .61], .54, [blue, sky, mint], .64)
      ribbon([-.33, .47], [.52, 1.2], .45, [violet, rose, peach], .64)
    } else {
      ribbon([.42, .28], [1.42, .01], .49, [violet, rose, peach], .79)
      ribbon([-.49, .97], [.6, .62], .57, [blue, sky, mint], .73)
      ribbon([-.32, 1.04], [.41, .78], .18, [violet, rose, sky], .5)
    }
  } else if (chapter === 2) {
    if (!rising) {
      bloom(.1, .03, .72, rose, .27)
      bloom(.92, .93, .72, violet, .36)
      ribbon([-.21, -.22], [.48, .52], .38, [violet, rose, peach], .86)
      ribbon([.66, .46], [1.15, 1.28], .6, [violet, rose, peach], .78)
    } else {
      ribbon([-.21, .8], [.26, -.33], .55, [blue, violet, rose], .53)
      ribbon([.59, 1.22], [1.32, .37], .4, [violet, blue, sky], .82)
      ribbon([-.09, -.28], [.52, .52], .13, [violet, rose, peach], .66)
    }
  } else if (chapter === 3) {
    if (!rising) {
      bloom(.84, .1, .76, violet, .32)
      bloom(.13, .75, .65, sky, .20)
      ribbon([.43, -.3], [1.19, .51], .57, [violet, rose, peach], .55)
      ribbon([-.38, .47], [.51, 1.21], .57, [blue, sky, mint], .55)
    } else {
      ribbon([-.52, .69], [.53, -.34], .48, [violet, blue, sky], .88)
      ribbon([.47, 1.29], [1.55, .29], .49, [blue, violet, rose], .83)
    }
  } else if (chapter === 4) {
    const a = rising ? .83 : .18, b = rising ? .17 : .82
    if (!rising) {
      bloom(.05, .55, .85, sky, .21)
      bloom(.91, .51, .73, rose, .18)
    }
    ribbon([-.24, a], [.4, b], .38, [blue, violet, rose], .73)
    ribbon([.61, b], [1.31, a], .54, [blue, sky, mint], .66)
    ribbon([.69, b], [1.33, a], .23, [sky, blue, violet], .62)
  } else if (chapter === 5) {
    if (!rising) {
      bloom(.13, .13, .71, rose, .24)
      bloom(.9, .83, .73, sky, .34)
      ribbon([-.4, -.12], [.57, .4], .5, [blue, sky, mint], .7)
      ribbon([.48, .54], [1.44, 1.06], .59, [violet, rose, peach], .73)
    } else {
      ribbon([-.43, .72], [.5, -.3], .52, [violet, rose, sky], .69)
      ribbon([.5, 1.3], [1.38, .33], .41, [rose, sky, mint], .83)
      ribbon([.47, 1.16], [1.34, .26], .17, [blue, violet, rose], .62)
    }
  } else if (!rising) {
    bloom(.09, .25, .78, violet, .30)
    bloom(.94, .70, .73, blue, .31)
    bloom(.31, .88, .73, violet, .12)
    bloom(.71, .09, .82, blue, .12)
    if (portrait) {
      ribbon([-.43, .01], [.65, .39], .48, [blue, sky, mint], .55)
      ribbon([.38, .58], [1.34, .92], .54, [violet, rose, peach], .59)
    } else {
      ribbon([-.23, -.19], [.46, .72], .53, [blue, sky, mint], .64)
      ribbon([.51, .17], [1.26, 1.04], .56, [violet, rose, peach], .53)
    }
  } else if (portrait) {
    ribbon([-.48, .56], [.65, -.08], .61, [violet, rose, peach], .82, -.5)
    ribbon([-.36, .49], [.45, .02], .19, [blue, violet, rose], .47)
    ribbon([.24, 1.11], [1.37, .53], .62, [violet, sky, mint], .85, .38)
    ribbon([.53, 1.09], [1.47, .59], .43, [blue, violet, rose], .53)
  } else {
    ribbon([-.28, .88], [.56, -.25], .61, [violet, rose, peach], .84, -.4)
    ribbon([-.22, .91], [.34, .12], .23, [blue, violet, rose], .46)
    ribbon([.43, 1.26], [1.26, .16], .58, [violet, sky, mint], .84, .42)
    ribbon([.61, 1.22], [1.24, .38], .37, [blue, violet, rose], .59)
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
      const phase = frame / 24 * Math.PI * 2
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
  chapter: number; stage: number; pulse?: LightPulse | null; still: boolean; obscured: boolean
}

// Keep the outgoing painting just long enough to dissolve into the new
// chapter. Within a chapter both paintings and the shader stay alive.
export function Refraction(props: RefractionProps) {
  const { chapter, still } = props
  const [previous, setPrevious] = useState(chapter)
  const paintings = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (chapter === previous) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finish = () => setPrevious(chapter)
    if (still || motion.matches) { finish(); return }
    const fade = paintings.current!.lastElementChild!.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 580, easing: 'cubic-bezier(.33,.04,.24,1)' })
    fade.onfinish = finish
    motion.addEventListener('change', finish)
    return () => {
      motion.removeEventListener('change', finish)
      fade.cancel()
    }
  }, [previous, chapter, still])
  return (
    <div ref={paintings} style={fill} aria-hidden="true">
      {previous !== chapter && <Painting key={previous} {...props} chapter={previous} pulse={null} obscured />}
      <Painting key={chapter} {...props} />
    </div>
  )
}

function Painting({ chapter, stage, pulse, still, obscured }: RefractionProps) {
  const setObscured = useRef<((hidden: boolean) => void) | null>(null)
  const aim = useRef<((to: View) => void) | null>(null)
  const view = useRef(viewFor(stage))
  const surface = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLCanvasElement>(null)
  const second = useRef<HTMLCanvasElement>(null)
  const shader = useRef<HTMLCanvasElement>(null)
  const send = useRef<((p: LightPulse) => void) | null>(null)
  const [night, , rose, , , sky] = spectra[chapter % spectra.length]
  useLayoutEffect(() => {
    const host = surface.current!, canvas = shader.current!
    const layers = [first.current!, second.current!]
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const paused = () => still || motion.matches
    let pass = paused() ? null : createPrismPass(canvas, rose, sky)
    let covered = false
    let animations: Animation[] = []
    let frame = 0, last = 0, elapsed = 0, interval = 0
    let width = 0, height = 0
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
        if (ctx) paint(ctx, chapter, i === 1)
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
        const scale = Math.hypot(width, height) * (p.win ? 1.6 : 1.28) / diameter
        Object.assign(wave.style, {
          position: 'absolute', top: (p.y * height - diameter / 2) + 'px', left: (p.x * width - diameter / 2) + 'px',
          width: diameter + 'px', height: diameter + 'px', mixBlendMode: 'screen',
          opacity: '0',
          background: 'radial-gradient(closest-side, transparent 57%, ' + rose + '33 74%, ' + sky + '61 86%, transparent 100%)',
        })
        host.appendChild(wave)
        const animation = wave.animate([
          { opacity: 0, transform: 'scale(.03)' },
          { opacity: p.win ? 1 : .72, offset: .2 },
          { opacity: p.win ? .83 : .55, offset: .58 },
          { opacity: 0, transform: 'scale(' + scale + ')' },
        ], { duration: p.win ? 1650 : 1190, easing: 'ease-out' })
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
  }, [chapter, rose, sky, still])

  // The illustrated menu completely covers the prisms. Suspend the frame
  // loop while it is open, then pick up at the same point in the drift.
  useLayoutEffect(() => {
    setObscured.current?.(obscured)
  }, [obscured, chapter, still])

  useLayoutEffect(() => {
    if (!obscured) aim.current?.(viewFor(stage))
  }, [stage, obscured, still])

  useLayoutEffect(() => {
    if (pulse) send.current?.(pulse)
  }, [pulse?.id])

  return (
    <div ref={surface} aria-hidden="true" style={{ ...fill, overflow: 'hidden', isolation: 'isolate', background: night }}>
      <canvas ref={first} style={layer} />
      <canvas ref={second} style={{ ...layer, mixBlendMode: 'screen' }} />
      <canvas ref={shader} style={fill} />
      <div style={{ ...fill, background: 'radial-gradient(ellipse 53% 53%, ' + night + 'bb 19%, ' + night + '74 53%, ' + night + '00)' }} />
    </div>
  )
}
