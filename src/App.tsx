import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  ArrowRight,
  CloudFog,
  Link2,
  PenLine,
  Check,
  CircleHelp,
  LayoutGrid,
  Lightbulb,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  Waves,
  Sparkle,
} from 'lucide-react'
import { Studio } from './Studio'
import { draftFor, makePuzzle, type Draft } from './game/composer'
import { parsePuzzleHash } from './game/share'
import { placed as applyMove } from './game/pieces'
import type { Level, Placement } from './game/types'
import { Board } from './Board'
import { arrive, departing, land, leave, returning, type Flight } from './motion'
import { Dialog, PreferenceSwitch, HowTo, Victory, chapterSize, number } from './Dialogs'
import { LevelMenu } from './LevelMenu'
import { Refraction } from './Refraction'
import { Starburst, VictorySky } from './VictorySky'
import { initAudio, playSound, setAudio, setMix } from './audio'
import { chapters } from './game/levels'
import { analyze, canPlace, cells, samePlacement, slotsFor } from './game/rules'
import { guideMove } from './game/guide'
import { getHint } from './game/hints'
import type { LightPulse } from './refractionGL'
import { sameCell, type Move } from './game/movement'
import { currentPlay, freeSlot, loadProgress, puzzleAt, progressReducer, saveProgress } from './game/progress'

type Modal = 'studio' | 'help' | 'levels' | 'journal' | 'win'

type CustomPlay = { level: Level; board: Placement[]; history: Placement[][]; shared: boolean }

function incomingPuzzle(): CustomPlay | undefined {
  const draft = parsePuzzleHash(window.location.hash)
  if (!draft) return
  const level = makePuzzle(draft)
  if (typeof level !== 'string') return { level, board: level.start, history: [], shared: true }
}

function clearLink() {
  if (window.location.hash.startsWith('#play='))
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
}

