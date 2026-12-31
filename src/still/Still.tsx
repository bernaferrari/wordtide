import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { playSound, setAudio } from '../audio'
import { postcards } from './boards'
import { worldOf } from './engine'
import { Play } from './Play'
import { Lettering, Scene } from './Scene'
import { blank, sceneOf, written } from './ink'
import { Write } from './Write'
import './still.css'

type Page = { letters: string[]; read: number[] }
type Saved = { seats: Record<string, number[]>; pages: Record<string, Page>; done: string[]; muted: boolean }
const titles = [...written, ...postcards].map(card => card.title)
const key = 'wordtide.still.v1'

function load(): Saved {
  const fresh: Saved = { seats: {}, pages: {}, done: [], muted: false }
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Saved> | null
    if (!saved || typeof saved !== 'object') return fresh
    for (const card of postcards) {
      const seats = saved.seats?.[card.title]
      const sound =
        Array.isArray(seats) &&
        seats.length === card.words.length &&
        seats.every((s, w) => s === -1 || card.slots[s]?.size === card.words[w].length) &&
        new Set(seats.filter(s => s >= 0)).size === seats.filter(s => s >= 0).length
      if (sound) fresh.seats[card.title] = seats
    }
    for (const card of written) {
      const page = saved.pages?.[card.title]
      const sound =
        Array.isArray(page?.letters) &&
        page.letters.length === card.slots.length &&
        page.letters.every(
          (text, i) => typeof text === 'string' && text.length === card.slots[i].size && /^[A-Z ]*$/.test(text),
        ) &&
        Array.isArray(page.read)
      if (sound) fresh.pages[card.title] = { letters: page.letters, read: page.read.filter(i => !!card.clues[i]) }
    }
    if (Array.isArray(saved.done)) fresh.done = saved.done.filter(title => titles.includes(title))
    fresh.muted = saved.muted === true
  } catch {
    /* Start again rather than fail on a damaged save. */
  }
  return fresh
}

/** Written postcards live at #a, #b, #c; the first nine kept their numbers. */
const addresses = [...written.map((_, i) => String.fromCharCode(97 + i)), ...postcards.map((_, i) => String(i + 1))]
const fromHash = () => addresses.indexOf(window.location.hash.slice(1))

function Wall({ done, open }: { done: string[]; open: (index: number) => void }) {
  const prints = useMemo(
    () => [
      ...written.map(card => {
        const start = sceneOf(card, blank(card))
        const end = sceneOf(
          card,
          card.answers.map(all => all[0]),
        )
        return { card: start.board, empty: start.seats, full: end.seats, dawn: start.world, finished: end.world }
      }),
      ...postcards.map(card => {
        const empty = card.words.map(() => -1)
        return { card, empty, full: card.answer, dawn: worldOf(card, empty), finished: worldOf(card, card.answer) }
      }),
    ],
    [],
  )
  const row = (from: number, to: number) => (
    <ol>
      {prints.slice(from, to).map(({ card, empty, full, dawn, finished }, i) => {
        const solved = done.includes(card.title)
        const world = solved ? finished : dawn
        return (
          <li key={card.title}>
            <button
              className={`st-card st-${card.family} st-${world.hour}${solved ? ' st-kept' : ''}`}
              onClick={() => open(from + i)}
              aria-label={`${card.title}${solved ? ', finished' : ''}`}>
              <span className="st-print">
                <Scene card={card} world={world} seats={solved ? full : empty} view="-110 -190 920 1190" still />
                {solved && <Lettering card={card} world={finished} />}
                <span className="st-grain" />
              </span>
              <span className="st-label">
                <b>{card.title}</b>
                <small>{i + 1}</small>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
  return (
    <main className="st-wall">
      <header>
        <a href="?classic" aria-label="Wordtide">
          <ArrowLeft />
        </a>
        <h1>Still Water</h1>
        <p>A crossword that changes as you write it.</p>
      </header>
      {row(0, written.length)}
      <h2>Without clues</h2>
      <p className="st-aside">The first nine. The words are there; find where they go.</p>
      {row(written.length, prints.length)}
    </main>
  )
}

export function Still() {
  const [saved, setSaved] = useState(load)
  const [index, setIndex] = useState(fromHash)

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(saved))
    } catch {
      /* Play on without saving. */
    }
  }, [saved])
  useEffect(() => setAudio(!saved.muted), [saved.muted])
  useEffect(() => {
    document.title = (titles[index] ?? 'Still Water') + ' · Wordtide'
    const follow = () => setIndex(fromHash())
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [index])

  const go = useCallback((to: number) => {
    playSound(to < 0 ? 'page' : 'next')
    window.location.hash = to < 0 ? '' : addresses[to]
    setIndex(to)
    window.scrollTo(0, 0)
  }, [])

  if (index < 0) return <Wall done={saved.done} open={go} />
  const muting = { muted: saved.muted, onMute: () => setSaved(now => ({ ...now, muted: !now.muted })) }
  const keep = (now: Saved, title: string, done: boolean) =>
    done && !now.done.includes(title) ? [...now.done, title] : now.done

  if (index < written.length) {
    const card = written[index]
    const page = saved.pages[card.title] ?? { letters: blank(card), read: [] }
    return (
      <Write
        key={index}
        index={index}
        letters={page.letters}
        read={page.read}
        {...muting}
        onLetters={(letters, read, done) =>
          setSaved(now => ({
            ...now,
            pages: { ...now.pages, [card.title]: { letters, read } },
            done: keep(now, card.title, done),
          }))
        }
        onWall={() => go(-1)}
        onNext={() => go(index + 1 < written.length ? index + 1 : -1)}
      />
    )
  }
  const number = index - written.length
  const card = postcards[number]
  return (
    <Play
      key={index}
      index={number}
      seats={saved.seats[card.title] ?? card.words.map(() => -1)}
      {...muting}
      onSeats={(seats, done) =>
        setSaved(now => ({
          ...now,
          seats: { ...now.seats, [card.title]: seats },
          done: keep(now, card.title, done),
        }))
      }
      onWall={() => go(-1)}
      onNext={() => go(number + 1 < postcards.length ? index + 1 : -1)}
    />
  )
}
