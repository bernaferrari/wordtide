import { Light } from './Light'
import { Seascape } from './Scenes'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Network,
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
import { album, unlocked } from './session'
import { deal, stamp } from './schedule'
import { WordPlay } from './WordPlay'
import { Gather } from './Gather'
import { chapters } from '../game/verses'
import './gallery.css'

const query = new URLSearchParams(location.search)
const pt = query.has('curiosities') && query.get('lang') === 'pt' && query.get('curiosities') !== 'day'
const collection = pt ? brasil : [...studies, ...homecoming]
const calendar = query.has('garden')
const section = 'curiosities'
const lang = pt ? '&lang=pt' : ''
const route = (idx: number) => '?' + section + '=' + (idx + 1) + lang
const raw = query.get(section)
const index = Number(raw) - 1
const name = pt ? 'Curiosidades' : 'Curiosities'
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
function Library() {
  const done = album(),
    opened = unlocked()
  const pages = collection
  const prefix = pt ? 'pt.' : 'words.'
  const first = Math.max(
    0,
    pages.findIndex((_, i) => !done.has(prefix + i)),
  )
  return (
    <div className="cg-library">
      <section className="cg-cover">
        <div>
          <small>
            {pages.length} {pt ? 'jogos' : 'puzzles'}
          </small>
          <h1>{name}</h1>
          <p>
            {pt
              ? 'Descubra cinco maneiras de brincar com as palavras.'
              : 'Start with a word inside a word. Finish by joining whole crosswords.'}
          </p>
          <a className="cg-main" href={route(first)}>
            {pt ? 'Jogar' : first ? 'Continue' : 'Play'}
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
            <section key={group}>
              <h2>
                {title}
                {bonus && (
                  <small>
                    <Check />
                    From {group ? chapters[group - 1] : 'Two Shores'}
                  </small>
                )}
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
                  Night prints ·{' '}
                  {Array.from({ length: 5 }, (_, j) => done.has('night.' + (start + j))).filter(Boolean).length} / 5{' '}
                  <ArrowRight />
                </a>
              )}
            </section>
          )
        })}
      </div>
      <footer>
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
  const n = raw === 'day' && dated ? deal(date) : index
  const page = !calendar && Number.isInteger(n) ? collection[n] : undefined
  const day = !!page && raw === 'day' && dated
  const night = !!page && !pt && !day && query.has('night') && unlocked()[Math.floor(n / 5)]
  const library = '?' + section + lang
  const back = day ? '?garden&date=' + date : page ? library : pt ? '?shores&lang=pt' : '?shores'
  const next = day
    ? back
    : night
      ? n % 5 < 4
        ? route(n + 1) + '&night'
        : library
      : n + 1 < collection.length
        ? route(n + 1)
        : library
  const inGame = !!page
  const id = (night ? 'night.' : pt ? 'pt.' : 'words.') + (day ? date : n)
  useEffect(() => {
    document.documentElement.lang = pt ? 'pt-BR' : 'en'
    document.title = (calendar ? 'Daily garden' : (page?.title ?? name)) + ' · Wordtide'
    setAudio(!prefs.muted)
    remember('wordtide.shores.options', prefs)
  }, [prefs, page])
  const content = calendar ? (
    <Garden />
  ) : !page ? (
    <Library />
  ) : 'kind' in page ? (
    <WordPlay s={night ? transpose(page) : page} id={id} next={next} pt={pt} />
  ) : (
    <Gather s={page} id={id} next={next} last={n === collection.length - 1} />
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
      onPointerDownCapture={initAudio}
      onKeyDownCapture={initAudio}>
      <nav>
        <a href={back} aria-label={pt ? 'Voltar' : 'Back'}>
          <ArrowLeft />
          <span>{day ? 'Garden' : page ? (pt ? 'Páginas' : 'All puzzles') : 'Wordtide'}</span>
        </a>
        {inGame ? (
          <div className="cg-progress" aria-hidden="true">
            {page && !day && Array.from({ length: 5 }, (_, i) => <i key={i} data-current={n % 5 === i || undefined} />)}
          </div>
        ) : (
          <div>
            <a href={'?curiosities' + lang} aria-current={!calendar ? 'page' : undefined}>
              {pt ? 'Curiosidades' : 'Curiosities'}
            </a>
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
        <Light
          stage={n}
          theme={
            night
              ? 'stars'
              : n >= studies.length
                ? ([1, 'water', 4, 2, 0] as const)[n - studies.length]
                : Math.floor(n / 5) % 6
          }
          still={prefs.still}>
          {content}
        </Light>
      ) : (
        <>
          <Seascape garden={calendar} />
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
