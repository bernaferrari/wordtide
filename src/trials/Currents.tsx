import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Lightbulb,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'
import { initAudio, playSound } from '../audio'
import { Dialog } from '../Dialogs'
import { Refraction } from '../Refraction'
import type { LightPulse } from '../refractionGL'
import { Starburst, VictorySky } from '../VictorySky'
import { drift } from './Drift'
import { confluence } from './Confluence'
import { hinges } from './Hinges'
import { mix } from './mix'
import { position } from './graph'
import { Illustration } from './Illustration'
import './currents.css'

export const sets = [
  {
    name: 'Drift',
    slug: 'drift',
    puzzles: drift,
    theme: 'water',
    sky: 1,
    tint: '#7cf4ea',
    intro: 'Pass a letter between words.',
    rule: 'Match the word below each strip. Move a gold letter to another word, even if you have to borrow it back later.',
  },
  {
    name: 'Confluence',
    slug: 'confluence',
    puzzles: confluence,
    theme: 'stars',
    sky: 2,
    tint: '#ffb5a2',
    intro: 'Join words into pairs.',
    rule: 'Join every pair to make compound words. When two words need the same partner, look for the one with no other choice. Pull a pair apart or tap its chain to split it.',
  },
  {
    name: 'Hinges',
    slug: 'hinges',
    puzzles: hinges,
    theme: 3,
    sky: 3,
    tint: '#c8b1ff',
    intro: 'Swing words around a letter.',
    rule: 'Tap or drag a word to turn it around its gold pin. Cross matching letters in every dotted square. If a word blocks the way, move it first.',
  },
] as const

type Route = 'menu' | { set: number; index: number; step?: number }
export function currentRoute(): Route | null {
  const hash = window.location.hash
  if (hash === '#currents') return 'menu'
  const mixed = /^#mix\/([1-9]\d?)$/.exec(hash)
  if (mixed) {
    const step = Number(mixed[1]) - 1
    if (!mix[step]) return null
    const [set, index] = mix[step]
    return { set, index, step }
  }
  const match = /^#(drift|confluence|hinges)\/([1-4])$/.exec(hash)
  if (match) return { set: sets.findIndex(s => s.slug === match[1]), index: Number(match[2]) - 1 }
  return null
}

const storage = 'letterdrift.currents.1'
const url = (set: number, index: number) => '#' + sets[set].slug + '/' + (index + 1)
function navigate(hash: string, replace = false) {
  playSound(hash === '#currents' || hash === '#levels' ? 'page' : 'next')
  if (replace) window.location.replace(hash)
  else window.location.hash = hash
}
function loadSolved(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(storage) ?? '[]')
    if (Array.isArray(list)) return list.filter(v => typeof v === 'string')
  } catch {
    /* Private browsing can block storage. */
  }
  return []
}
type Props = { route: Route; sound: boolean; toggleSound: () => void; still: boolean }

