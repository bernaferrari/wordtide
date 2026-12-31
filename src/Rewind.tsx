import { useRef, useState, useEffect, useEffectEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './rewind.css'

// A short press preserves ordinary undo. During a hold only the view
// changes, so cancelling the gesture never mutates a save or its history.
export function Rewind({
  count,
  onSeek,
  onUndo,
  preview,
  label,
  disabled,
  children,
  className,
  pt = false,
}: {
  count: number
  onSeek: (steps: number) => void
  onUndo: () => void
  preview: (steps: number) => void
  label: string
  disabled?: boolean
  children: ReactNode
  className?: string
  pt?: boolean
}) {
  const active = useRef<{ timer: number; x: number; steps: number; pointer: number } | undefined>(undefined)
  const [steps, setSteps] = useState(0)
  const suppress = useRef(false)
  const back = pt ? 'Segure e arraste para a esquerda para voltar' : 'Hold and slide left to rewind'
  function finish(commit: boolean) {
    const hold = active.current
    if (!hold) return
    clearTimeout(hold.timer)
    active.current = undefined
    if (hold.steps) {
      suppress.current = true
      setSteps(0)
      preview(0)
      if (commit && hold.steps > 0) onSeek(hold.steps)
    }
  }
  const abort = useEffectEvent(() => finish(false))
  useEffect(() => {
    const cancel = () => abort()
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', escape)
      clearTimeout(active.current?.timer)
    }
  }, [])
  return (
    <>
      <button
        aria-label={label}
        disabled={disabled}
        className={className}
        title={count ? label + ' · ' + back : label}
        style={{ touchAction: 'none' }}
        onContextMenu={e => e.preventDefault()}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return
          suppress.current = false
          if (!count) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const timer = window.setTimeout(() => {
            if (!active.current) return
            active.current.steps = 1
            setSteps(1)
            preview(1)
          }, 360)
          active.current = { timer, x: e.clientX, steps: 0, pointer: e.pointerId }
        }}
        onPointerMove={e => {
          const hold = active.current
          if (!hold?.steps || hold.pointer !== e.pointerId) return
          const n = Math.max(
            0,
            Math.min(count, 1 + Math.round((hold.x - e.clientX) / Math.min(30, Math.max(9, hold.x / count)))),
          )
          hold.steps = n || -1
          setSteps(hold.steps)
          preview(n)
        }}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        onLostPointerCapture={() => finish(false)}
        onClick={e => {
          if (!suppress.current || !e.detail) onUndo()
          suppress.current = false
        }}
        onKeyDown={e => {
          if (e.key === 'ArrowLeft' && count) {
            e.preventDefault()
            onSeek(Math.min(4, count))
          }
        }}>
        {children}
      </button>
      {!!steps &&
        createPortal(
          <div className="rewind-track" role="status">
            <span>
              {pt ? 'Voltar' : 'Rewind'} · {Math.max(0, steps)} / {count}
            </span>
            <i style={{ width: (Math.max(0, steps) * 100) / count + '%' }} />
          </div>,
          document.body,
        )}
    </>
  )
}
