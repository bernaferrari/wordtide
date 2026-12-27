import { colorClass } from './game/tones'
import { LastLetters } from './LastLetters'
import { Passage } from './Passage'
import { book, portuguese } from './books'
import { t } from './books/copy'
import { useLayoutEffect } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Anchor, ArrowRight, BookOpen, LayoutGrid, Lightbulb, Move, RotateCw, X } from 'lucide-react'
import { dayIndex, dayKey, weekdays, days } from './game/daily'
import { ShareLink } from './SharePuzzle'
import { chapters, daily, story, levels, reading, otherReadings } from './game/levels'
import { freeSlot, nextPuzzle, puzzleAt, type Progress } from './game/progress'
import { analyze } from './game/rules'
import { revealLine } from './reveal'
import type { Level } from './game/types'

export const chapterSize = levels.length / chapters.length
export const number = (id: number) => String(id + 1).padStart(2, '0')

export function Dialog({
  ref,
  children,
  onClose,
  kind,
}: {
  ref: RefObject<HTMLDialogElement | null>
  children: ReactNode
  kind: string
  onClose: () => void
}) {
  useLayoutEffect(() => {
    const dialog = ref.current!
    if (kind === 'levels') {
      const icon = dialog.parentElement?.querySelector('.levels-action .round')?.getBoundingClientRect()
      if (icon)
        dialog.style.setProperty('--origin', icon.x + icon.width / 2 + 'px ' + (icon.y + icon.height / 2) + 'px')
    }
    dialog.showModal()
    if (kind === 'win') dialog.querySelector<HTMLButtonElement>('.primary')?.focus({ preventScroll: true })
    const cancel = kind === 'win' ? revealLine(dialog) : undefined
    return () => {
      cancel?.()
      dialog.close()
    }
  }, [kind, ref])
  return (
    <dialog
      ref={ref}
      aria-labelledby={kind === 'share' ? 'share-title' : 'dialog-title'}
      className={'dialog ' + kind}
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}
      onClick={e => {
        if (e.target === ref.current) onClose()
      }}>
      <section className="panel">
        <button className="close" aria-label={t('Close')} onClick={onClose}>
          <X size={22} />
        </button>
        {children}
      </section>
    </dialog>
  )
}

export function PreferenceSwitch({
  value,
  onChange,
  label = t('Guided play'),
  detail = t('Highlight the next move.'),
}: {
  value: boolean
  onChange: () => void
  label?: string
  detail?: string
}) {
  return (
    <button className="guide-switch" role="switch" aria-label={label} aria-checked={value} onClick={onChange}>
      <span>
        <b>{label}</b>
        <small>{detail}</small>
      </span>
      <i aria-hidden="true" />
    </button>
  )
}