export function Currents({ route, sound, toggleSound, still }: Props) {
  const [done, setDone] = useState(loadSolved)
  const [serial, setSerial] = useState(0)
  const resume = mix.findIndex(([i, j]) => !done.includes(url(i, j)))
  const speaker = (
    <button className="round" aria-label={sound ? 'Mute sound' : 'Turn on sound'} onClick={toggleSound}>
      {sound ? <Volume2 /> : <VolumeX />}
    </button>
  )
  function complete(id: string) {
    if (done.includes(id)) return
    const next = [...done, id]
    setDone(next)
    try {
      localStorage.setItem(storage, JSON.stringify(next))
    } catch {
      /* Keep progress for this session. */
    }
  }
  return (
    <main
      onPointerDownCapture={initAudio}
      onKeyDownCapture={initAudio}
      className={'scene currents' + (still ? ' currents-still' : '')}>
      {route === 'menu' ? (
        <div
          className="current-map"
          onKeyDown={e => {
            if (e.key === 'Escape') navigate('#levels', true)
          }}>
          <div className="topbar">
            <button className="map-return" onClick={() => navigate('#levels', true)}>
              <ArrowLeft size={19} />
              Levels
            </button>
            <div className="options">{speaker}</div>
          </div>
          <h1>Currents</h1>
          <div className="map-list">
            {sets.map((s, i) => {
              const first = s.puzzles.findIndex((_, n) => !done.includes(url(i, n)))
              return (
                <section
                  key={s.slug}
                  className={'current-stop ' + s.slug + '-stop'}
                  style={{ '--tint': s.tint } as CSSProperties}>
                  <button
                    className="stop-art"
                    aria-label={'Play ' + s.name}
                    onClick={() => navigate(url(i, Math.max(first, 0)))}>
                    <Illustration set={i} />
                  </button>
                  <div className="stop-text">
                    <h2>{s.name}</h2>
                    <p>{s.intro}</p>
                    <nav aria-label={s.name}>
                      {s.puzzles.map((p, n) => {
                        const solved = done.includes(url(i, n))
                        return (
                          <button
                            key={p.title}
                            aria-label={s.name + ' ' + (n + 1) + ', ' + p.title + (solved ? ', complete' : '')}
                            title={p.title}
                            data-done={solved || undefined}
                            onClick={() => navigate(url(i, n))}>
                            <span>{solved ? <Check size={18} /> : n + 1}</span>
                          </button>
                        )
                      })}
                    </nav>
                  </div>
                </section>
              )
            })}
          </div>
          <button className="primary play-mix" onClick={() => navigate('#mix/' + (Math.max(0, resume) + 1))}>
            {resume === -1 ? 'Replay mix' : resume > 0 ? 'Continue mix' : 'Play mix'} <ArrowRight size={18} />
          </button>
        </div>
      ) : (
        <Passage
          key={url(route.set, route.index) + ':' + serial}
          route={route}
          speaker={speaker}
          still={still}
          onComplete={complete}
          replay={() => setSerial(n => n + 1)}
        />
      )}
    </main>
  )
}

