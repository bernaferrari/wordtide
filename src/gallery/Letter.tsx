import { ArrowRight } from 'lucide-react'
import { chapters, complete, journey, message } from './journey'
import { Emblem } from './Emblem'
import type { CSSProperties } from 'react'

export const accent = (chapter: number) => ({ '--gem': chapters[chapter].accent }) as CSSProperties

export function Thread({ chapter, done, current }: { chapter: number; done: Set<string>; current?: number }) {
  const c = chapters[chapter]
  const filled = c.pages.map((p, i) => (done.has('words.' + (5 * chapter + i)) ? p.line[0] : ''))
  return (
    <span
      className="cg-thread"
      style={accent(chapter)}
      aria-label={c.title + ', ' + filled.filter(Boolean).length + ' of 5 complete'}>
      {filled.map((letter, i) => (
        <i key={i} data-current={current === 5 * chapter + i || undefined}>
          {letter ? <b>{letter}</b> : null}
        </i>
      ))}
    </span>
  )
}

export function Letter({ done, first }: { done: Set<string>; first: number }) {
  const full = complete(done)
  const count = journey.filter((_, n) => done.has('words.' + n)).length
  return (
    <div className="cg-library cg-letterbook">
      <section className="cg-cover">
        <small>{full ? 'All 40 lines' : 'The letter · ' + count + ' of 40 lines'}</small>
        <h1>{full ? message[0] + message.slice(1).toLowerCase() + '.' : 'A letter in the folds'}</h1>
        <p>
          {full
            ? 'You found the message in the first letters.'
            : count
              ? 'The first letters of your lines spell a message.'
              : 'Solve a puzzle to uncover a line. Its first letter belongs to a hidden message.'}
        </p>
        <a className="cg-main" href={full ? '?curiosities' : '?curiosities=' + (first + 1)}>
          {full ? 'All chapters' : count ? 'Continue' : 'Begin'} <ArrowRight />
        </a>
      </section>
      {chapters.map((chapter, k) => (
        <section className="cg-passage" key={k} style={accent(k)}>
          <h2>
            <Emblem chapter={k} />
            {chapter.title}
            <Thread chapter={k} done={done} />
          </h2>
          {chapter.pages.map((p, i) => {
            const n = k * 5 + i
            const earned = done.has('words.' + n)
            return (
              <a key={n} href={'?curiosities=' + (n + 1)} className={earned ? 'read' : ''}>
                {earned ? (
                  <span>{p.line}</span>
                ) : (
                  <>
                    <b>{String(n + 1).padStart(2, '0')}</b>
                    <span>{p.title}</span>
                  </>
                )}
                {!earned && <ArrowRight />}
              </a>
            )
          })}
        </section>
      ))}
    </div>
  )
}
