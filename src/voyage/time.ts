import { useEffect } from 'react'

const key = 'wordtide.voyage.time'
// Record only active time on a board, locally, for pacing feedback in
// the album. Background tabs, menus and idle periods are excluded.
export function elapsed() {
  try {
    const ms = Number(localStorage.getItem(key))
    return Number.isFinite(ms) && ms > 0 ? ms : 0
  } catch {
    return 0
  }
}

export function useVoyageTime(active: boolean) {
  useEffect(() => {
    if (!active) return
    let last = performance.now(),
      idleAt = last + 90000
    function save() {
      const now = performance.now()
      const delta = Math.min(now, idleAt) - last
      if (delta > 0)
        try {
          localStorage.setItem(key, String(Math.round(elapsed() + delta)))
        } catch {
          /* Private window. */
        }
      last = now
      if (document.hidden) idleAt = 0
    }
    function wake() {
      if (document.hidden) return
      const now = performance.now()
      if (now > idleAt) {
        save()
        last = now
      }
      idleAt = now + 90000
    }
    function change() {
      if (document.hidden) save()
      else wake()
    }
    const timer = window.setInterval(save, 15000)
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', change)
    if (document.hidden) idleAt = 0
    return () => {
      save()
      window.clearInterval(timer)
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', change)
    }
  }, [active])
}
