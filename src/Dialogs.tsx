import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import {
  Anchor, ArrowRight, BookOpen, LayoutGrid,
  Lightbulb, Move, RotateCw, X,
} from 'lucide-react'
import { chapters, levels } from './game/levels'
import type { Progress } from './game/progress'
import { revealLine } from './reveal'

export const chapterSize = levels.length / chapters.length
export const number = (id: number) => String(id + 1).padStart(2, '0')

export function Dialog({ children, onClose, kind }: {
  children: ReactNode
  kind: string
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const cancel = kind === 'win' ? revealLine(dialog) : undefined
    return () => {
      cancel?.()
      dialog.close()
    }
  }, [kind])
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" className={'dialog ' + kind}
      onCancel={e => { e.preventDefault(); onClose() }}
      onClick={e => { if (e.target === ref.current) onClose() }}>
      <section className="panel">
        <button className="close" aria-label="Close" onClick={onClose}><X size={22} /></button>
        {children}
      </section>
    </dialog>
  )
}

export function PreferenceSwitch({
  value, onChange, label = 'Guided play', detail = 'Highlight matching letters as you go.',
}: { value: boolean; onChange: () => void; label?: string; detail?: string }) {
  return (
    <button className="guide-switch" role="switch" aria-label={label} aria-checked={value} onClick={onChange}>
      <span><b>{label}</b><small>{detail}</small></span>
      <i aria-hidden="true" />
    </button>
  )
}

export function HowTo({ close, children }: { close: () => void; children: ReactNode }) {
  return (
    <>
      <h2 id="dialog-title">How to play</h2>
      <div aria-hidden="true" className="example">
        <div className="example-down color-1"><span>S</span><span>E</span><span>A</span></div>
        <div className="example-across color-0"><span>W</span><span>A</span><span>V</span><span>E</span></div>
      </div>
      <p className="goal">Fill the outline to reveal a line of the story.</p>
      <div className="instructions">
        <p><Move /><span><b>Drag</b> words into the outline. Cross them at matching letters.</span></p>
        <p><RotateCw /><span><b>Tap</b> a letter to rotate its word, or drag it onto its match to turn automatically.</span></p>
        <p><Lightbulb /><span><b>Hint</b> shows a move. Tap <b>Place</b> to make it.</span></p>
        <p><Anchor /><span>Anchored words stay put.</span></p>
      </div>
      <p className="keyboard-info">Use Tab to pick a word, the arrow keys to move it and Enter to turn it. Press Z to undo.</p>
      {children}
      <button className="primary" onClick={close}>Got it</button>
    </>
  )
}

export function Victory({ progress, onNext, onMenu, onRead, onReplay, children }: {
  children: ReactNode
  progress: Progress; onNext: (id: number) => void; onMenu: () => void; onRead: () => void; onReplay: () => void
}) {
  const id = progress.current
  const level = levels[id]
  const firstUnsolved = levels.findIndex((_, i) => !progress.solved.includes(i))
  const finished = firstUnsolved === -1 && (id === levels.length - 1 || id === progress.solved.at(-1))
  const next = id === levels.length - 1 ? firstUnsolved : id + 1
  const chapter = Math.floor(id / chapterSize)
  const endChapter = (id + 1) % chapterSize === 0 && next === id + 1
  const allInChapter = levels.slice(chapter * chapterSize, (chapter + 1) * chapterSize)
    .every((_, i) => progress.solved.includes(chapter * chapterSize + i))
  return (
    <>
      <span className="eyebrow">{finished ? 'All ' + levels.length + ' puzzles solved' : 'Level ' + number(id) + ' complete'}</span>
      <h2 id="dialog-title">{finished ? 'The letters come home' : endChapter && allInChapter ? chapters[chapter] + ' complete' : level.title}</h2>
      <p className="poem" aria-label={level.line}>
        {level.line.split(' ').map((word, i) => {
          const [, prefix, letters, suffix] = word.match(/^([^a-z]*)([a-z]+)(.*)$/i)!
          const wordId = level.words.indexOf(letters.toUpperCase())
          const delay = 230 + i * 35 + 'ms'
          return (
            <span key={i} aria-hidden="true" className={wordId === -1 ? 'connector' : undefined} style={{ animationDelay: delay }}>
              {wordId === -1 ? word : (
                <b className={'color-' + wordId} data-reveal={wordId}>
                  <i />
                  {prefix && <small style={{ animationDelay: delay }}>{prefix}</small>}
                  {[...letters].map((letter, j) => <em key={j}>{letter}</em>)}
                  {suffix && <small style={{ animationDelay: delay }}>{suffix}</small>}
                </b>
              )}
            </span>
          )
        })}
      </p>
      {children}
      <button className="primary" onClick={() => finished ? onRead() : onNext(next)}>
        {finished ? 'Read the story' : endChapter ? 'Next chapter' : id === levels.length - 1 ? 'Find missing lines' : 'Next level'} <ArrowRight size={21}/>
      </button>
      <div className="end-options">
        {endChapter && !finished
          ? <button onClick={onRead}><BookOpen size={17}/>Read chapter</button>
          : <button onClick={onMenu}><LayoutGrid size={17}/>Levels</button>}
        <button onClick={onReplay}><RotateCw size={17}/>Replay</button>
      </div>
    </>
  )
}