function Passage({
  route: { set, index, step },
  speaker,
  still,
  onComplete,
  replay,
}: {
  route: Exclude<Route, 'menu'>
  speaker: React.ReactNode
  still: boolean
  onComplete: (id: string) => void
  replay: () => void
}) {
  const group = sets[set]
  const trial = group.puzzles[index]
  const [history, setHistory] = useState([trial.initial])
  const state = history[history.length - 1]
  const [hint, setHint] = useState<ReturnType<typeof trial.hint> | null>(null)
  const [feedback, setFeedback] = useState('')
  const [modal, setModal] = useState<'help' | 'finish' | null>(null)
  const [pulse, setPulse] = useState<LightPulse | null>(null)
  const contact = useRef({ x: 0.5, y: 0.5 })
  const dialog = useRef<HTMLDialogElement>(null)
  const won = trial.solved(state)
  const start = position(state) === position(trial.initial)
  const last = index === group.puzzles.length - 1
  const next = step === undefined ? (last ? set + 1 : set) : mix[step + 1]?.[0]
  const ending = !sets[next]
  const dest = ending ? '#currents' : step !== undefined ? '#mix/' + (step + 2) : url(next, last ? 0 : index + 1)
  const toMap = () => navigate('#currents', true)
  const guide = feedback || hint?.text || trial.guide(state)
  useEffect(() => {
    if (!won) return
    const timer = window.setTimeout(
      () => setModal('finish'),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 960,
    )
    return () => window.clearTimeout(timer)
  }, [won])
  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(''), 2400)
    return () => window.clearTimeout(timer)
  }, [feedback])
  function clear() {
    setHint(null)
    setFeedback('')
    setPulse(null)
  }
  function move(next: number[], reset = false) {
    if (won || modal || position(state) === position(next)) return
    clear()
    setHistory([...history.slice(-59), next])
    const win = trial.solved(next)
    playSound(win ? 'win' : reset ? 'reset' : 'match')
    if (win) onComplete(url(set, index))
    if (!still && !reset) setPulse({ ...contact.current, win, id: performance.now() })
  }
  function suggest() {
    if (won || modal) return
    setFeedback('')
    if (hint) move(hint.next)
    else {
      playSound('hint')
      setHint(trial.hint(state))
    }
  }
  function undo() {
    if (won || (!hint && history.length <= 1)) return
    playSound('undo')
    clear()
    if (!hint) setHistory(history.slice(0, -1))
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || modal || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'Escape') {
        if (hint || feedback) clear()
        else toMap()
      }
      if (won) return
      if (e.key.toLowerCase() === 'h') suggest()
      if (e.key.toLowerCase() === 'z') undo()
      if (e.key.toLowerCase() === 'r') move(trial.initial, true)
      if (e.key === '?') setModal('help')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const Board = trial.Board
  return (
    <>
      <div className={'art' + (still ? ' still' : '')}>
        <Refraction theme={group.theme} stage={index * 2 + set} pulse={pulse} still={still} obscured={!!modal} />
        {won && <VictorySky chapter={group.sky} stage={index * 2 + 1} />}
        {pulse && <Starburst key={pulse.id} pulse={pulse} />}
        <div aria-hidden className="prism-sweep" />
      </div>
      <header className="topbar" inert={!!modal}>
        <button className="brand" aria-label="Letterdrift menu" onClick={toMap}>
          <img src="./letterdrift.svg" alt="" draggable={false} /> Letterdrift
        </button>
        <div className="options">
          {speaker}
          <button className="round" aria-label="How to play" disabled={won} onClick={() => setModal('help')}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <div className="play trial-play" inert={!!modal} style={{ '--tint': group.tint } as CSSProperties}>
        <div className="heading" aria-live="polite">
          <span className="eyebrow">
            {group.name} · 0{index + 1}
          </span>
          <h1>{trial.title}</h1>
        </div>
        <div
          className={'board-shell trial-board' + (won ? ' finished' : '')}
          role="group"
          aria-label={group.name + ' puzzle'}
          onPointerUpCapture={e => {
            contact.current = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }
          }}
          onKeyDownCapture={() => {
            contact.current = { x: 0.5, y: 0.5 }
          }}>
          <Board
            state={state}
            hint={hint?.next ?? null}
            onMove={move}
            onMessage={setFeedback}
            blocked={!!modal || won}
          />
        </div>
        <div className="under-board">
          <div className={'guidance' + (hint ? ' active' : '')} aria-live="polite">
            {won ? (
              <button className="continue" onClick={() => setModal('finish')}>
                Puzzle complete <ArrowRight size={18} />
              </button>
            ) : (
              <span key={guide}>{guide}</span>
            )}
          </div>
          <nav aria-label="Puzzle controls" className="toolbar">
            <button onClick={toMap}>
              <span className="round">
                <Waves />
              </span>
              Currents
            </button>
            <button onClick={undo} disabled={won || (!hint && history.length <= 1)}>
              <span className="round">
                <Undo2 />
              </span>
              {hint ? 'Cancel' : 'Undo'}
            </button>
            <button onClick={() => move(trial.initial, true)} disabled={won || start}>
              <span className="round">
                <RotateCcw />
              </span>
              Reset
            </button>
            <button className="hint-button" onClick={won ? () => setModal('finish') : suggest}>
              <span className="round">{won ? <ArrowRight /> : hint ? <Check /> : <Lightbulb />}</span>
              {won ? 'Next' : hint ? 'Place' : 'Hint'}
            </button>
          </nav>
        </div>
      </div>
      {modal && (
        <Dialog ref={dialog} kind={'current-' + modal} onClose={() => setModal(null)}>
          <span className="eyebrow">
            {group.name} · 0{index + 1}
          </span>
          <h2 id="dialog-title">{trial.title}</h2>
          {modal === 'finish' ? (
            <>
              <p className="current-verse">{trial.reveal?.(state) ?? trial.line}</p>
              <button className="primary" onClick={() => navigate(dest, true)}>
                {ending ? 'All currents' : next !== set ? 'Next · ' + sets[next].name : 'Next puzzle'}
                <ArrowRight size={19} />
              </button>
              <div className="current-more">
                {!ending && (
                  <button onClick={toMap}>
                    <Waves />
                    Currents
                  </button>
                )}
                <button
                  onClick={() => {
                    playSound('reset')
                    replay()
                  }}>
                  <RotateCcw />
                  Replay
                </button>
              </div>
            </>
          ) : (
            <>
              <Illustration set={set} />
              <p>{group.rule}</p>
              <p>Use Hint to preview one move. Place makes it for you.</p>
              <button className="primary" onClick={() => setModal(null)}>
                Keep playing
              </button>
            </>
          )}
        </Dialog>
      )}
    </>
  )
}