function App() {
  const [progress, dispatch] = useReducer(progressReducer, undefined, loadProgress)
  const [draft, setDraft] = useState<Draft>()
  const [custom, setCustom] = useState<CustomPlay | undefined>(incomingPuzzle)
  const [invalidAtStart] = useState(() => window.location.hash.startsWith('#play=') && !custom)
  const preview = custom && !custom.shared
  const { board, history } = custom ?? currentPlay(progress)
  const { current, music, effects } = progress
  const sound = progress.sound && (music > 0 || effects > 0)
  const level = custom?.level ?? puzzleAt(progress)
  const result = analyze(level, board)
  const { won } = result
  const [modal, setModal] = useState<Modal | null>(null)
  const [pulse, setPulse] = useState<LightPulse | null>(null)
  const boardArea = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [flight, setFlight] = useState<Flight>({ kind: 'intro', from: [] })
  const [deal, setDeal] = useState(0)
  const stopFlight = useRef<(() => void) | undefined>(undefined)
  const serial = useRef(0)
  const [hint, setHint] = useState<Move | null>(null)
  const [notice, setNotice] = useState('')
  const timeout = useRef<number | undefined>(undefined)
  const victory = useRef<number | undefined>(undefined)
  const chapter = current === freeSlot ? progress.freeRound % chapters.length : Math.floor(current / chapterSize)
  const stage = current === freeSlot ? progress.freeRound : current
  const showGuide = progress.guide ?? (!custom && current < 3)
  const guide = useMemo(() => (showGuide && !won ? guideMove(level, board) : null), [level, board, showGuide, won])
  const switchControl = (
    <PreferenceSwitch
      value={showGuide}
      onChange={() => {
        dispatch({ type: 'guide', enabled: !showGuide })
        playSound('tap')
      }}
    />
  )
  const atStart = board.every((p, i) => samePlacement(p, level.start[i]))

  useLayoutEffect(() => {
    stopFlight.current = arrive(boardArea.current!, flight)
    return stopFlight.current
  }, [flight])
  useEffect(() => {
    saveProgress(progress)
  }, [progress])
  useLayoutEffect(() => {
    setMix(music, effects)
  }, [music, effects])
  useLayoutEffect(() => {
    setAudio(sound)
  }, [sound])
  useEffect(
    () => () => {
      window.clearTimeout(timeout.current)
      window.clearTimeout(victory.current)
    },
    [],
  )

  function toggleSound() {
    setAudio(!sound)
    dispatch({ type: 'sound' })
    if (!sound) playSound('tap')
  }

  function message(value = '') {
    window.clearTimeout(timeout.current)
    setNotice(value)
    if (value) timeout.current = window.setTimeout(() => setNotice(''), 2900)
  }

  function clear() {
    window.clearTimeout(victory.current)
    setHint(null)
    message()
  }

  useEffect(() => {
    const invalid = () => {
      clearLink()
      message('This puzzle link is incomplete or invalid.')
    }
    if (invalidAtStart) invalid()
    function follow() {
      if (window.location.hash && !window.location.hash.startsWith('#play=')) return
      const incoming = incomingPuzzle()
      clear()
      if (window.location.hash && !incoming) invalid()
      stopFlight.current?.()
      setCustom(incoming)
      setPulse(null)
      setModal(null)
      setFlight({ kind: 'intro', from: [] })
      setDeal(n => n + 1)
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [invalidAtStart])

  function open(kind: Modal | null) {
    if (dialog.current?.dataset.leaving) return
    clear()
    stopFlight.current?.()
    playSound('tap')
    leave(dialog.current, undefined, () => {
      if ((kind === 'levels' && custom) || (kind === 'studio' && custom?.shared)) {
        clearLink()
        setCustom(undefined)
        setDeal(n => n + 1)
        setPulse(null)
      }
      setModal(kind)
    })
  }

  function visit(id: number, replay = false) {
    if (!dialog.current || dialog.current.dataset.leaving) return
    clear()
    const journey = departing(dialog.current, id)
    playSound(journey.kind === 'next' ? 'next' : 'tap')
    leave(dialog.current, journey, () => {
      const game = progress.games[id]
      const solved = game && analyze(puzzleAt(progress, id), game.board).won
      if (id === freeSlot && solved && !replay) dispatch({ type: 'another' })
      else {
        dispatch({ type: 'open', id })
        if (solved) dispatch({ type: 'replay' })
      }
      setPulse(null)
      setFlight(journey)
      setDeal(n => n + 1)
      setModal(null)
    })
  }

  function playCustom(puzzle: Level) {
    if (dialog.current?.dataset.leaving) return
    clear()
    playSound('next')
    leave(dialog.current, undefined, () => {
      setCustom({ level: puzzle, board: puzzle.start, history: [], shared: custom?.shared ?? false })
      setPulse(null)
      setFlight({ kind: 'intro', from: [] })
      setDeal(n => n + 1)
      setModal(null)
    })
  }

  function record(next: Placement[]) {
    if (custom) setCustom({ ...custom, board: next, history: [...history.slice(-59), board] })
    else dispatch({ type: 'move', board: next })
  }

  function move({ index, to }: Move) {
    if (won || modal || !canPlace(level, board, index, to) || samePlacement(board[index], to)) return
    clear()
    stopFlight.current?.()
    const next = applyMove(level, board, index, to)
    const outcome = analyze(level, next)
    record(next)
    // A fit rewards the geometry the player can see. Equal-length alternatives
    // get identical feedback even if their later crossings will differ.
    const slots = slotsFor(level, index)
    const fit = slots.some(p => samePlacement(p, to))
    const before = level.stars ? result.lit : result.crossings
    const after = level.stars ? outcome.lit : outcome.crossings
    const joint = after.find(p => !before.some(q => sameCell(p, q)))
    const match =
      level.openWater || level.stars ? !!joint : fit && (!!joint || !slots.some(p => samePlacement(p, board[index])))
    if (match && boardArea.current) land(boardArea.current, index, to.vertical)
    if ((match || outcome.won) && boardArea.current && !progress.still) {
      const rect = boardArea.current.getBoundingClientRect()
      const places = cells(level.words[index], to)
      const x = joint?.x ?? (to.x + places[places.length - 1].x) / 2
      const y = joint?.y ?? (to.y + places[places.length - 1].y) / 2
      setPulse({
        id: ++serial.current,
        win: outcome.won,
        x: (rect.left + ((x + 0.5) * rect.width) / 9) / window.innerWidth,
        y: (rect.top + ((y + 0.5) * rect.height) / 9) / window.innerHeight,
      })
    }
    if (outcome.won) {
      playSound('win')
      victory.current = window.setTimeout(
        () => setModal('win'),
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 760,
      )
    } else if (match) {
      playSound('match')
    } else {
      playSound(board[index].vertical === to.vertical ? 'drop' : 'rotate')
    }
  }

  function undo() {
    if (!history.length && !hint) return
    clear()
    setPulse(null)
    if (!hint) {
      setFlight(returning(boardArea.current!, 'undo'))
      if (custom) setCustom({ ...custom, board: history[history.length - 1], history: history.slice(0, -1) })
      else dispatch({ type: 'undo' })
    }
    playSound('undo')
  }

  function reset() {
    if (atStart) return
    clear()
    setPulse(null)
    setFlight(returning(boardArea.current!, 'reset'))
    record(level.start)
    playSound('reset')
  }

  function suggest() {
    if (won) return
    if (hint) {
      move(hint)
      return
    }
    message()
    const next = getHint(level, board)
    if (!next) message('Try resetting this puzzle for a fresh start.')
    setHint(next)
    playSound('hint')
  }

  useEffect(() => {
    function shortcuts(e: KeyboardEvent) {
      if (modal || e.altKey || e.repeat) return
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      }
      if (e.metaKey || e.ctrlKey) return
      if (e.key === 'Escape') clear()
      if (e.key.toLowerCase() === 'h') suggest()
      if (e.key === '?') open('help')
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  })

  function instructions() {
    if (notice) return notice
    if (hint) {
      const word = level.words[hint.index]
      if (level.openWater || level.stars) return 'Move ' + word + ' to the highlighted spot, or tap Place.'
      if (!slotsFor(level, hint.index).some(p => samePlacement(p, hint.to))) {
        return 'Set ' + word + ' aside to make room. Tap Place to move it.'
      }
      return 'Move ' + word + ' to the dotted outline, or tap Place.'
    }
    if (guide) return guide.text
    if (level.openWater) {
      if (result.groups.length === board.length) return 'Build your own crossword. Join matching letters anywhere.'
      if (result.groups.length === 2) return 'Connect the two groups at a matching letter.'
      return 'Connect all the words into one crossword.'
    }
    if (level.stars) {
      if (!custom && current === 7 && atStart) return 'Drag the R in RING onto the gold R in FIRST.'
      if (!level.stars.some(star => board.some((p, i) => cells(level.words[i], p).some(c => sameCell(star, c))))) {
        return 'Place a letter on a star. Cross it with a match.'
      }
      if (!result.lit.length) return 'Cross matching letters at every gold star.'
      if (result.lit.length === level.stars.length) return 'All stars lit. Connect the last words.'
      const left = level.stars.length - result.lit.length
      if (result.groups.length === 1)
        return left === 1 ? 'Move a crossing onto the last star.' : 'Move the crossings onto the gold stars.'
      return left === 1
        ? 'One star left. Cross two words there.'
        : left + ' stars left. Cross matching letters on each.'
    }
    const placed = board.filter((p, i) => slotsFor(level, i).some(q => samePlacement(p, q))).length
    if (level.linked && atStart)
      return level.linked.map(i => level.words[i]).join(' and ') + ' move together. Drag either word.'
    if (level.fog && placed < board.length - 1) return 'Fill the visible outline to clear the fog.'
    if (result.groups.length === 1) return 'You’ve joined the words. Now fill the whole outline.'
    if (placed === board.length - 1) return 'One space left. Check the crossing letters.'
    if (atStart && !custom) {
      if (current === 1) return 'Drag a word into the outline. It turns to fit.'
      if (current === 3) return 'Drag matching letters together. The word turns to fit.'
      if (current === 4) return 'Tap a word to turn it. Drag it into the outline.'
      if (current === 6) return 'Equal lengths? Check the crossing letters.'
      if (level.fixed.length) return level.words[level.fixed[0]] + ' is anchored. Build around it.'
      if (current === 16) return 'Count the dots. Which space fits WEATHER?'
      if (current === 17) return 'Two words have five letters. Check the crossings.'
      if (placed === 0) return 'Fit a word into the outline. Tap to turn it.'
      return 'Drag matching letters together to fill the outline.'
    }
    if (!placed) return 'Fit the words inside the outline. Tap to rotate.'
    return placed + ' of ' + board.length + ' spaces filled. Match letters where words cross.'
  }

  const prompt = instructions()

  return (
    <main data-chapter={chapter + 1} className="scene" onPointerDownCapture={initAudio} onKeyDownCapture={initAudio}>
      <div className={'art' + (progress.still ? ' still' : '')}>
        <Refraction
          theme={level.openWater ? 'water' : level.stars ? 'stars' : chapter}
          stage={stage}
          pulse={pulse}
          still={progress.still}
          obscured={modal === 'studio' || modal === 'levels' || modal === 'journal' || modal === 'win'}
        />
        {won && <VictorySky chapter={chapter} stage={stage} />}
        {pulse && <Starburst key={pulse.id} pulse={pulse} />}
        {deal > 0 && <div key={deal} aria-hidden="true" className="prism-sweep" />}
      </div>
      <header className="topbar" inert={!!modal}>
        <div className="brand">
          <img src="./letterdrift.svg" alt="" />
          Letterdrift
        </div>
        <div className="options">
          <button
            className="round"
            aria-label={sound ? 'Mute sound' : 'Turn on sound'}
            title={sound ? 'Mute sound' : 'Turn on sound'}
            onClick={toggleSound}>
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="round" aria-label="How to play" title="How to play" onClick={() => open('help')}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <div className="play" inert={!!modal}>
        <div key={'heading-' + deal} className="heading" aria-live="polite">
          <div className="eyebrow stage-name">
            <span className="level-title">
              {custom?.shared
                ? 'Shared'
                : custom
                  ? 'Custom'
                  : current === freeSlot
                    ? 'Free play'
                    : 'Level ' + number(current)}
            </span>
            {level.linked && (
              <span className="extra-name">
                <Link2 />
                Linked Words
              </span>
            )}
            {level.fog && (
              <span className="extra-name">
                <CloudFog />
                Fog
              </span>
            )}
            {level.openWater && (
              <span className="water-name">
                <Waves aria-hidden="true" />
                Open Water
              </span>
            )}
            {level.stars && (
              <span className="map-name">
                <Sparkle aria-hidden="true" />
                Star Map
              </span>
            )}
          </div>
          <h1 className={custom ? 'custom-title' : undefined}>{level.title}</h1>
        </div>
        <Board
          ref={boardArea}
          key={deal}
          level={level}
          board={board}
          hint={hint}
          guide={guide}
          onMove={move}
          onCancelHint={clear}
          onMessage={message}
          blocked={!!modal || won}
        />
        <div className="under-board">
          <div className={'guidance' + (hint || notice ? ' active' : '')} aria-live="polite">
            {won ? (
              <button className="continue" onClick={() => open('win')}>
                Level complete <ArrowRight size={19} />
              </button>
            ) : (
              <span key={prompt}>
                {prompt.split(/(\b[A-Z]{2,}\b)/g).map((part, i) => {
                  const idx = level.words.indexOf(part)
                  const group = result.groups.find(g => g.includes(idx))
                  return group ? (
                    <b className={'color-' + Math.min(...group)} key={i}>
                      {part}
                    </b>
                  ) : (
                    part
                  )
                })}
              </span>
            )}
          </div>
          <nav className="toolbar" aria-label="Puzzle controls">
            <button className="levels-action" onClick={() => open(preview ? 'studio' : 'levels')}>
              <span className="round">{preview ? <PenLine /> : <LayoutGrid />}</span>
              {preview ? 'Editor' : 'Levels'}
            </button>
            <button onClick={undo} className="undo-action" disabled={!history.length && !hint}>
              <span className="round">
                <Undo2 />
              </span>
              {hint ? 'Cancel' : 'Undo'}
            </button>
            <button onClick={reset} className="reset-action" disabled={atStart}>
              <span className="round">
                <RotateCcw />
              </span>
              Reset
            </button>
            <button onClick={won ? () => open('win') : suggest} className="hint-button">
              <span className="round">{won ? <ArrowRight /> : hint ? <Check /> : <Lightbulb />}</span>
              {won ? 'Next' : hint ? 'Place' : 'Hint'}
            </button>
          </nav>
        </div>
      </div>
      {modal && (
        <Dialog
          ref={dialog}
          key={modal}
          kind={modal === 'journal' ? 'levels' : modal}
          onClose={() => open(modal === 'studio' ? 'levels' : null)}>
          {modal === 'studio' && <Studio draft={draft} onChange={setDraft} onPlay={playCustom} />}
          {(modal === 'levels' || modal === 'journal') && (
            <LevelMenu read={modal === 'journal'} progress={progress} onOpen={visit} onCreate={() => open('studio')} />
          )}
          {modal === 'help' && (
            <HowTo level={level} close={() => open(null)}>
              <div className="mix">
                <button className="round" aria-label={sound ? 'Mute sound' : 'Turn on sound'} onClick={toggleSound}>
                  {sound ? <Volume2 /> : <VolumeX />}
                </button>
                {(['music', 'effects'] as const).map(channel => (
                  <label key={channel}>
                    {channel === 'music' ? 'Music' : 'Effects'}
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={progress[channel]}
                      aria-valuetext={progress[channel] + '%'}
                      style={{ backgroundSize: progress[channel] + '% 4px, 100% 4px' }}
                      onChange={e => dispatch({ type: 'mix', channel, volume: e.currentTarget.valueAsNumber })}
                      onPointerUp={() => {
                        if (channel === 'effects') playSound('match')
                      }}
                      onKeyUp={e => {
                        if (channel === 'effects' && /^(Arrow|Page|Home|End)/.test(e.key)) playSound('match')
                      }}
                    />
                  </label>
                ))}
              </div>
              {switchControl}
              <PreferenceSwitch
                label="Background motion"
                detail={
                  window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'Paused by Reduced Motion.'
                    : 'Let light ripple with each match.'
                }
                value={!progress.still}
                onChange={() => dispatch({ type: 'still' })}
              />
            </HowTo>
          )}
          {modal === 'win' && (
            <Victory
              progress={progress}
              onNext={visit}
              onMenu={() => open('levels')}
              onRead={() => open('journal')}
              custom={custom?.level}
              shared={custom?.shared}
              onEdit={() => {
                if (custom?.shared && !draft) setDraft(draftFor(''))
                open('studio')
              }}
              onReplay={() => (custom ? playCustom(level) : visit(current, true))}
            />
          )}
        </Dialog>
      )}
    </main>
  )
}

export default App
