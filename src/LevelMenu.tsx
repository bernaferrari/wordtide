import { unsent } from './game/unsent'
import { colorClass } from './game/tones'
import { Passage } from './Passage'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  Mail,
  Library,
  ArrowLeftRight,
  PenLine,
  CloudFog,
  Link2,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Infinity as InfinityIcon,
} from 'lucide-react'
import './daily.css'
import { ChapterArt, chapterInks, weekArt } from './ChapterArt'
import { book, portuguese } from './books'
import { Collections } from './Collections'
import { t } from './books/copy'
import { chapterSize, number, VoyageLink } from './Dialogs'
import { playSound } from './audio'
import { weekdays, dayIndex, archive } from './game/daily'
import { chapterArt, chapters, daily, levels, otherReadings } from './game/levels'
import type { Level } from './game/types'
import { analyze, cells } from './game/rules'
import { freeSlot, type Progress } from './game/progress'
import { postscript } from './game/postscripts'

const accents = ['#ffb19e', '#81f3db', '#ffc286', '#8ddfff', '#d3aaff', '#ffafa3']
const colors = ['#ff7187', '#6adfff', '#ffb05d', '#b096ff', '#6be3b2', '#ff8fb9', '#6fa2ff', '#fbd079']

// Reuse the actual word lengths and intersections to make a little glyph.
// Never include the letters, which would give away the solution.
export function Miniature({ id = 0, level = levels[id] }: { id?: number; level?: Level }) {
  const { words, solution } = level
  if (level.openWater) {
    return (
      <svg className="miniature" aria-hidden="true" viewBox="0 0 48 48" fill="none" strokeLinecap="round">
        <circle cx={id % 2 ? 32 : 16} cy="12" r="6.5" fill="#ffe59d" />
        {['#71f5e6', '#6acbff', '#a999ff'].map((stroke, i) => (
          <path
            key={stroke}
            stroke={stroke}
            strokeWidth="4.6"
            transform={'translate(0 ' + i * 8 + ')'}
            d="M5 20 Q11 15 18 20T31 20T43 20"
          />
        ))}
      </svg>
    )
  }
  if (level.stars) {
    // Use the real constellation, spreading adjacent stars apart at icon scale.
    const xs = [...new Set(level.stars.map(p => p.x))].sort()
    const ys = [...new Set(level.stars.map(p => p.y))].sort()
    const spread = (axis: number[], n: number) =>
      axis.length === 1 ? 24 : 11 + (26 * axis.indexOf(n)) / (axis.length - 1)
    const points = level.stars.map(({ x, y }) => ({ x: spread(xs, x), y: spread(ys, y) }))
    const tilt = xs.length === 1 ? 34 : ys.length === 1 ? -30 : -14
    return (
      <svg className="miniature" aria-hidden="true" viewBox="0 0 48 48">
        <g transform={`rotate(${tilt} 24 24)`}>
          {points.map(({ x, y }, i) => {
            const right = points.filter(p => p.y === y && p.x > x).sort((a, b) => a.x - b.x)[0]
            const below = points.filter(p => p.x === x && p.y > y).sort((a, b) => a.y - b.y)[0]
            return (
              <path
                key={i}
                stroke="#ffde99"
                strokeOpacity=".58"
                strokeWidth="1.6"
                fill="none"
                d={`M${x} ${y} H${right?.x ?? x} M${x} ${y} V${below?.y ?? y}`}
              />
            )
          })}
          {points.map(({ x, y }, i) => (
            <path
              key={i}
              transform={`translate(${x} ${y}) rotate(${-tilt}) scale(${points.length > 3 ? 0.77 : 1})`}
              fill={i % 2 ? '#ffe19a' : '#fff3c2'}
              d="M0-8Q1.3-1.6 7 0Q1.3 1.6 0 8Q-1.3 1.6-7 0Q-1.3-1.6 0-8"
            />
          ))}
        </g>
      </svg>
    )
  }
  const all = solution.flatMap((p, i) => cells(words[i], p))
  const xs = all.map(p => p.x),
    ys = all.map(p => p.y)
  const left = Math.min(...xs),
    right = Math.max(...xs)
  const top = Math.min(...ys),
    bottom = Math.max(...ys)
  const size = Math.max(6, right - left + 1, bottom - top + 1) + 0.5
  return (
    <svg
      aria-hidden="true"
      className="miniature"
      viewBox={[(left + right - size) / 2, (top + bottom - size) / 2, size, size].join(' ')}>
      {solution.map(({ x, y, vertical }, i) => {
        const len = words[i].length - 1
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={vertical ? x : x + len}
            y2={vertical ? y + len : y}
            strokeWidth=".79"
            strokeLinecap="round"
            stroke={colors[(id + i * 3) % colors.length]}
          />
        )
      })}
      {analyze(level, solution).crossings.map(({ x, y }) => (
        <circle key={x + 9 * y} cx={x} cy={y} r=".34" fill="white" />
      ))}
    </svg>
  )
}

