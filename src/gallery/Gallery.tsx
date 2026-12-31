import { chapters as stages, journey, complete, resume } from './journey'
import { Emblem } from './Emblem'
import { Letter, Thread, accent } from './Letter'
import { Light } from './Light'
import { Seascape } from './Scenes'
import { ChapterArt } from '../ChapterArt'
import { useEffect, useState, type MouseEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Network,
  Mail,
  Volume2,
  VolumeX,
  Pencil,
  BookOpen,
  ArrowLeftRight,
} from 'lucide-react'
import { initAudio, setAudio } from '../audio'
import { preferences, remember } from '../shores/save'
import { brasil, descriptions, studies, transpose } from './words'
import { homecoming } from './islands'
import { Mini } from './Art'
import { album, unlocked, useAlbum, read } from './session'
import { deal, stamp } from './schedule'
import { WordPlay } from './WordPlay'
import { Gather } from './Gather'
import { chapters } from '../game/verses'
import './gallery.css'
import './journey.css'

const query = new URLSearchParams(location.search)
const pt = query.has('curiosities') && query.get('lang') === 'pt' && query.get('curiosities') !== 'day'
const collection = pt ? brasil : journey
const calendar = query.has('garden')
const section = 'curiosities'
const lang = pt ? '&lang=pt' : ''
const route = (idx: number) => '?' + section + '=' + (idx + 1) + lang
const readRoute = () =>
  location.hash.startsWith('#journey/')
    ? location.hash.slice(9)
    : (new URLSearchParams(location.search).get(section) ?? '')
const bookmark = 'wordtide.journey.last'
const name = pt ? 'Curiosidades' : 'Wordtide'
const number = (n: number) => String(n + 1).padStart(2, '0')
const today = stamp()
const date = query.get('date') ?? ''
const dated =
  /^\d{4}-\d\d-\d\d$/.test(date) &&
  date <= today &&
  Number.isFinite(Date.parse(date)) &&
  date === stamp(new Date(date + 'T12:00:00'))
