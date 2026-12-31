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
  Flower2,
  Volume2,
  VolumeX,
  Pencil,
  BookOpen,
  ArrowLeftRight,
} from 'lucide-react'
import { initAudio, setAudio } from '../audio'
import { preferences, remember } from '../shores/save'
import { brasil, descriptions, studies, transpose } from './words'
import { windows, decode } from './glass'
import { Mini, Flower } from './Art'
import { album, unlocked } from './session'
import { deal, stamp } from './schedule'
import { WordPlay } from './WordPlay'
import { Tideglass, Workshop } from './Tideglass'
import { chapters } from '../game/verses'
import './gallery.css'

const query = new URLSearchParams(location.search)
const pt = query.has('curiosities') && query.get('lang') === 'pt' && query.get('curiosities') !== 'day'
const collection = pt ? brasil : studies
const glass = query.has('glass')
const calendar = query.has('garden')
const section = glass ? 'glass' : 'curiosities'
const lang = pt ? '&lang=pt' : ''
const route = (idx: number) => '?' + section + '=' + (idx + 1) + lang
const raw = query.get(section)
const index = Number(raw) - 1
const name = glass ? 'Tideglass' : pt ? 'Curiosidades' : 'Curiosities'
const number = (n: number) => String(n + 1).padStart(2, '0')
const today = stamp()
const date = query.get('date') ?? ''
const dated =
  /^\d{4}-\d\d-\d\d$/.test(date) &&
  date <= today &&
  Number.isFinite(Date.parse(date)) &&
  date === stamp(new Date(date + 'T12:00:00'))
