import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Anchor, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Gem, LayoutGrid,
  Lightbulb, MoonStar, Mountain, Move, RotateCw, Shell, Sunrise, Waves, X,
} from 'lucide-react'
import { chapters, levels } from './game/levels'
import type { Progress } from './game/progress'
import { revealLine } from './reveal'
import { playSound } from './audio'

const icons = [Sunrise, Anchor, Shell, Gem, Waves, MoonStar]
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

export function GuideSwitch({ value, onChange }: { value: boolean; onChange: () => void }) {
  return (
    <button className="guide-switch" role="switch" aria-label="Guided play" aria-checked={value} onClick={onChange}>
      <span><b>Guided play</b><small>Highlight matching letters as you go.</small></span>
      <i aria-hidden="true" />
    </button>
  )
}

function Verse({ id }: { id: number }) {
  const { words, line } = levels[id]
  return line.split(/([A-Za-z]+)/).map((part, i) => {
    const index = words.indexOf(part.toUpperCase())
    return index === -1 ? part : <b className={'color-' + index} key={i}>{part}</b>
  })
}

export function LevelMenu({ progress, onOpen, children }: { progress: Progress; onOpen: (level: number) => void; children: ReactNode }) {
  const [chapter, setChapter] = useState(() => Math.floor(progress.current / chapterSize))
  const [reading, setReading] = useState(false)
  const first = chapter * chapterSize
  const entries = progress.solved.filter(id => id >= first && id < first + chapterSize).sort((a, b) => a - b)
  const Icon = reading ? BookOpen : icons[chapter]
  function change(i: number) {
    playSound('tap')
    setChapter(i)
  }
  return (
    <>
      <div className="chapter-icon"><Icon size={38} strokeWidth={1.65} /></div>
      <span className="eyebrow">{reading ? 'Journal' : 'Chapter'} {number(chapter)}</span>
      <div className="chapter-navigation">
        <button className="round" aria-label="Previous chapter" disabled={chapter === 0}
          onClick={() => change(chapter - 1)}><ChevronLeft /></button>
        <h2 id="dialog-title" aria-live="polite">{chapters[chapter]}</h2>
        <button className="round" aria-label="Next chapter" disabled={chapter === chapters.length - 1}
          onClick={() => change(chapter + 1)}><ChevronRight /></button>
      </div>
      <div className="chapter-dots">
        {chapters.map((name, i) => <button key={name} onClick={() => change(i)} aria-label={name} aria-pressed={chapter === i} />)}
      </div>
      {reading ? (
        <div className="journal" key={'poem' + chapter}>
          {entries.length === 0
            ? <p>Solve a puzzle in {chapters[chapter]} to collect its first line.</p>
            : entries.map(id => <p key={id}><Verse id={id} /></p>)}
        </div>
      ) : (
        <div className="level-list" key={chapter}>
          {levels.slice(first, first + chapterSize).map((level, i) => {
            const id = first + i
            const cleared = progress.solved.includes(id)
            return (
              <button key={id} onClick={() => onOpen(id)} aria-current={id === progress.current ? 'step' : undefined}>
                <span className="level-no">{number(id)}</span>
                <span>{level.title}</span>
                {cleared && <Check size={17} aria-label="Solved" strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      )}
      {!reading && children}
      <div className="collection">
        <span>{progress.solved.length} of {levels.length} puzzles solved</span>
        <button onClick={() => { playSound('tap'); setReading(!reading) }}>
          {reading ? <><LayoutGrid size={18}/>Levels</> : <><BookOpen size={18}/>Journal</>}
        </button>
      </div>
    </>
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
      <p className="goal">Cross every word inside the outline.</p>
      <div className="instructions">
        <p><Move /><span><b>Drag</b> a letter onto its match. The word turns to fit.</span></p>
        <p><RotateCw /><span><b>Tap</b> any letter to turn its word.</span></p>
        <p><Lightbulb /><span><b>Hint</b> shows a move. Tap <b>Place</b> to make it.</span></p>
        <p><Anchor /><span>Anchored words stay put.</span></p>
        <p><Mountain /><span>Keep letters off the rocks.</span></p>
        <p><span className="pearl" /><span>Cover each pearl with a letter.</span></p>
      </div>
      <p className="keyboard-info">Use Tab to pick a word, the arrow keys to move it and Enter to turn it. Press Z to undo.</p>
      {children}
      <button className="primary" onClick={close}>Got it</button>
    </>
  )
}

export function Victory({ progress, onNext, onMenu, onReplay, children }: {
  children: ReactNode
  progress: Progress; onNext: (id: number) => void; onMenu: () => void; onReplay: () => void
}) {
  const id = progress.current
  const level = levels[id]
  const firstUnsolved = levels.findIndex((_, i) => !progress.solved.includes(i))
  const finished = firstUnsolved === -1
  const next = id === levels.length - 1 ? firstUnsolved : id + 1
  const chapter = Math.floor(id / chapterSize)
  const endChapter = (id + 1) % chapterSize === 0 && next === id + 1
  const allInChapter = levels.slice(chapter * chapterSize, (chapter + 1) * chapterSize)
    .every((_, i) => progress.solved.includes(chapter * chapterSize + i))
  return (
    <>
      <span className="eyebrow">{finished ? 'All ' + levels.length + ' puzzles solved' : 'Level ' + number(id) + ' complete'}</span>
      <h2 id="dialog-title">{finished ? 'A full voyage' : endChapter && allInChapter ? chapters[chapter] + ' complete' : level.title}</h2>
      <p className="poem" aria-label={level.line}>
        {level.line.split(' ').map((word, i) => {
          const letters = word.match(/^[A-Za-z]+/)?.[0] ?? ''
          const wordId = level.words.indexOf(letters.toUpperCase())
          const delay = 230 + i * 35 + 'ms'
          return (
            <span key={i} aria-hidden="true" className={wordId === -1 ? 'connector' : undefined} style={{ animationDelay: delay }}>
              {wordId === -1 ? word : (
                <b className={'color-' + wordId} data-reveal={wordId}>
                  <i />
                  {[...letters].map((letter, j) => <em key={j}>{letter}</em>)}
                  {word.length > letters.length && <small style={{ animationDelay: delay }}>{word.slice(letters.length)}</small>}
                </b>
              )}
            </span>
          )
        })}
      </p>
      {children}
      <button className="primary" onClick={() => finished ? onMenu() : onNext(next)}>
        {finished ? 'Explore levels' : endChapter ? 'Next chapter' : 'Next level'} <ArrowRight size={21}/>
      </button>
      <div className="end-options">
        {!finished && <button onClick={onMenu}><LayoutGrid size={17}/>Levels</button>}
        <button onClick={onReplay}><RotateCw size={17}/>Replay</button>
      </div>
    </>
  )
}
