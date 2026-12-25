import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { ArrowRight, Check, CircleHelp, LayoutGrid, Lightbulb, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react'
import { Board } from './Board'
import { Dialog, PreferenceSwitch, HowTo, Victory, chapterSize, number } from './Dialogs'
import { LevelMenu } from './LevelMenu'
import { Refraction } from './Refraction'
import { initAudio, playSound, setAudio } from './audio'
import { levels } from './game/levels'
import { analyze, canPlace, cells, samePlacement, slotsFor } from './game/rules'
import { guideMove } from './game/guide'
import { getHint } from './game/hints'
import type { LightPulse } from './refractionGL'
import { sameCell, type Move } from './game/movement'
import { currentPlay, loadProgress, progressReducer, saveProgress } from './game/progress'

type Modal = 'help' | 'levels' | 'journal' | 'win'

function App() {
  const [progress, dispatch] = useReducer(progressReducer, undefined, loadProgress)
  const { board, history } = currentPlay(progress)
  const { current, sound } = progress
  const level = levels[current]
  const result = analyze(level, board)
  const { won } = result
  const [modal, setModal] = useState<Modal | null>(null)
  const [pulse, setPulse] = useState<LightPulse | null>(null)
  const boardArea = useRef<HTMLDivElement>(null)
  const serial = useRef(0)
  const [hint, setHint] = useState<Move | null>(null)
  const [notice, setNotice] = useState('')
  const timeout = useRef<number | undefined>(undefined)
  const victory = useRef<number | undefined>(undefined)
  const chapter = Math.floor(current / chapterSize)
  const showGuide = progress.guide ?? current < 3
  const guide = useMemo(() => showGuide && !won ? guideMove(level, board) : null, [level, board, showGuide, won])
  const switchControl = <PreferenceSwitch value={showGuide} onChange={() => {
    dispatch({ type: 'guide', enabled: !showGuide })
    playSound('tap')
  }} />
  const atStart = board.every((p, i) => samePlacement(p, level.start[i]))

  useEffect(() => { saveProgress(progress) }, [progress])
  useEffect(() => { setAudio(sound) }, [sound])
  useEffect(() => () => {
    window.clearTimeout(timeout.current)
    window.clearTimeout(victory.current)
  }, [])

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

  function open(kind: Modal | null) {
    clear()
    setModal(kind)
    playSound('tap')
  }

  function visit(id: number) {
    setPulse(null)
    const game = progress.games[id]
    // A solved level opens as a fresh replay, preserving its completion mark.
    if (game && analyze(levels[id], game.board).won) {
      dispatch({ type: 'open', id })
      dispatch({ type: 'replay' })
    } else dispatch({ type: 'open', id })
    open(null)
  }

  function move({ index, to }: Move) {
    if (won || modal || !canPlace(level, board, index, to) || samePlacement(board[index], to)) return
    clear()
    const next = board.map((p, i) => i === index ? to : p)
    const outcome = analyze(level, next)
    dispatch({ type: 'move', board: next })
    // A fit rewards the geometry the player can see. Equal-length alternatives
    // get identical feedback even if their later crossings will differ.
    const slots = slotsFor(level, index)
    const fit = slots.some(p => samePlacement(p, to))
    const joint = outcome.crossings.find(p => !result.crossings.some(q => sameCell(p, q)))
    const match = fit && (!!joint || !slots.some(p => samePlacement(p, board[index])))
    if ((match || outcome.won) && boardArea.current && !progress.still) {
      const rect = boardArea.current.getBoundingClientRect()
      const places = cells(level.words[index], to)
      const x = joint?.x ?? (to.x + places[places.length - 1].x) / 2
      const y = joint?.y ?? (to.y + places[places.length - 1].y) / 2
      setPulse({
        id: ++serial.current, win: outcome.won,
        x: (rect.left + (x + .5) * rect.width / 9) / window.innerWidth,
        y: (rect.top + (y + .5) * rect.height / 9) / window.innerHeight,
      })
    }
    if (outcome.won) {
      playSound('win')
      victory.current = window.setTimeout(() => setModal('win'),
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 760)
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
    if (!hint) dispatch({ type: 'undo' })
    playSound('undo')
  }

  function reset() {
    if (atStart) return
    clear()
    setPulse(null)
    dispatch({ type: 'move', board: level.start })
    playSound('undo')
  }

  function suggest() {
    if (won) return
    if (hint) { move(hint); return }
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
      if (!slotsFor(level, hint.index).some(p => samePlacement(p, hint.to))) {
        return 'Set ' + word + ' aside to make room. Tap Place to move it.'
      }
      return 'Move ' + word + ' to the dotted outline, or tap Place.'
    }
    if (guide) return guide.text
    const placed = board.filter((p, i) => slotsFor(level, i).some(q => samePlacement(p, q))).length
    if (result.groups.length === 1) return 'You’ve joined the words. Now fill the whole outline.'
    if (placed === board.length - 1) return 'One space left. Check the crossing letters.'
    if (atStart) {
      if (current === 1) return 'Tap a letter to turn its word around that point.'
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
      <div className="art">
        <Refraction chapter={chapter} pulse={pulse} still={progress.still} obscured={modal === 'levels' || modal === 'journal'} />
      </div>
      <header className="topbar" inert={!!modal}>
        <div className="brand"><img src="./wave.svg" alt="" />Wordtide</div>
        <div className="options">
          <button className="round" aria-label={sound ? 'Mute sound' : 'Turn on sound'} title={sound ? 'Mute sound' : 'Turn on sound'}
            onClick={() => {
              setAudio(!sound)
              dispatch({ type: 'sound' })
              if (!sound) playSound('tap')
            }}>
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="round" aria-label="How to play" title="How to play" onClick={() => open('help')}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <div className="play" inert={!!modal}>
        <div className="heading" aria-live="polite">
          <div className="eyebrow level-title">Level {number(current)} <span>/</span> {levels.length}</div>
          <h1>{level.title}</h1>
        </div>
        <Board ref={boardArea} key={current} level={level} board={board} hint={hint} guide={guide} onMove={move} onCancelHint={clear}
          onMessage={message} blocked={!!modal || won} />
        <div className="under-board">
          <div className={'guidance' + (hint || notice ? ' active' : '')} aria-live="polite">
            {won ? <button className="continue" onClick={() => open('win')}>Level complete <ArrowRight size={19} /></button>
              : <span key={prompt}>{prompt.split(/(\b[A-Z]{2,}\b)/g).map((part, i) => {
                const idx = level.words.indexOf(part)
                const group = result.groups.find(g => g.includes(idx))
                return group ? <b className={'color-' + Math.min(...group)} key={i}>{part}</b> : part
              })}</span>}
          </div>
          <nav className="toolbar" aria-label="Puzzle controls">
            <button onClick={() => open('levels')}><span className="round"><LayoutGrid /></span>Levels</button>
            <button onClick={undo} disabled={!history.length && !hint}>
              <span className="round"><Undo2 /></span>{hint ? 'Cancel' : 'Undo'}
            </button>
            <button onClick={reset} disabled={atStart}><span className="round"><RotateCcw /></span>Reset</button>
            <button onClick={won ? () => open('win') : suggest} className="hint-button">
              <span className="round">{won ? <ArrowRight /> : hint ? <Check /> : <Lightbulb />}</span>
              {won ? 'Next' : hint ? 'Place' : 'Hint'}
            </button>
          </nav>
        </div>
      </div>
      {modal && <Dialog key={modal} kind={modal === 'journal' ? 'levels' : modal} onClose={() => open(null)}>
        {(modal === 'levels' || modal === 'journal') &&
          <LevelMenu read={modal === 'journal'} progress={progress} onOpen={visit}>{switchControl}</LevelMenu>}
        {modal === 'help' && <HowTo close={() => open(null)}>
          {switchControl}
          <PreferenceSwitch label="Background motion" detail={window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'Paused by your device’s reduced motion setting.' : 'Let the light drift and ripple with each match.'}
            value={!progress.still} onChange={() => dispatch({ type: 'still' })} />
        </HowTo>}
        {modal === 'win' && <Victory progress={progress} onNext={visit}
          onMenu={() => open('levels')} onRead={() => open('journal')} onReplay={() => visit(current)}>
            {current === 2 && (
              <div className="guide-offer">
                <span>Keep the highlights for later puzzles?</span>
                <PreferenceSwitch value={progress.guide === true} onChange={() => dispatch({ type: 'guide', enabled: !progress.guide })} />
              </div>
            )}
          </Victory>}
      </Dialog>}
    </main>
  )
}

export default App
