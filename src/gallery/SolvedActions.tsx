import { ArrowRight, Download, RotateCcw } from 'lucide-react'

type Props = {
  next: string
  last?: boolean
  pt?: boolean
  onRestart: () => void
  onPoster: () => void
}

export function SolvedActions({ next, last, pt, onRestart, onPoster }: Props) {
  const restart = pt ? 'Recomeçar' : 'Restart'
  const save = pt ? 'Salvar' : 'Poster'
  return (
    <footer className="cg-solved-actions">
      <a className="cg-main" data-finish={last || undefined} href={next}>
        {last ? (pt ? 'Concluir' : 'Finish') : pt ? 'Avançar' : 'Continue'}
        {!last && <ArrowRight />}
      </a>
      <div>
        <button aria-label={restart} title={restart} onClick={onRestart}>
          <RotateCcw />
          <span>{restart}</span>
        </button>
        <button aria-label={save} title={pt ? 'Salvar pôster' : 'Save poster'} onClick={onPoster}>
          <Download />
          <span>{save}</span>
        </button>
      </div>
    </footer>
  )
}
