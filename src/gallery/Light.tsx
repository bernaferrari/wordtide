import { createContext, useState, type ReactNode } from 'react'
import { Refraction } from '../Refraction'
import type { LightPulse } from '../refractionGL'

export const Glow = createContext<(win: boolean) => void>(() => {})

export function Light({
  stage,
  theme,
  still,
  children,
}: {
  stage: number
  theme: number | 'water' | 'stars'
  still: boolean
  children: ReactNode
}) {
  const [pulse, send] = useState<LightPulse | null>(null)
  const [view, move] = useState(0)
  function light(win: boolean) {
    if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    send({ id: performance.now(), x: 0.5, y: 0.47, win })
    move(n => n + 1)
  }
  return (
    <Glow.Provider value={light}>
      <div className="cg-beams art">
        <Refraction stage={stage + view} theme={theme} pulse={pulse} still={still} obscured={false} />
      </div>
      {children}
    </Glow.Provider>
  )
}
