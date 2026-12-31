import { voyage, inPortuguese } from '../voyage/index.ts'
import { books, type Book } from './catalog.ts'
import deals from './deals.json' with { type: 'json' }
import { colorChapters } from '../game/tones.ts'
import { layout } from '../game/layout.ts'
import type { Level } from '../game/types.ts'

export const library = [{ id: '', title: 'Wordtide', category: 'Story', language: 'en' }, ...books]

export function bookLevels(book: Book): Level[] {
  const positions: Record<string, string[][]> = deals
  const pages = book.chapters
    .flatMap(c => c.pages)
    .map(([title, line, pieces, passage, scripture, reflection], i) => {
      const [start, answer] = positions[book.id][i]
      return { title, line, words: pieces.split(' '), passage, scripture, reflection, ...layout(start, answer) }
    })
  return colorChapters(pages, book.chapters[0].pages.length)
}

const query = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
export const book = ['daily', 'cut', 'variations'].some(k => query.has(k))
  ? undefined
  : books.find(b => b.id === query.get('book'))
export const portuguese = book?.language === 'pt-BR' || ((voyage || query.has('shores')) && inPortuguese)