const daylink = (d: string, g: boolean) => '?' + (g ? 'glass' : 'curiosities') + '=day&date=' + d
const code = location.hash.slice(1)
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
          const a = done.has('words.' + date),
            b = done.has('glass.' + date)
          return (
            <button
              aria-label={date + (a ? ' words complete' : '') + (b ? ' glass complete' : '')}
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
                    fill={k % 2 ? (a ? '#63eadc' : '#ffffff14') : b ? '#ff9877' : '#ffffff14'}
                  />
                ))}
              </svg>
              <b>{i + 1}</b>
            </button>
          )
        })}
      </div>
      <h2>{d.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      {[false, true].map(g => (
        <a className="cg-daily" key={String(g)} href={daylink(day, g)}>
          {g ? <Flower g={windows[deal(day, true)].start} /> : <Mini study={studies[deal(day, false)]} />}
          <span>
            <small>{g ? 'Tideglass' : d.getDay() === 0 ? 'Sunday curiosity' : 'Curiosities'}</small>
            {(g ? windows : studies)[deal(day, g)].title}
          </span>
          {done.has((g ? 'glass.' : 'words.') + day) ? <Check /> : <ArrowRight />}
        </a>
      ))}
      <p>Each page adds four petals. Come back to earlier dates whenever you like.</p>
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
  const pages = glass ? windows : collection
  const prefix = glass ? 'glass.' : pt ? 'pt.' : 'words.'
  const first = Math.max(
    0,
    pages.findIndex((_, i) => !done.has(prefix + i)),
  )
  const [input, write] = useState('')
  const proof = input.trim().split('#').at(-1)!
  return (
    <div className="cg-library">
      <section className="cg-cover">
        <div>
          <small>
            {pages.length} {glass ? 'windows' : pt ? 'jogos' : 'puzzles'}
          </small>
          <h1>{name}</h1>
          <p>
            {glass
              ? 'Mix pigments and split light to paint a flower in every window.'
              : pt
                ? 'Descubra cinco maneiras de brincar com as palavras.'
                : 'Tuck words inside each other, read them backwards, or fold the page in two.'}
          </p>
          <a className="cg-main" href={route(first)}>
            {pt ? 'Jogar' : first ? 'Continue' : 'Play'}
            <ArrowRight />
          </a>
        </div>
      </section>
      <div className="cg-index">
        {Array.from({ length: glass ? 3 : collection.length / 5 }, (_, group) => {
          const start = group * (glass ? 6 : 5)
          const title = glass
            ? ['Pigments', 'Light & thread', 'Reflections'][group]
            : pt
              ? 'Pequenos achados'
              : descriptions[collection[start].kind][0]
          const bonus = !glass && !pt && opened[group]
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
              <div className={glass ? 'cg-six' : ''}>
                {pages.slice(start, start + (glass ? 6 : 5)).map((p, j) => {
                  const n = start + j
                  return (
                    <a
                      key={n}
                      aria-current={n === first && !done.has(prefix + n) ? 'step' : undefined}
                      aria-label={p.title}
                      href={route(n)}
                      title={p.title}>
                      {'slots' in p ? <Mini study={p} /> : <Flower g={p.start} />}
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
      {glass ? (
        <section className="cg-workshop">
          <h2>Make a window</h2>
          <a className="cg-main" href="?glass=edit">
            <Pencil />
            Workshop
          </a>
          <label>
            Play a shared window
            <input placeholder="Paste a link or code" value={input} onChange={e => write(e.target.value)} />
          </label>
          {input &&
            (decode(proof) ? (
              <a href={'?glass=shared#' + proof}>
                Open puzzle
                <ArrowRight />
              </a>
            ) : (
              <p>That code is incomplete or the solution could not be verified.</p>
            ))}
        </section>
      ) : (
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
      )}
    </div>
  )
}
export function Gallery() {
  const [prefs, change] = useState(preferences)
  const n = raw === 'day' && dated ? deal(date, glass) : index
  const size = glass ? windows.length : collection.length
  const playing = Number.isInteger(n) && n >= 0 && n < size
  const day = playing && raw === 'day' && dated
  const night = playing && !glass && !pt && !day && query.has('night') && unlocked()[Math.floor(n / 5)]
  const shared = glass && raw === 'shared' ? decode(code) : undefined
  const library = '?' + section + lang
  const back = day
    ? '?garden&date=' + date
    : playing || shared || raw === 'edit'
      ? library
      : pt
        ? '?shores&lang=pt'
        : '?shores'
  const next = day
    ? back
    : night
      ? n % 5 < 4
        ? route(n + 1) + '&night'
        : library
      : n + 1 < size
        ? route(n + 1)
        : library
  const inGame = !calendar && (playing || !!shared || (glass && raw === 'edit'))
  const id = (night ? 'night.' : glass ? 'glass.' : pt ? 'pt.' : 'words.') + (day ? date : n)
  useEffect(() => {
    document.documentElement.lang = pt ? 'pt-BR' : 'en'
    document.title =
      (calendar ? 'Daily garden' : playing ? (glass ? windows : collection)[n].title : name) + ' · Wordtide'
    setAudio(!prefs.muted)
    remember('wordtide.shores.options', prefs)
  }, [prefs, n, playing])
  const content = calendar ? (
    <Garden />
  ) : glass && raw === 'edit' ? (
    <Workshop />
  ) : glass && raw === 'shared' ? (
    shared ? (
      <Tideglass
        pane={{ title: 'A window for you', start: shared, lesson: 'Fill the petals and clear every piece.' }}
        id={'shared.' + code}
        next={library}
      />
    ) : (
      <div className="cg-garden">
        <h2>Incomplete window</h2>
        <p>The solution could not be verified. Try pasting the full code.</p>
        <a href="?glass">Tideglass</a>
      </div>
    )
  ) : playing ? (
    glass ? (
      <Tideglass pane={windows[n]} id={id} next={next} />
    ) : (
      <WordPlay s={night ? transpose(collection[n]) : collection[n]} id={id} next={next} pt={pt} />
    )
  ) : (
    <Library />
  )
  return (
    <main
      className={
        'cg' +
        (inGame ? ' cg-playing' : ' cg-shelf') +
        (glass ? ' cg-glass-page' : '') +
        (calendar ? ' cg-month' : '') +
        (prefs.still ? ' cg-still' : '') +
        (night ? ' cg-night' : '')
      }
      onPointerDownCapture={initAudio}
      onKeyDownCapture={initAudio}>
      <nav>
        <a href={back} aria-label={pt ? 'Voltar' : 'Back'}>
          <ArrowLeft />
          <span>
            {day ? 'Garden' : playing || shared || raw === 'edit' ? (pt ? 'Páginas' : 'All puzzles') : 'Wordtide'}
          </span>
        </a>
        {inGame ? (
          <div className="cg-progress" aria-hidden="true">
            {playing &&
              !day &&
              Array.from({ length: glass ? 6 : 5 }, (_, i) => (
                <i key={i} data-current={n % (glass ? 6 : 5) === i || undefined} />
              ))}
          </div>
        ) : (
          <div>
            <a href={'?curiosities' + lang} aria-current={!glass && !calendar ? 'page' : undefined}>
              {pt ? 'Curiosidades' : 'Curiosities'}
            </a>
            <a href="?glass" aria-current={glass ? 'page' : undefined}>
              Tideglass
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
          stage={playing ? n : 0}
          theme={night ? 'stars' : glass ? 'water' : Math.floor(n / 5) % 6}
          still={prefs.still}>
          {content}
        </Light>
      ) : (
        <>
          <Seascape glass={glass} garden={calendar} />
          {content}
        </>
      )}
    </main>
  )
}
export function GalleryLinks({ pt }: { pt: boolean }) {
  return (
    <div className="sh-galleries">
      <a href={pt ? '?curiosities&lang=pt' : '?curiosities'}>
        <BookOpen />
        {pt ? 'Curiosidades' : 'Curiosities'}
      </a>
      <a href="?glass">
        <Flower2 />
        Tideglass
      </a>
      <a href="?garden">
        <CalendarDays />
        {pt ? 'Jardim diário' : 'Daily garden'}
      </a>
    </div>
  )
}
