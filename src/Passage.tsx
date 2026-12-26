import { ChevronDown, Info } from 'lucide-react'
import { portuguese } from './books'
import { t } from './books/copy'
import { almeidaNotice, csbNotice } from './books/copyright'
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
  const edition = portuguese ? 'BLIVRE' : 'CSB'
  return (
    <details className="passage">
      <summary>
        {exact ? passage + ' · ' + edition : t('Inspired by') + ' ' + passage}
        <ChevronDown size={16} aria-hidden />
      </summary>
      <blockquote>{scripture}</blockquote>
      <details className="translation">
        <summary>
          {portuguese ? 'Almeida · Bíblia Livre (BLIVRE)' : 'Christian Standard Bible (CSB)'}
          <Info size={14} aria-hidden />
        </summary>
        <div>{portuguese ? almeidaNotice : csbNotice}</div>
      </details>
    </details>
  )
}