const daylink = (d: string) => '?curiosities=day&date=' + d
function Garden() {
  const [month, set] = useState(() => new Date((dated ? date : today).slice(0, 7) + '-01T12:00:00'))
  const [day, pick] = useState(dated ? date : today)
  const year = month.getFullYear(),
    m = month.getMonth()
  const done = album()
  function turn(delta: number) {
    const next = new Date(year, m + delta, 1, 12)
    set(next)
    pick(stamp(next).slice(0, 7) === today.slice(0, 7) ? today : stamp(next))
  }
  const study = studies[deal(day)]
  const d = new Date(day + 'T12:00:00')
  return (
    <section className="cg-garden">
      <small>Daily garden</small>
      <div>
        <button aria-label="Previous month" onClick={() => turn(-1)}>
          <ChevronLeft />
        </button>
        <h1>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h1>
        <button
          aria-label="Next month"
          disabled={stamp(month).slice(0, 7) === today.slice(0, 7)}
          onClick={() => turn(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="cg-days">
        {[...'MTWTFSS'].map((l, i) => (
          <span key={i}>{l}</span>
        ))}
        {Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => {
          const date = stamp(new Date(year, m, i + 1, 12))
          const complete = done.has('words.' + date)
          return (
            <button
              aria-label={date + (complete ? ' words complete' : '')}
              style={{ gridColumnStart: i ? undefined : 1 + ((month.getDay() + 6) % 7) }}
              key={i}
              disabled={date > today}
              aria-pressed={day === date}
              onClick={() => pick(date)}>
              <svg viewBox="-22 -22 44 44" aria-hidden="true">
                {Array.from({ length: 8 }, (_, k) => (
                  <path
                    key={k}
                    transform={'rotate(' + k * 45 + ')'}
                    d="M0 -3Q-13 -11 0 -21Q13 -11 0 -3"
                    fill={complete ? (k % 2 ? '#63eadc' : '#ff9877') : '#ffffff14'}
                  />
                ))}
              </svg>
              <b>{i + 1}</b>
            </button>
          )
        })}
      </div>
      <h2>{d.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <a className="cg-daily" href={daylink(day)}>
        <Mini study={study} />
        <span>
          <small>{d.getDay() === 0 ? 'Sunday curiosity' : descriptions[study.kind][0]}</small>
          {study.title}
        </span>
        {done.has('words.' + day) ? <Check /> : <ArrowRight />}
      </a>
      <p>One crossword blooms each day. Earlier dates are always open.</p>
      <a href="?daily">
        <BookOpen />
        Original daily stories
      </a>
    </section>
  )
}
function Library({ first }: { first: number }) {
  const done = album(),
    opened = unlocked()
  const pages = collection
  const prefix = pt ? 'pt.' : 'words.'
  const full = !pt && complete(done)
  const begun = !pt && (pages.some((_, i) => done.has(prefix + i)) || read<number>(bookmark, -1) >= 0)
  return (
    <div className="cg-library">
      <section className="cg-cover">
        <div>
          <small>
            {pt
              ? '5 jogos'
              : full
                ? 'All eight chapters complete'
                : begun
                  ? 'Chapter ' + (1 + Math.floor(first / 5)) + ' · ' + stages[Math.floor(first / 5)].title
                  : '8 chapters · 40 puzzles'}
          </small>
          <h1>{name}</h1>
          <p>
            {pt
              ? 'Descubra cinco maneiras de brincar com as palavras.'
              : full
                ? 'Your letter is ready to read.'
                : begun
                  ? pages[first].title
                  : 'Follow a paper boat home, one crossword at a time.'}
          </p>
          <a className="cg-main" href={full ? '?curiosities=letter' : route(first)}>
            {pt ? 'Jogar' : full ? 'Read the letter' : begun ? 'Continue' : 'Play'}
            <ArrowRight />
          </a>
        </div>
      </section>
      <div className="cg-index">
        {Array.from({ length: collection.length / 5 }, (_, group) => {
          const start = group * 5
          const firstPage = collection[start]
          const title = pt ? 'Pequenos achados' : 'kind' in firstPage ? descriptions[firstPage.kind][0] : 'Homecoming'
          const bonus = !pt && opened[group]
          const offset = Array.from({ length: 5 }, (_, j) => start + j).find(i => !done.has('night.' + i)) ?? start
          return (
            <section key={group} style={accent(group)}>
              <h2>
                <Emblem chapter={group} />
                {title}
                {!pt && <Thread chapter={group} done={done} />}
              </h2>
              <div>
                {pages.slice(start, start + 5).map((p, j) => {
                  const n = start + j
                  return (
                    <a
                      key={n}
                      aria-current={n === first && !done.has(prefix + n) ? 'step' : undefined}
                      aria-label={p.title}
                      href={route(n)}
                      title={p.title}>
                      <Mini study={p} />
                      <span>{done.has(prefix + n) ? <Check size={17} /> : number(n)}</span>
                    </a>
                  )
                })}
              </div>
              {bonus && (
                <a className="cg-night-link" href={route(offset) + '&night'}>
                  <span className="sr-only">From {group ? chapters[group - 1] : 'Two Shores'}</span>Night prints ·{' '}
                  {Array.from({ length: 5 }, (_, j) => done.has('night.' + (start + j))).filter(Boolean).length} / 5{' '}
                  <ArrowRight />
                </a>
              )}
            </section>
          )
        })}
      </div>
      <footer>
        <a href={pt ? '?shores&lang=pt' : '?shores'}>
          <BookOpen />
          {pt ? 'Duas margens' : 'Two Shores'}
        </a>
        <a href="?classic">Original story</a>
        <a href={'?curiosities' + (pt ? '' : '&lang=pt')}>
          <ArrowLeftRight />
          {pt ? 'English' : 'Português'}
        </a>
        <a href="?classic&create">
          <Pencil />
          {pt ? 'Criar em inglês' : 'Send a word puzzle'}
        </a>
      </footer>
    </div>
  )
}
export function Gallery() {
  const [prefs, change] = useState(preferences)
  const [raw, setRoute] = useState(readRoute)
  const index = Number(raw) - 1
  const done = useAlbum()
  const first = pt
    ? Math.max(
        0,
        brasil.findIndex((_, i) => !done.has('pt.' + i)),
      )
    : resume(done, read<number>(bookmark, -1))
  const letter = !pt && !calendar && raw === 'letter'
  const n = raw === 'day' && dated ? deal(date) : index
  const page = !calendar && Number.isInteger(n) ? collection[n] : undefined
  const day = !!page && raw === 'day' && dated
  const night = !!page && !pt && !day && query.has('night') && unlocked()[Math.floor(n / 5)]
  const library = '?' + section + lang
  const back = day
    ? '?garden&date=' + date
    : page || letter || calendar
      ? library
      : pt
        ? '?shores&lang=pt#book'
        : '?shores#book'
  const next = day
    ? back
    : night
      ? n % 5 < 4
        ? route(n + 1) + '&night'
        : library
      : n + 1 < collection.length
        ? route(n + 1)
        : pt
          ? library
          : '?curiosities=letter'
  const inGame = !!page
  const chapter = page ? Math.floor(n / 5) : Math.floor(first / 5)
  useEffect(() => {
    const pop = () => setRoute(readRoute())
    addEventListener('popstate', pop)
    return () => removeEventListener('popstate', pop)
  }, [])
  useEffect(() => {
    if (page && !pt && !night && !day) remember(bookmark, n)
  }, [page, n, night, day])
  // Keep the light and the audio context alive between consecutive pages.
  // Local file URLs support fragment navigation even without a web server.
  function follow(e: MouseEvent) {
    if (pt || calendar || day || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const link = (e.target as Element).closest('a')
    const url = link?.getAttribute('href')
    if (!url || !/^\?curiosities(=(letter|\d+))?$/.test(url) || night) return
    e.preventDefault()
    const value = new URLSearchParams(url).get(section) ?? ''
    const dest = location.protocol === 'file:' ? '#journey/' + value : url
    if (page && value) history.replaceState(null, '', dest)
    else history.pushState(null, '', dest)
    setRoute(value)
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (!e.detail)
      requestAnimationFrame(() => {
        const title = document.querySelector('h1')
        if (title) {
          title.tabIndex = -1
          title.focus({ preventScroll: true })
        }
      })
  }
  const id = (night ? 'night.' : pt ? 'pt.' : 'words.') + (day ? date : n)
  useEffect(() => {
    document.documentElement.lang = pt ? 'pt-BR' : 'en'
    document.title = (calendar ? 'Daily garden' : letter ? 'The letter' : (page?.title ?? 'Journey')) + ' · Wordtide'
    setAudio(!prefs.muted)
    remember('wordtide.shores.options', prefs)
  }, [prefs, page, letter])
  const content = calendar ? (
    <Garden />
  ) : letter ? (
    <Letter done={done} first={first} />
  ) : !page ? (
    <Library first={first} />
  ) : 'kind' in page ? (
    <WordPlay key={id} s={night ? transpose(page) : page} id={id} next={next} pt={pt} />
  ) : (
    <Gather key={id} s={page} id={id} next={next} last={n === collection.length - 1} />
  )
  return (
    <main
      className={
        'cg' +
        (inGame ? ' cg-playing' : ' cg-shelf') +
        (calendar ? ' cg-month' : '') +
        (prefs.still ? ' cg-still' : '') +
        (night ? ' cg-night' : '')
      }
      style={accent(chapter)}
      onClick={follow}
      onPointerDownCapture={initAudio}
      onKeyDownCapture={initAudio}>
      <nav>
        <a href={back} aria-label={pt ? 'Voltar' : page || letter || calendar ? 'Back' : 'More stories'}>
          {page || letter || calendar ? <ArrowLeft /> : <BookOpen />}
          <span>
            {day
              ? 'Garden'
              : page || letter || calendar
                ? pt
                  ? 'Páginas'
                  : 'All chapters'
                : pt
                  ? 'Histórias'
                  : 'Stories'}
          </span>
        </a>
        {inGame ? (
          !day && !night && !pt ? (
            <a className="cg-thread-link" href="?curiosities=letter" aria-label="Read your letter">
              <Thread chapter={chapter} done={done} current={n} />
            </a>
          ) : (
            <div className="cg-progress" aria-hidden="true">
              {!day && Array.from({ length: 5 }, (_, i) => <i key={i} data-current={n % 5 === i || undefined} />)}
            </div>
          )
        ) : (
          <div>
            <a href={'?curiosities' + lang} aria-current={!calendar && !letter ? 'page' : undefined}>
              {pt ? 'Curiosidades' : 'Journey'}
            </a>
            {!pt && (
              <a href="?curiosities=letter" aria-label="The letter" aria-current={letter ? 'page' : undefined}>
                <Mail />
                <span>Letter</span>
              </a>
            )}
            <a href="?garden" aria-label="Daily garden" aria-current={calendar ? 'page' : undefined}>
              <CalendarDays />
              <span>{pt ? 'Jardim' : 'Garden'}</span>
            </a>
          </div>
        )}
        <button
          aria-label={pt ? (prefs.muted ? 'Ativar som' : 'Silenciar') : prefs.muted ? 'Sound on' : 'Mute sound'}
          onClick={() => change({ ...prefs, muted: !prefs.muted })}>
          {prefs.muted ? <VolumeX /> : <Volume2 />}
        </button>
      </nav>
      {inGame ? (
        <Light stage={n} theme={night ? 'stars' : stages[chapter].theme} still={prefs.still}>
          {!night && <ChapterArt chapter={stages[chapter].sky} backdrop />}
          {content}
        </Light>
      ) : (
        <>
          <Seascape garden={calendar} chapter={letter ? 7 : chapter} />
          {content}
        </>
      )}
    </main>
  )
}
export function GalleryLinks({ pt }: { pt: boolean }) {
  const done = album()
  const start = homecoming.findIndex((_, i) => !done.has('words.' + (studies.length + i)))

  return (
    <div className="sh-galleries">
      <a href={pt ? '?curiosities&lang=pt' : '?curiosities'}>
        <BookOpen />
        {pt ? 'Curiosidades' : 'Curiosities'}
      </a>
      <a href={'?curiosities=' + (studies.length + 1 + Math.max(0, start))} lang="en">
        <Network />
        Homecoming
      </a>
      <a href="?garden">
        <CalendarDays />
        {pt ? 'Jardim diário' : 'Daily garden'}
      </a>
    </div>
  )
}
