import { ArrowRight, LayoutGrid, Lightbulb, RotateCcw, Volume2, VolumeX } from 'lucide-react'

type BarProps = {
  title: string
  muted: boolean
  done: boolean
  onWall: () => void
  onMute: () => void
  onHelp: () => void
}
export function Bar({ title, muted, done, onWall, onMute, onHelp }: BarProps) {
  return (
    <header className="st-bar">
      <button onClick={onWall} aria-label="All postcards">
        <LayoutGrid />
      </button>
      <h1>{title}</h1>
      <span>
        <button onClick={onMute} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button onClick={onHelp} aria-label="Hint" disabled={done}>
          <Lightbulb />
        </button>
      </span>
    </header>
  )
}

type FrameProps = {
  label: string
  title: string
  next: string
  done: boolean
  onAgain: () => void
  onNext: () => void
}
/** A finished board is printed: the paper border closes around it. */
export function Frame({ label, title, next, done, onAgain, onNext }: FrameProps) {
  return (
    <div className="st-frame" aria-hidden={!done}>
      <div className="st-caption">
        <div>
          <small>{label}</small>
          <h2>{title}</h2>
        </div>
        <button className="st-again" onClick={onAgain} tabIndex={done ? 0 : -1} aria-label="Play this one again">
          <RotateCcw />
        </button>
        <button onClick={onNext} tabIndex={done ? 0 : -1}>
          {next}
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
