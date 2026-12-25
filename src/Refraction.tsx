import { useLayoutEffect, useRef } from 'react'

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

function paint(ctx: CanvasRenderingContext2D, chapter: number) {
  const { width: w, height: h } = ctx.canvas
  const unit = Math.min(w, h)
  const portrait = w < h
  const [night, violet, rose, peach, blue, sky, mint] = spectra[chapter % spectra.length]
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = night
  ctx.fillRect(0, 0, w, h)

  function bloom(x: number, y: number, radius: number, color: string, strength: number) {
    const light = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * unit)
    light.addColorStop(0, color)
    light.addColorStop(1, color + '00')
    ctx.globalAlpha = strength
    ctx.fillStyle = light
    ctx.fillRect(0, 0, w, h)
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
  bloom(.09, .25, .78, violet, .30)
  bloom(.94, .70, .73, blue, .31)
  bloom(.31, .88, .73, violet, .12)
  bloom(.71, .09, .82, blue, .12)
  if (portrait) {
    ribbon([-.43, .01], [.65, .39], .48, [blue, sky, mint], .55)
    ribbon([-.48, .56], [.65, -.08], .61, [violet, rose, peach], .82, -.5)
    ribbon([-.36, .49], [.45, .02], .19, [blue, violet, rose], .47)
    ribbon([.38, .58], [1.34, .92], .54, [violet, rose, peach], .59)
    ribbon([.24, 1.11], [1.37, .53], .62, [violet, sky, mint], .85, .38)
    ribbon([.53, 1.09], [1.47, .59], .43, [blue, violet, rose], .53)
  } else {
    ribbon([-.23, -.19], [.46, .72], .53, [blue, sky, mint], .64)
    ribbon([-.28, .88], [.56, -.25], .61, [violet, rose, peach], .84, -.4)
    ribbon([-.22, .91], [.34, .12], .23, [blue, violet, rose], .46)
    ribbon([.51, .17], [1.26, 1.04], .56, [violet, rose, peach], .53)
    ribbon([.43, 1.26], [1.26, .16], .58, [violet, sky, mint], .84, .42)
    ribbon([.61, 1.22], [1.24, .38], .37, [blue, violet, rose], .59)
  }

  ctx.globalCompositeOperation = 'source-over'
  ctx.save()
  ctx.scale(w / unit, h / unit)
  const shade = ctx.createRadialGradient(unit / 2, unit / 2, .1 * unit, unit / 2, unit / 2, .53 * unit)
  shade.addColorStop(0, night + 'bb')
  shade.addColorStop(.42, night + '74')
  shade.addColorStop(1, night + '00')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, unit, unit)
  ctx.restore()
}

export function Refraction({ chapter }: { chapter: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return
    let width = 0, height = 0
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h || (width === w && height === h)) return
      width = w
      height = h
      const pixel = Math.min(window.devicePixelRatio || 1, 2, 2800 / Math.max(w, h))
      canvas.width = Math.round(w * pixel)
      canvas.height = Math.round(h * pixel)
      paint(ctx, chapter)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [chapter])
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
}