function Verse({ id, readings }: { id: number; readings?: number[] }) {
  const [swap, setSwap] = useState(false)
  const alternate = readings?.[swap ? 1 : 0] === 1
  const { words, line } = alternate ? otherReadings[id]! : levels[id]
  const text = line.split(/(\p{L}+)/u).map((part, i) => {
    const index = words.indexOf(part.toUpperCase())
    return index === -1 ? (
      part
    ) : (
      <b className={colorClass(levels[id], index)} key={i}>
        {part}
      </b>
    )
  })
  if (readings?.length !== 2) return text
  return (
    <button className="two-lines" aria-label={line + ' Show other line'} onClick={() => setSwap(!swap)}>
      <span key={line}>{text}</span> <ArrowLeftRight size={16} aria-hidden="true" />
    </button>
  )
}

export function LevelMenu({
  read,
  progress,
  onOpen,
  onCreate,
  onLetter,
}: {
  read: boolean
  progress: Progress
  onOpen: (level: number, replay?: boolean) => void
  onCreate: () => void
  onLetter: (chapter: number) => void
}) {
  const complete = progress.solved.length === levels.length
  const [weeks] = useState(() => (daily ? archive() : null))
  const [page, setPage] = useState(() => {
    if (read && complete && !daily && !otherReadings[progress.current]) return 0
    const chapter = Math.min(chapters.length - 1, Math.floor(progress.current / chapterSize))
    return weeks ? weeks.findIndex(w => w.week === chapter) : chapter
  })
  const chapter = weeks?.[page].week ?? page
  const today = dayIndex(null)
  const todayBoard = daily && progress.games[today]?.board
  const todayLabel = !todayBoard
    ? 'Play today'
    : analyze(levels[today], todayBoard).won
      ? 'Today’s result'
      : 'Resume today'
  const [browsing, setBrowsing] = useState(false)
  const [reading, setReading] = useState(read)
  const week = daily ? weekArt[chapter] : undefined
  const art = week?.sky ?? chapterArt(chapter)
  const first = chapter * chapterSize
  const entries = progress.solved.filter(id => id >= first && id < first + chapterSize).sort((a, b) => a - b)
  const note = postscript(progress, chapter)
  const missing = note?.missing
  const [direction, setDirection] = useState(1)
  const menu = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null)
  const moved = useRef(false)
  const wheel = useRef({ time: 0, distance: 0, turned: false })
  const change = useCallback(
    (i: number) => {
      if (i < 0 || i >= chapters.length || i === page) return
      playSound('page')
      setDirection(Math.sign(i - page))
      setPage(i)
    },
    [page],
  )
  useEffect(() => {
    if (browsing) return
    function navigate(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') change(page + 1)
      if (e.key === 'ArrowLeft') change(page - 1)
    }
    // A trackpad emits a stream of shrinking wheel events after release.
    // Turn only once until the next gesture, preserving vertical scrolling.
    const el = menu.current!
    function glide(e: WheelEvent) {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5) return
      e.preventDefault()
      const w = wheel.current
      if (e.timeStamp - w.time > 170 || e.deltaX * w.distance < 0) {
        w.distance = 0
        w.turned = false
      }
      w.time = e.timeStamp
      if (w.turned) return
      w.distance += e.deltaX * (e.deltaMode === 1 ? 16 : 1)
      if (Math.abs(w.distance) > 44) {
        w.turned = true
        change(page + Math.sign(w.distance))
      }
    }
    window.addEventListener('keydown', navigate)
    el.addEventListener('wheel', glide, { passive: false })
    return () => {
      window.removeEventListener('keydown', navigate)
      el.removeEventListener('wheel', glide)
    }
  }, [change, page, browsing])

  function endSwipe(e: PointerEvent<HTMLDivElement>) {
    const start = swipe.current
    if (!start || start.id !== e.pointerId) return
    swipe.current = null
    e.currentTarget.style.removeProperty('--pull')
    delete e.currentTarget.dataset.pulling
    const dx = e.clientX - start.x
    if (e.type === 'pointerup' && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.5) {
      moved.current = true
      change(page - Math.sign(dx))
    }
  }

  if (browsing) return <Collections back={() => setBrowsing(false)} />
  return (
    <div
      ref={menu}
      className={'library' + (progress.still ? ' still' : '') + (daily ? ' daily' : '')}
      style={{ '--direction': direction, '--ink': chapterInks[art], '--accent': accents[art] } as CSSProperties}
      onPointerDown={e => {
        if (e.button !== 0) return
        moved.current = false
        swipe.current = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
      }}
      onPointerMove={e => {
        const start = swipe.current
        if (!start || start.id !== e.pointerId) return
        const dx = e.clientX - start.x
        if (!moved.current && (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - start.y) * 1.5)) return
        if (!moved.current) {
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.dataset.pulling = ''
          moved.current = true
        }
        const edge = dx > 0 ? page === 0 : page === chapters.length - 1
        e.currentTarget.style.setProperty('--pull', Math.tanh(dx / 220) * (edge ? 12 : 54) + 'px')
      }}
      onPointerCancel={endSwipe}
      onPointerUp={endSwipe}
      onClickCapture={e => {
        if (moved.current && e.detail) {
          e.stopPropagation()
          e.preventDefault()
        }
      }}>
      <ChapterArt key={'art' + chapter} chapter={art} subject={week?.subject ?? book?.chapters[chapter].subject} />
      <button
        className="journal-toggle"
        onClick={() => {
          playSound('tap')
          setReading(!reading)
        }}>
        {reading ? (
          <>
            <LayoutGrid />
            {daily ? 'Archive' : t('Levels')}
          </>
        ) : (
          <>
            <BookOpen />
            {t('Journal')}
          </>
        )}
      </button>
      {daily ? (
        <a className="journal-toggle create-toggle" href="?classic">
          Main story
          <ArrowUpRight />
        </a>
      ) : book ? (
        <button className="journal-toggle create-toggle" onClick={() => setBrowsing(true)}>
          <Library />
          {t('Collections')}
        </button>
      ) : (
        <button className="journal-toggle create-toggle" onClick={onCreate}>
          <PenLine />
          Create
        </button>
      )}
      {book && chapters.length === 1 ? (
        <div className="chapter-name solo">
          <span className="eyebrow">{reading ? t('Journal') : book.category}</span>
          <h2 id="dialog-title">{book.title}</h2>
        </div>
      ) : (
        <>
          <div className="chapter-navigation">
            <button
              className="round"
              aria-label={daily ? 'Previous week' : t('Previous chapter')}
              disabled={!page}
              onClick={() => change(page - 1)}>
              <ChevronLeft />
            </button>
            <div key={chapter} className="chapter-name">
              <span className="eyebrow">
                {weeks ? weeks[page].caption : (reading ? t('Journal') : t('Chapter')) + ' ' + number(chapter)}
              </span>
              <h2 id="dialog-title" aria-live="polite">
                {chapters[chapter]}
              </h2>
            </div>
            <button
              className="round"
              aria-label={daily ? 'Next week' : t('Next chapter')}
              disabled={page === chapters.length - 1}
              onClick={() => change(page + 1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="chapter-dots">
            {chapters.map((_, i) => {
              const name = chapters[weeks?.[i].week ?? i]
              return <button key={name} onClick={() => change(i)} aria-label={name} aria-pressed={page === i} />
            })}
          </div>
        </>
      )}
      {reading ? (
        <div className="journal" key={'poem' + chapter}>
          {entries.length === 0 ? (
            <p>
              {portuguese
                ? 'Resolva uma fase de ' + chapters[chapter] + ' para ler o primeiro trecho.'
                : 'Solve a puzzle in ' + chapters[chapter] + ' to collect its first line.'}
            </p>
          ) : (
            entries.map(id => (
              <div key={id}>
                <Passage level={levels[id]}>
                  <p>
                    <Verse id={id} readings={progress.readings?.[id]} />
                  </p>
                </Passage>
              </div>
            ))
          )}
          {note && (
            <div className="letter-bonus">
              {progress.letters?.[chapter]?.read && <em>{unsent[chapter].line}</em>}
              <button onClick={() => onLetter(chapter)}>
                <Mail size={17} />
                {progress.letters?.[chapter]?.read ? 'Replay unsent letter' : 'Open unsent letter'} ·{' '}
                {unsent[chapter].title}
              </button>
            </div>
          )}
          {note?.line ? (
            <aside className="postscript" aria-label="Postscript">
              <b>P.S.</b> {note.line}
            </aside>
          ) : missing !== undefined ? (
            <button className="find-postscript" onClick={() => onOpen(missing, true)}>
              <Mail size={20} />
              <span>
                Find the other line in <b>{levels[missing].title}</b>
                <small>Find every reading to open this chapter’s postscript.</small>
              </span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className="level-list" key={chapter}>
          {levels.slice(first, first + chapterSize).map((level, i) => {
            const id = first + i
            const cleared = progress.solved.includes(id)
            const active = id === progress.current
            const pair = cleared && !daily && otherReadings[id]
            const missingLine = pair && progress.readings?.[id]?.length === 1
            return (
              <button
                key={id}
                data-level={id}
                data-solved={cleared || undefined}
                aria-description={pair ? (missingLine ? 'One more line to find' : 'Both lines found') : undefined}
                onClick={() => onOpen(id)}
                aria-current={active ? 'step' : undefined}
                style={{ animationDelay: i * 22 + 'ms' }}>
                <Miniature id={id} />
                {pair && (
                  <ArrowLeftRight className="line-pair" data-missing={missingLine || undefined} aria-hidden="true" />
                )}
                {level.openWater && <span className="sr-only">Open Water</span>}
                {level.stars && <span className="sr-only">Star Map</span>}
                <span className="level-label">
                  <span className="level-no">
                    {daily ? (id === today ? 'Today' : weekdays[id % 7].slice(0, 3)) : number(id)}
                    {level.linked && <Link2 aria-label="Linked Words" />}
                    {level.fog && <CloudFog aria-label="Fog" />}
                    {cleared && <Check aria-label={t('Solved')} strokeWidth={2.25} />}
                  </span>
                  <span>{level.title}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}
      <div className="library-actions">
        {daily && (page < chapters.length - 1 || progress.current !== today) && (
          <button
            className="free-play"
            onClick={() => {
              if (page === chapters.length - 1) onOpen(today)
              else change(chapters.length - 1)
            }}>
            <CalendarDays />
            {page === chapters.length - 1 ? todayLabel : 'This week'}
          </button>
        )}
        {daily && (
          <a className="free-play" href="?garden">
            <CalendarDays />
            {today % 7 === 6 ? 'Sunday curiosity' : 'Daily garden'}
          </a>
        )}
        {!daily && <VoyageLink />}
        {!daily && !book && (
          <a className="free-play daily-link" href="?daily">
            <CalendarDays />
            Daily puzzle
          </a>
        )}
        {!daily && !book && (
          <button className="free-play" onClick={() => setBrowsing(true)}>
            <Library />
            {t('Collections')}
          </button>
        )}
        {complete && !daily && (
          <button className="free-play" onClick={() => onOpen(freeSlot)}>
            <InfinityIcon aria-hidden="true" />
            {t('Free play')}
          </button>
        )}
      </div>
    </div>
  )
}
