import { Rewind } from './Rewind'
import { useVoyageTime } from './voyage/time'
import { unsent } from './game/unsent'
import { VoyageMap, VoyageHeading, VoyageResult, voyagePrompt } from './voyage/Voyage'
import { voyage } from './voyage'
import { colorClass } from './game/tones'
import { book, portuguese } from './books'
import { t } from './books/copy'
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  ArrowRight,
  Share2,
  CloudFog,
  Link2,
  PenLine,
  Check,
  CircleHelp,
  Compass,
  LayoutGrid,
  Lightbulb,
  Scan,
  Eye,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  Waves,
  Sparkle,
  X,
} from 'lucide-react'
import { Currents, currentRoute } from './trials/Currents'
import { ResultShare } from './ResultShare'
import { Studio } from './Studio'
import { draftFor, makePuzzle, type Draft } from './game/composer'
import { parsePuzzleHash } from './game/share'
import type { Level, Placement } from './game/types'
import { Board } from './Board'
import { arrive, departing, land, leave, returning, type Flight } from './motion'
import { Dialog, PreferenceSwitch, HowTo, Victory, chapterSize, number, ChapterProgress } from './Dialogs'
import { LevelMenu } from './LevelMenu'
import { Refraction } from './Refraction'
import { Starburst, VictorySky } from './VictorySky'
import { initAudio, playSound, setAudio, setMix } from './audio'
import { weekdays, days, dayIndex, dayKey } from './game/daily'
import { chapters, chapterArt, daily, levels, story as campaign, otherReadings, alternate } from './game/levels'
import { analyze, cells, samePlacement, slotsFor } from './game/rules'
import { explainFit, guideMove } from './game/guide'
import { bookOpening } from './books/opening'
import { anotherLine, openingQuestions } from './game/opening'
import { clueFor, type Assistance } from './game/clues'
import { getHint } from './game/hints'
import type { LightPulse } from './refractionGL'
import { applyMove, sameCell, type Move } from './game/movement'
import {
  currentPlay,
  nextPuzzle,
  freeSlot,
  loadProgress,
  puzzleAt,
  progressReducer,
  saveProgress,
} from './game/progress'

type Modal = 'studio' | 'help' | 'levels' | 'journal' | 'win'

