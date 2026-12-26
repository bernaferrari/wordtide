import { ChevronDown, Info } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { portuguese } from './books'
import { naaNotice, csbNotice } from './books/copyright'
import type { Level } from './game/types'

export function Passage({ level, children }: { level: Level; children: ReactNode }) {
  const { line, passage, scripture, reflection } = level
  const [open, setOpen] = useState(false)
  const [credits, setCredits] = useState(false)
  const id = useId()
  const body = useRef<HTMLDivElement>(null)
  const previousHeight = useRef<number | null>(null)

  function toggle() {
    // Sample the current frame, even if a previous tap is still animating.
    previousHeight.current = body.current!.getBoundingClientRect().height
    setOpen(!open)
    setCredits(false)
  }

  useLayoutEffect(() => {
    const node = body.current
    const from = previousHeight.current
    previousHeight.current = null
    if (!node || from === null) return
    const panel = node.parentElement!
    const journal = open && panel.closest('.journal')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('.art.still')) {
      if (journal) panel.scrollIntoView({ block: 'nearest' })
      return
    }
    const height = node.getBoundingClientRect().height
    const resize = node.animate([{ height: from + 'px' }, { height: height + 'px' }], {
      duration: 280,
      easing: 'cubic-bezier(.22,.75,.24,1)',
    })
    if (journal) resize.onfinish = () => panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    return () => resize.cancel()
  }, [open])

  if (!passage || !scripture) return children
  const start = scripture.indexOf(line)
  const translation = portuguese ? 'Nova Almeida Atualizada' : 'Christian Standard Bible'
  return (
    <div className="passage" data-open={open}>
      <div className="passage-body" ref={body}>
        <div className="passage-line" inert={open}>
          {children}
        </div>
        <div className="reading" inert={!open} id={id}>
          <blockquote>
            {scripture.slice(0, start)}
            <strong>{line}</strong>
            {scripture.slice(start + line.length)}
          </blockquote>
          <div className="reflection">{reflection}</div>
        </div>
      </div>
      <div className="citation">
        <button className="reference" aria-expanded={open} aria-controls={id} onClick={toggle}>
          {passage} · {portuguese ? 'NAA' : 'CSB'}
          <ChevronDown size={16} aria-hidden />
        </button>
        <button
          className="translation"
          inert={!open}
          title={translation}
          aria-label={translation}
          aria-expanded={credits}
          aria-controls={id + '-notice'}
          onClick={() => setCredits(!credits)}>
          <Info size={16} aria-hidden />
        </button>
      </div>
      <div className="notice" id={id + '-notice'} inert={!credits}>
        <div>{portuguese ? naaNotice : csbNotice}</div>
      </div>
    </div>
  )
}
