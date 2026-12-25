import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { BookOpen, Check, ChevronLeft, ChevronRight, LayoutGrid, Play } from 'lucide-react'
import { ChapterArt, chapterInks } from './ChapterArt'
import { chapterSize, number } from './Dialogs'
import { playSound } from './audio'
import { chapters, levels } from './game/levels'
import { analyze, cells } from './game/rules'
import type { Progress } from './game/progress'

const accents = ['#ffb19e', '#81f3db', '#ffc286', '#8ddfff', '#d3aaff', '#ffafa3']
const colors = ['#ff7187', '#6adfff', '#ffb05d', '#b096ff', '#6be3b2', '#ff8fb9', '#6fa2ff', '#fbd079']

// Reuse the actual word lengths and intersections to make a little glyph.
// Never include the letters, which would give away the solution.
function Miniature({ id }: { id: number }) {
  const level = levels[id]
  const { words, solution } = level
  const all = solution.flatMap((p, i) => cells(words[i], p))
  const xs = all.map(p => p.x), ys = all.map(p => p.y)
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...ys), bottom = Math.max(...ys)
  const size = Math.max(6, right - left + 1, bottom - top + 1) + .5
  return (
    <svg aria-hidden="true" className="miniature" viewBox={[(left + right - size) / 2, (top + bottom - size) / 2, size, size].join(' ')}>
      {solution.map(({ x, y, vertical }, i) => {
        const len = words[i].length - 1
        return <line key={i} x1={x} y1={y} x2={vertical ? x : x + len} y2={vertical ? y + len : y}
          strokeWidth=".79" strokeLinecap="round" stroke={colors[(id + i * 3) % colors.length]} />
      })}
      {analyze(level, solution).crossings.map(({ x, y }) => <circle key={x + 9 * y} cx={x} cy={y} r=".34" fill="white" />)}
    </svg>
  )
}

function Verse({ id }: { id: number }) {
  const { words, line } = levels[id]
  return line.split(/([A-Za-z]+)/).map((part, i) => {
    const index = words.indexOf(part.toUpperCase())
    return index === -1 ? part : <b className={'color-' + index} key={i}>{part}</b>
  })
}

export function LevelMenu({ read, progress, onOpen, children }: {
  read: boolean; progress: Progress; onOpen: (level: number) => void; children: ReactNode
}) {
  const [chapter, setChapter] = useState(() => read && progress.solved.length === levels.length ? 0 : Math.floor(progress.current / chapterSize))
  const [reading, setReading] = useState(read)
  const first = chapter * chapterSize
  const entries = progress.solved.filter(id => id >= first && id < first + chapterSize).sort((a, b) => a - b)
  const touch = useRef<{ x: number; y: number } | null>(null)
  function change(i: number) {
    if (i < 0 || i >= chapters.length || i === chapter) return
    playSound('tap')
    setChapter(i)
  }
  useEffect(() => {
    function navigate(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') change(chapter + 1)
      if (e.key === 'ArrowLeft') change(chapter - 1)
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [chapter])

  return (
    <div className={'library' + (progress.still ? ' still' : '')} style={{ '--ink': chapterInks[chapter], '--accent': accents[chapter] } as CSSProperties}
      onTouchStart={e => {
        const finger = e.touches[0]
        touch.current = e.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null
      }}
      onTouchEnd={e => {
        if (!touch.current) return
        const finger = e.changedTouches[0]
        const dx = finger.clientX - touch.current.x
        const dy = finger.clientY - touch.current.y
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) change(chapter - Math.sign(dx))
        touch.current = null
      }}>
      <ChapterArt key={chapter} chapter={chapter}/>
      <button className="journal-toggle" onClick={() => { playSound('tap'); setReading(!reading) }}>
        {reading ? <><LayoutGrid />Levels</> : <><BookOpen />Journal</>}
      </button>
      <div className="chapter-navigation">
        <button className="round" aria-label="Previous chapter" disabled={!chapter} onClick={() => change(chapter - 1)}><ChevronLeft /></button>
        <div key={chapter} className="chapter-name">
          <span className="eyebrow">{reading ? 'Journal' : 'Chapter'} {number(chapter)}</span>
          <h2 id="dialog-title" aria-live="polite">{chapters[chapter]}</h2>
        </div>
        <button className="round" aria-label="Next chapter" disabled={chapter === chapters.length - 1} onClick={() => change(chapter + 1)}><ChevronRight /></button>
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
            const active = id === progress.current
            return (
              <button key={id} onClick={() => onOpen(id)} aria-current={active ? 'step' : undefined}
                style={{ animationDelay: i * 22 + 'ms' }}>
                <Miniature id={id}/>
                <span className="level-label">
                  <span className="level-no">
                    {cleared ? <Check aria-label="Solved" strokeWidth={3}/> : active && <Play fill="currentColor" aria-hidden="true" />}
                    {number(id)}
                  </span>
                  <span>{level.title}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}
      <footer className="library-footer">
        <span>{progress.solved.length} of {levels.length} puzzles solved</span>
        {reading ? <span>{entries.length} of {chapterSize} lines</span> : children}
      </footer>
    </div>
  )
}