type CustomPlay = { letter?: number; level: Level; board: Placement[]; history: Placement[][]; shared: boolean }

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
  const [route, setRoute] = useState<ReturnType<typeof currentRoute>>(currentRoute)
  const [draft, setDraft] = useState<Draft>()
  const [custom, setCustom] = useState<CustomPlay | undefined>(incomingPuzzle)
  const [invalidAtStart] = useState(() => window.location.hash.startsWith('#play=') && !custom)
  const preview = custom && !custom.shared && custom.letter === undefined
  const { board, history } = custom ?? currentPlay(progress)
  const { current, music, effects } = progress
  const story = !custom && current !== freeSlot
  const isDaily = daily && story
  const ending = !voyage && !book && !daily && story && current === freeSlot - 1
  const sound = progress.sound && (music > 0 || effects > 0)
  const level = custom?.level ?? puzzleAt(progress)
  const result = analyze(level, board)
  const { won } = result
  const [revealing, setRevealing] = useState(false)
  const [modal, setModal] = useState<Modal | null>(
    !custom && new URLSearchParams(location.search).has('create')
      ? 'studio'
      : voyage && !custom && !progress.solved.length && !progress.games[current]
        ? 'levels'
        : null,
  )
  const [pulse, setPulse] = useState<LightPulse | null>(null)
  const boardArea = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const shareDialog = useRef<HTMLDialogElement>(null)
  const [sharing, setSharing] = useState(false)
  const [flight, setFlight] = useState<Flight>({ kind: 'intro', from: [] })
  const [deal, setDeal] = useState(0)
  const stopFlight = useRef<(() => void) | undefined>(undefined)
  const serial = useRef(0)
  const [hint, setHint] = useState<Assistance | null>(null)
  const [notice, setNotice] = useState('')
  const timeout = useRef<number | undefined>(undefined)
  const victory = useRef<number | undefined>(undefined)
  const chapter =
    custom?.letter ??
    (isDaily
      ? [0, 1, 2, 3, 4, 5, 0][current % 7]
      : chapterArt(current === freeSlot ? progress.freeRound % chapters.length : Math.floor(current / chapterSize)))
  const stage = current === freeSlot ? progress.freeRound : current
  const skyStage = current === freeSlot ? stage : Math.round(((current % chapterSize) * 7) / (chapterSize - 1))
  const showGuide = progress.guide ?? (!custom && !daily && current < 2)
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
  const secondLine = atStart && story && progress.readings?.[current]?.length === 1 && otherReadings[current]

  useLayoutEffect(() => {
    if (route) return
    stopFlight.current = arrive(boardArea.current!, flight)
    return stopFlight.current
  }, [flight, route])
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
    setRevealing(false)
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
      const destination = currentRoute()
      const levels = window.location.hash === '#levels'
      if (!destination && !levels && window.location.hash && !window.location.hash.startsWith('#play=')) return
      setSharing(false)
      setRoute(destination)
      if (levels)
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
      const incoming = incomingPuzzle()
      clear()
      if (window.location.hash.startsWith('#play=') && !incoming) invalid()
      stopFlight.current?.()
      setCustom(incoming)
      setPulse(null)
      setModal(levels ? 'levels' : null)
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
    if (dialog.current?.dataset.leaving) return
    clear()
    const following = modal === 'win' && (replay || id === current + 1) ? levels[id] : undefined
    const carry = following?.words.some(w => level.words.includes(w)) ? following.words : undefined
    const journey = dialog.current ? departing(dialog.current, id, carry) : returning(boardArea.current!, 'next')
    playSound(!dialog.current || journey.kind === 'next' ? 'next' : 'tap')
    leave(dialog.current, journey, () => {
      const game = progress.games[id]
      const solved = game && analyze(puzzleAt(progress, id), game.board).won
      const review = isDaily && solved && !replay
      if (isDaily && !replay && window.location.protocol !== 'file:') {
        const address = new URL(window.location.href)
        address.searchParams.set('daily', id === dayIndex(null) ? '' : dayKey(id))
        window.history.replaceState(window.history.state, '', address)
      }
      if (id === freeSlot && solved && !replay) dispatch({ type: 'another' })
      else {
        dispatch({ type: 'open', id })
        if (solved && !review) {
          const other = replay && otherReadings[id] && progress.readings?.[id]?.length === 1
          dispatch({ type: other ? 'other' : 'replay' })
        }
      }
      setPulse(null)
      setFlight(journey)
      setDeal(n => n + 1)
      setModal(review ? 'win' : null)
    })
  }

  function playCustom(puzzle: Level, letter?: number, restart = false) {
    if (dialog.current?.dataset.leaving) return
    clear()
    playSound('next')
    leave(dialog.current, undefined, () => {
      const saved = letter !== undefined && !restart ? progress.letters?.[letter] : undefined
      const resume = saved && !analyze(puzzle, saved.board).won ? saved : undefined
      setCustom({
        level: puzzle,
        board: resume?.board ?? puzzle.start,
        history: resume?.history ?? [],
        shared: custom?.shared ?? false,
        letter,
      })
      setPulse(null)
      setFlight({ kind: 'intro', from: [] })
      setDeal(n => n + 1)
      setModal(null)
    })
  }

  function updateCustom(game: CustomPlay) {
    setCustom(game)
    if (game.letter !== undefined)
      dispatch({ type: 'letter', chapter: game.letter, play: { board: game.board, history: game.history } })
  }
  function record(next: Placement[]) {
    if (custom) updateCustom({ ...custom, board: next, history: [...history.slice(-59), board] })
    else dispatch({ type: 'move', board: next })
  }

  function move(action: Move) {
    const { index, to, swap } = action
    if (won || modal || samePlacement(board[index], to)) return
    const next = applyMove(level, board, action)
    if (!next) return
    clear()
    stopFlight.current?.()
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
    if (boardArea.current && (match || swap !== undefined)) {
      land(boardArea.current, index, to.vertical)
      if (swap !== undefined) land(boardArea.current, swap, next[swap].vertical)
    }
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
      setRevealing(true)
      victory.current = window.setTimeout(
        () => setModal('win'),
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : ending && !progress.still ? 1450 : 760,
      )
    } else if (match) {
      playSound('match')
    } else {
      playSound(board[index].vertical === to.vertical ? 'drop' : 'rotate')
    }
  }

  const [rewind, setRewind] = useState(0)
  function seek(steps: number) {
    if (!history.at(-steps)) return
    clear()
    if (custom) updateCustom({ ...custom, board: history.at(-steps)!, history: history.slice(0, -steps) })
    else dispatch({ type: 'undo', steps })
    playSound('undo')
  }
  function undo() {
    if (!history.length && !hint) return
    clear()
    setPulse(null)
    if (!hint) {
      setFlight(returning(boardArea.current!, 'undo'))
      if (custom) updateCustom({ ...custom, board: history[history.length - 1], history: history.slice(0, -1) })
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

  function suggest(skip = false) {
    if (won) return
    if (hint?.step === 'preview') {
      move(hint.move)
      return
    }
    message()
    const next = hint?.move ?? getHint(level, board)
    if (!next) return message(t('Try resetting this puzzle for a fresh start.'))
    const direct =
      skip || showGuide || preview || level.openWater || level.stars || (!voyage && (level.fog || level.linked))
    if (direct || hint?.step === 'focus') setHint({ step: 'preview', move: next })
    else if (hint) setHint({ ...hint, step: 'focus' })
    else {
      const clue = clueFor(level, board, next, portuguese)
      if (secondLine) {
        const [a, b] = level.words.filter((_, i) => !samePlacement(levels[current].solution[i], secondLine.solution[i]))
        clue.question = `What if ${a} and ${b} traded places?`
      } else if (atStart && (story || custom?.letter !== undefined) && !daily && !alternate)
        clue.question = (book ? bookOpening : openingQuestions)[level.title] ?? clue.question
      setHint({ step: 'question', move: next, clue })
    }
    playSound('hint')
  }

  useEffect(() => {
    function shortcuts(e: KeyboardEvent) {
      if (route || modal || sharing || e.altKey || e.repeat) return
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      }
      if (e.metaKey || e.ctrlKey) return
      if (e.key === 'Escape') clear()
      if (e.key.toLowerCase() === 'h') suggest(e.shiftKey)
      if (e.key === '?') open('help')
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  })

  function instructions() {
    if (notice) return notice
    if (hint?.step === 'question') return hint.clue.question
    if (hint?.step === 'focus') return hint.clue.focus.text
    if (hint) {
      const placement = hint.move
      const word = level.words[placement.index]
      if (level.openWater || level.stars)
        return portuguese
          ? 'Leve ' + word + ' até a marca ou toque em Colocar.'
          : 'Move ' + word + ' to the highlighted spot, or tap Place.'
      if (!slotsFor(level, placement.index).some(p => samePlacement(p, placement.to))) {
        if (portuguese) return 'Afaste ' + word + ' para abrir espaço.'
        const displaced = level.solution.findIndex(
          (p, i) => level.words[i].length === word.length && samePlacement(p, board[placement.index]),
        )
        if (displaced >= 0 && displaced !== placement.index)
          return 'Set ' + word + ' aside to make room for ' + level.words[displaced] + '.'
        return 'Set ' + word + ' aside to make room. Tap Place to move it.'
      }
      if (level.linked)
        return portuguese
          ? 'Mova ' + word + ' para o contorno ou toque em Colocar.'
          : 'Move ' + word + ' to the dotted outline, or tap Place.'
      return explainFit(level, board, placement)
    }
    if (guide) {
      if (progress.guide || book || voyage) return guide.text
      if (atStart && current === 0) return 'Drag TIDE to match the D’s.'
      if (atStart && current === 1) return guide.text
      return ''
    }
    if (level.voyage) {
      if (level.stars && !atStart)
        return portuguese
          ? `Estrelas acesas: ${result.lit.length} de ${level.stars.length}. Ligue todas as palavras.`
          : `${result.lit.length} of ${level.stars.length} stars lit. Connect every word.`
      return atStart || level.fog ? voyagePrompt(current) : ''
    }
    if (secondLine) return anotherLine[level.title] ?? 'Can you find a different crossing?'
    if (isDaily) return atStart ? days[current].nudge : ''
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
    if (level.linked && atStart)
      return level.linked.map(i => level.words[i]).join(' and ') + ' move together. Drag either word.'
    if (level.fog) {
      const placed = board.filter((p, i) => slotsFor(level, i).some(q => samePlacement(p, q))).length
      if (placed < board.length - 1) return 'Fill the visible outline to clear the fog.'
    }
    if (result.groups.length === 1) return t('Fit every word inside the outline.')
    if (atStart && custom?.letter !== undefined) return 'Unsent letter · Fit every word to open it.'
    if (atStart && custom) return 'Fit the words into the outline.'
    if (atStart && current === 0) return t('Drag matching letters together.')
    if (atStart && current === 1) return t('Tap a word to turn it.')
    if (atStart && level.fixed.length && current === levels.findIndex(l => l.fixed.length))
      return portuguese
        ? 'A âncora mantém ' + level.words[level.fixed[0]] + ' no lugar.'
        : 'The anchor holds ' + level.words[level.fixed[0]] + ' in place.'
    return ''
  }

  useVoyageTime(!!level.voyage && !won && !modal && !route)
  if (route) return <Currents route={route} sound={sound} toggleSound={toggleSound} still={progress.still} />

  const prompt = instructions()
  const simple = story && !level.fog && !level.linked && !level.openWater && !level.stars
  const menuLabel = preview ? 'Editor' : voyage ? (portuguese ? 'Mapa' : 'Map') : daily ? 'Daily archive' : t('Levels')
  const undoLabel = hint ? t('Cancel') : t('Undo')
  function shareResult() {
    if (dialog.current?.dataset.leaving) return
    playSound('tap')
    setSharing(true)
  }
  const hintLabel = won
    ? t('Share result')
    : !hint
      ? t('Hint')
      : hint.step === 'question'
        ? t('Highlight')
        : hint.step === 'focus'
          ? t('Preview')
          : t('Place')

  return (
    <main data-chapter={chapter + 1} className="scene" onPointerDownCapture={initAudio} onKeyDownCapture={initAudio}>
      <div className={'art' + (progress.still ? ' still' : '')}>
        <Refraction
          theme={level.openWater ? 'water' : level.stars ? 'stars' : chapter}
          stage={stage}
          pulse={pulse}
          still={progress.still}
          obscured={sharing || modal === 'studio' || modal === 'levels' || modal === 'journal' || modal === 'win'}
        />
        {won && (
          <VictorySky
            chapter={chapter}
            stage={skyStage}
            ending={ending || (!!level.voyage && progress.solved.length === levels.length)}
            letter={
              story && levels === campaign ? (current === 4 ? 'kite' : current === 9 ? 'spool' : undefined) : undefined
            }
            subject={
              book && story && skyStage === 7 ? book.chapters[Math.floor(current / chapterSize)].subject : undefined
            }
            chapterEnd={!voyage && !book && !daily && story && chapterSize === 8 && skyStage === 7}
          />
        )}
        {pulse && <Starburst key={'pulse-' + pulse.id} pulse={pulse} />}
        {deal > 0 && <div key={'sweep-' + deal} aria-hidden="true" className="prism-sweep" />}
      </div>
      <header className="topbar" inert={!!modal || revealing}>
        <button className="brand" aria-label={t('Wordtide menu')} aria-haspopup="dialog" onClick={() => open('levels')}>
          <img src="./wordtide.svg" alt="" draggable={false} />
          <span className={story && !daily && current > 0 ? 'sr-only' : undefined}>Wordtide</span>
        </button>
        <div className="options">
          {levels === campaign && !custom && (
            <>
              <a className="voyage-shortcut shores-link" href="?shores">
                Two Shores
              </a>
              <a className="voyage-shortcut" href="?voyage" aria-label="Voyage" title="Voyage · 480 puzzles">
                <Compass size={20} />
              </a>
            </>
          )}
          <button
            className="round"
            aria-label={sound ? t('Mute sound') : t('Turn on sound')}
            title={sound ? t('Mute sound') : t('Turn on sound')}
            onClick={toggleSound}>
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="round" aria-label={t('How to play')} title={t('How to play')} onClick={() => open('help')}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <div className="play" data-echo={ending && pulse?.win && !progress.still ? true : undefined} inert={!!modal}>
        <div key={'heading-' + deal} className="heading" aria-live="polite">
          {level.voyage ? (
            <VoyageHeading progress={progress} />
          ) : (
            <>
              <div className={simple && !isDaily ? 'sr-only' : 'eyebrow stage-name'}>
                <span className="level-title">
                  {isDaily
                    ? weekdays[current % 7] + ' · Daily'
                    : custom?.letter !== undefined
                      ? 'Unsent letter ' + number(custom.letter)
                      : custom?.shared
                        ? 'Shared'
                        : custom
                          ? 'Custom'
                          : current === freeSlot
                            ? t('Free play')
                            : t('Level') + ' ' + number(current)}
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
              {simple && !isDaily && <ChapterProgress progress={progress} />}
              <h1 className={custom ? 'custom-title' : simple ? 'story-title' : undefined}>{level.title}</h1>
            </>
          )}
        </div>
        <Board
          ref={boardArea}
          key={deal}
          level={level}
          board={rewind ? (history.at(-rewind) ?? board) : board}
          hint={hint?.step === 'preview' ? hint.move : null}
          guide={hint?.step === 'focus' ? hint.clue.focus : guide}
          onMove={move}
          onBoardPress={won ? () => open('win') : clear}
          onMessage={message}
          blocked={!!rewind || !!modal || won}
        />
        <div className="under-board" inert={revealing}>
          <div className={'guidance' + (hint || notice ? ' active' : '')} aria-live="polite">
            {revealing ? null : won ? (
              <button
                className="continue"
                onClick={() => (custom || isDaily || voyage ? open('win') : visit(nextPuzzle(progress).next))}>
                {custom
                  ? 'View message'
                  : voyage
                    ? portuguese
                      ? 'Ver resultado'
                      : 'View result'
                    : isDaily
                      ? 'View result'
                      : t('Next')}{' '}
                <ArrowRight size={19} />
              </button>
            ) : (
              <span key={prompt}>
                {prompt.split(/(\p{Lu}{2,})/gu).map((part, i) => {
                  const idx = level.words.indexOf(part)
                  const group = result.groups.find(g => g.includes(idx))
                  return group ? (
                    <b className={colorClass(level, Math.min(...group))} key={i}>
                      {part}
                    </b>
                  ) : (
                    part
                  )
                })}
              </span>
            )}
          </div>
          <nav className="toolbar" aria-label={t('Puzzle controls')}>
            <button
              className="levels-action"
              title={menuLabel}
              aria-label={menuLabel}
              onClick={() => open(preview ? 'studio' : 'levels')}>
              <span className="round">{preview ? <PenLine /> : <LayoutGrid />}</span>
              {preview && <span className="action-label">{menuLabel}</span>}
            </button>
            <Rewind
              count={hint ? 0 : history.length}
              pt={portuguese}
              onSeek={seek}
              preview={setRewind}
              onUndo={undo}
              label={undoLabel}
              className="undo-action"
              disabled={!history.length && !hint}>
              <span className="round">{hint ? <X /> : <Undo2 />}</span>
              {hint && <span className="action-label">{undoLabel}</span>}
            </Rewind>
            <button
              onClick={reset}
              className="reset-action"
              title={t('Reset')}
              aria-label={t('Reset')}
              disabled={atStart}>
              <span className="round">
                <RotateCcw />
              </span>
            </button>
            <button
              onClick={won ? shareResult : e => suggest(e.shiftKey)}
              className="hint-button"
              title={hintLabel}
              aria-label={hintLabel}>
              <span className="round">
                {won ? (
                  <Share2 />
                ) : !hint ? (
                  <Lightbulb />
                ) : hint.step === 'question' ? (
                  <Scan />
                ) : hint.step === 'focus' ? (
                  <Eye />
                ) : (
                  <Check />
                )}
              </span>
              {hint && <span className="action-label">{hintLabel}</span>}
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
          {modal === 'win' && (
            <button className="share-result" aria-label={t('Share result')} onClick={shareResult}>
              <Share2 size={18} />
              {isDaily ? 'Share image' : t('Share')}
            </button>
          )}
          {modal === 'studio' && <Studio draft={draft} onChange={setDraft} onPlay={playCustom} />}
          {(modal === 'levels' || modal === 'journal') &&
            (voyage ? (
              <VoyageMap
                progress={progress}
                onOpen={visit}
                stamp={card => dispatch({ type: 'stamp', card })}
                unseal={sea => dispatch({ type: 'unseal', sea })}
              />
            ) : (
              <LevelMenu
                onLetter={i => playCustom(unsent[i], i)}
                read={modal === 'journal'}
                progress={progress}
                onOpen={visit}
                onCreate={() => open('studio')}
              />
            ))}
          {modal === 'help' && (
            <HowTo level={level} close={() => open(null)}>
              <div className="mix">
                <button
                  className="round"
                  aria-label={sound ? t('Mute sound') : t('Turn on sound')}
                  onClick={toggleSound}>
                  {sound ? <Volume2 /> : <VolumeX />}
                </button>
                {(['music', 'effects'] as const).map(channel => (
                  <label key={channel}>
                    {channel === 'music' ? t('Music') : t('Effects')}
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
                label={t('Background motion')}
                detail={
                  window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? t('Paused by Reduced Motion.')
                    : t('Let light ripple with each match.')
                }
                value={!progress.still}
                onChange={() => dispatch({ type: 'still' })}
              />
            </HowTo>
          )}
          {modal === 'win' &&
            (level.voyage ? (
              <VoyageResult
                progress={progress}
                onOpen={visit}
                onMap={() => open('levels')}
                stamp={card => dispatch({ type: 'stamp', card })}
                unseal={sea => dispatch({ type: 'unseal', sea })}
              />
            ) : (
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
                letter={custom?.letter}
                onLetter={i => playCustom(unsent[i], i)}
                onReplay={() => (custom ? playCustom(level, custom.letter, true) : visit(current, true))}
              />
            ))}
        </Dialog>
      )}
      {sharing && (
        <Dialog
          ref={shareDialog}
          kind="share"
          onClose={() => leave(shareDialog.current, undefined, () => setSharing(false))}>
          <ResultShare level={level} board={board} day={isDaily ? current : undefined} />
        </Dialog>
      )}
    </main>
  )
}

export default App