export function HowTo({ level, close, children }: { level: Level; close: () => void; children: ReactNode }) {
  return (
    <>
      <h2 id="dialog-title">{t('How to play')}</h2>
      <div aria-hidden="true" className="example">
        <div className="example-down color-1">
          {[...(portuguese ? 'SOL' : 'SEA')].map(c => (
            <span key={c}>{c}</span>
          ))}
        </div>
        <div className="example-across color-0">
          {[...(portuguese ? 'FLOR' : 'WAVE')].map(c => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </div>
      <p className="goal">
        {level.openWater
          ? 'Open Water · Build a crossword anywhere.'
          : level.stars
            ? 'Star Map · Light every gold star.'
            : level.linked
              ? 'Linked Words · Move the joined pair as one.'
              : level.fog
                ? 'Fog · Fill a slot to uncover the next one.'
                : level.custom
                  ? 'Fill the outline to read the message.'
                  : analyze(level, level.solution).groups.length > 1
                    ? t('Fill every outline to reveal the story.')
                    : t('Fill the outline to reveal the story.')}
      </p>
      <div className="instructions">
        <p>
          <Move />
          <span>
            <b>{t('Drag')}</b>{' '}
            {level.openWater
              ? 'matching letters together. Connect every word.'
              : level.stars
                ? 'words together. Cross matching letters on each star.'
                : t('a word into place. Match letters where words cross.')}
          </span>
        </p>
        <p>
          <RotateCw />
          <span>
            <b>{t('Tap')}</b>{' '}
            {level.linked ? 'either linked word to turn the whole pair.' : t('any letter to turn the word.')}
          </span>
        </p>
        <p>
          <Lightbulb />
          <span>
            {portuguese ? (
              <>
                <b>Dica</b> dá uma pista. Toque de novo para ver mais. <b>Colocar</b> move a palavra.
              </>
            ) : (
              <>
                <b>Hint</b> gives a clue. Tap again for more help. <b>Place</b> moves the word.
              </>
            )}
          </span>
        </p>
        {level.fixed.length > 0 && (
          <p>
            <Anchor />
            <span>{t('Anchored words stay put.')}</span>
          </p>
        )}
      </div>
      <p className="keyboard-info">
        {t('Use Tab to pick a word, the arrow keys to move it and Enter to turn it. Press Z to undo.')}
      </p>
      {children}
      <button className="primary" onClick={close}>
        {t('Got it')}
      </button>
    </>
  )
}

function Poem({ level }: { level: Level }) {
  return (
    <p className={level.custom ? 'poem custom-poem' : 'poem'} aria-label={level.line}>
      {level.line.split(' ').map((word, i) => {
        const [, prefix, letters, suffix] = word.match(/^([^\p{L}]*)(\p{L}+)(.*)$/u) ?? ['', '', '', '']
        const wordId = level.words.indexOf(letters.toUpperCase())
        const delay = 230 + i * 35 + 'ms'
        return (
          <span
            key={i}
            aria-hidden="true"
            className={wordId === -1 ? 'connector' : undefined}
            style={{ animationDelay: delay }}>
            {wordId === -1 ? (
              word
            ) : (
              <b className={colorClass(level, wordId)} data-reveal={wordId}>
                <i />
                {prefix && <small style={{ animationDelay: delay }}>{prefix}</small>}
                {[...letters].map((letter, j) => (
                  <em key={j}>{letter}</em>
                ))}
                {suffix && <small style={{ animationDelay: delay }}>{suffix}</small>}
              </b>
            )}
          </span>
        )
      })}
    </p>
  )
}

export function Victory({
  progress,
  onNext,
  onMenu,
  onRead,
  onReplay,
  custom,
  shared,
  onEdit,
}: {
  progress: Progress
  onNext: (id: number) => void
  onMenu: () => void
  onRead: () => void
  onReplay: () => void
  custom?: Level
  shared?: boolean
  onEdit: () => void
}) {
  const id = progress.current
  if (daily && !custom) {
    const day = days[id]
    const level = reading(id, progress.games[id].board)
    const found = progress.readings?.[id]?.length ?? 0
    const another = day.reverse && found === 1
    const first = id - (id % 7)
    const complete = weekdays.every((_, i) => progress.solved.includes(first + i))
    const today = dayIndex(null)
    const earlier = first !== today - (today % 7) || id < today
    const next = earlier && id < first + 6 && !progress.solved.includes(id + 1)
    const action = complete ? onRead : next ? () => onNext(id + 1) : another ? onReplay : onMenu
    const label = complete ? 'Read the week' : next ? 'Next day' : another ? 'Find the other line' : 'Daily archive'
    const offerReplay = !another || complete || next
    return (
      <>
        <span className="eyebrow">
          {weekdays[id % 7]}
          {day.reverse ? (found === 2 ? ' · Both lines found' : ' · One of two lines') : ''}
        </span>
        <h2 id="dialog-title">{level.title}</h2>
        <Poem level={level} />
        <button className="primary" onClick={action}>
          {label}
          <ArrowRight size={21} />
        </button>
        <div className="end-options">
          <button onClick={offerReplay ? onReplay : onMenu}>
            {offerReplay ? <RotateCw size={17} /> : <LayoutGrid size={17} />}
            {!offerReplay ? 'Daily archive' : another ? 'Find the other line' : t('Replay')}
          </button>
          <ShareLink
            suffix={'?daily=' + dayKey(id)}
            invitation={day.reverse ? 'One puzzle, two possible lines. Which one did you find?' : undefined}
          />
        </div>
      </>
    )
  }
  const free = !custom && id === freeSlot
  const level = custom ?? (free ? puzzleAt(progress) : reading(id, progress.games[id].board))
  const another = !custom && otherReadings[id] && progress.readings?.[id]?.length === 1
  const { next, finished } = custom ? { next: id, finished: false } : nextPuzzle(progress)
  const chapter = Math.floor(id / chapterSize)
  const endChapter = !custom && !free && !finished && (id + 1) % chapterSize === 0 && next === id + 1
  const allInChapter = levels
    .slice(chapter * chapterSize, (chapter + 1) * chapterSize)
    .every((_, i) => progress.solved.includes(chapter * chapterSize + i))
  const milestone = finished || (endChapter && allInChapter)
  return (
    <>
      {(custom || free || finished) && (
        <span className="eyebrow">
          {custom ? 'Message revealed' : free ? t('Free play') : book ? t('Collection complete') : 'Story complete'}
        </span>
      )}
      <h2 id="dialog-title" className={custom || free || milestone ? undefined : 'sr-only'}>
        {finished
          ? (book?.title ?? 'The letters come home')
          : endChapter && allInChapter
            ? chapters[chapter] + (portuguese ? ' · Fim' : ' complete')
            : level.title}
      </h2>
      <Passage level={level}>
        <Poem level={level} />
      </Passage>
      {!custom && levels === story && id === 46 && <LastLetters />}
      <button className="primary" onClick={() => (custom ? onEdit() : onNext(next))}>
        {custom
          ? shared
            ? 'Make your own'
            : 'Back to editor'
          : finished
            ? t('Keep playing')
            : free
              ? t('Another puzzle')
              : endChapter
                ? t('Next chapter')
                : id === levels.length - 1
                  ? t('Find missing lines')
                  : t('Next level')}{' '}
        <ArrowRight size={21} />
      </button>
      <div className="end-options">
        {endChapter || finished ? (
          <button onClick={onRead}>
            <BookOpen size={17} />
            {finished ? (book ? t('Read again') : 'Read the story') : t('Read chapter')}
          </button>
        ) : (
          <button onClick={onMenu}>
            <LayoutGrid size={17} />
            {t('Levels')}
          </button>
        )}
        <button onClick={onReplay}>
          <RotateCw size={17} />
          {another ? 'Find the other line' : t('Replay')}
        </button>
      </div>
    </>
  )
}
