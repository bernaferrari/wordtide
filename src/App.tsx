import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { ArrowRight, Check, CircleHelp, LayoutGrid, Lightbulb, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react'
import { Board } from './Board'
import { Dialog, GuideSwitch, HowTo, LevelMenu, Victory, chapterSize, number } from './Dialogs'
import { Refraction } from './Refraction'
import { initAudio, playSound, setAudio } from './audio'
import { levels } from './game/levels'
import { analyze, canPlace, samePlacement } from './game/rules'
import { guideMove } from './game/guide'
import { getHint } from './game/hints'
import type { Move } from './game/movement'
import { currentPlay, loadProgress, progressReducer, saveProgress } from './game/progress'

type Modal = 'help' | 'levels' | 'win'
const prompts = [
  'Drag words to overlap matching letters. Tap to rotate.',
  'Tap a word to rotate it, then cross matching letters.',
  'Connect all three words at matching letters.',
]

function App() {
  const [progress, dispatch] = useReducer(progressReducer, undefined, loadProgress)
  const { board, history } = currentPlay(progress)
  const { current, sound } = progress
  const level = levels[current]
  const result = analyze(level, board)
  const { won } = result
  const [modal, setModal] = useState<Modal | null>(null)
  const [hint, setHint] = useState<Move | null>(null)
  const [notice, setNotice] = useState('')
  const timeout = useRef<number | undefined>(undefined)
  const victory = useRef<number | undefined>(undefined)
  const chapter = Math.floor(current / chapterSize)
  const showGuide = progress.guide ?? current < 3
  const guide = useMemo(() => showGuide && !won ? guideMove(level, board) : null, [level, board, showGuide, won])
  const switchControl = <GuideSwitch value={showGuide} onChange={() => {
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
    if (outcome.won) {
      playSound('win')
      victory.current = window.setTimeout(() => setModal('win'),
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 760)
    } else if (outcome.groups.length < result.groups.length || outcome.covered > result.covered) {
      playSound('match')
    } else {
      playSound(board[index].vertical === to.vertical ? 'drop' : 'rotate')
    }
  }

  function undo() {
    if (!history.length && !hint) return
    clear()
    if (!hint) dispatch({ type: 'undo' })
    playSound('undo')
  }

  function reset() {
    if (atStart) return
    clear()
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
      const rotate = hint.to.vertical !== board[hint.index].vertical
      return (rotate ? 'Turn ' : 'Move ') + level.words[hint.index] + ' to fit the outline, or tap Place.'
    }
    if (guide) return guide.text
    if (showGuide) return 'Make room for the next word. Hint shows you where.'
    if (level.frame) return 'Fit all the words in the outline. Tap a word to turn it.'
    if (level.pearls.length) {
      const left = level.pearls.length - result.covered
      if (left === 0) return 'All pearls covered. Connect every word.'
      return 'Cover ' + (left === 1 ? (level.pearls.length === 1 ? 'the pearl' : 'the last pearl') : 'the ' + left + ' pearls') + ' with letters' +
        (result.groups.length === 1 ? '.' : ' and connect every word.')
    }
    if (level.rocks.length) return 'Connect all the words around the rocks.'
    if (level.fixed.length) return 'Anchored words stay put. Cross them with other words.'
    if (result.groups.length === 2 && board.length === 3) return 'One more word. Cross it at a matching letter.'
    return prompts[current] ?? 'Connect all the words by crossing matching letters.'
  }

  const prompt = instructions()

  return (
    <main className="scene" onPointerDownCapture={initAudio} onKeyDownCapture={initAudio}>
      <div className="art">
        <Refraction chapter={chapter} />
      </div>
      <header className="topbar">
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
      <div className="play">
        <div className="heading" aria-live="polite">
          <div className="eyebrow level-title">Level {number(current)} <span>/</span> {levels.length}</div>
          <h1>{level.title}</h1>
        </div>
        <Board key={current} level={level} board={board} hint={hint} guide={guide} onMove={move} onCancelHint={clear}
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
      {modal && <Dialog key={modal} kind={modal} onClose={() => open(null)}>
        {modal === 'levels' && <LevelMenu progress={progress} onOpen={visit}>{switchControl}</LevelMenu>}
        {modal === 'help' && <HowTo close={() => open(null)}>{switchControl}</HowTo>}
        {modal === 'win' && <Victory progress={progress} onNext={visit}
          onMenu={() => open('levels')} onReplay={() => visit(current)}>
            {current === 2 && (
              <div className="guide-offer">
                <span>Keep the highlights for later puzzles?</span>
                <GuideSwitch value={progress.guide === true} onChange={() => dispatch({ type: 'guide', enabled: !progress.guide })} />
              </div>
            )}
          </Victory>}
      </Dialog>}
    </main>
  )
}

export default App
