import { ChevronDown } from 'lucide-react'
import { portuguese } from './books'
import { t } from './books/copy'
import type { Level } from './game/types'

export function Passage({ level }: { level: Level }) {
  const { line, passage, scripture } = level
  if (!passage) return null
  if (!scripture)
    return (
      <small className="passage">
        {t('Inspired by')} {passage}
      </small>
    )
  const exact = scripture.includes(line)
  return (
    <details className="passage">
      <summary>
        {exact ? passage : t('Inspired by') + ' ' + passage}
        <ChevronDown size={16} aria-hidden />
      </summary>
      <blockquote>
        {scripture}
        <cite>{portuguese ? 'Bíblia Portuguesa Mundial · em revisão' : 'World English Bible Updated'}</cite>
      </blockquote>
    </details>
  )
}
