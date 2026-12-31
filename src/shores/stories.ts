import type { Echo } from './echo.ts'
import { bookLevels } from '../books/index.ts'
import { books } from '../books/catalog.ts'
import type { Rule } from './compile.ts'
import type { Level } from '../game/types.ts'

export type Language = 'en' | 'pt-BR'
export type Page = {
  title: string
  line: string
  pieces: string
  alternate?: string
  reference?: string
  rule?: Rule
  layout?: Level
  echo?: Echo
  lesson?: string
  back?: string
}
export type Story = { id: string; language: Language; title: string; pages: Page[] }

// Each telling can choose its own words. The landscape never looks them up.
function page(title: string, line: string, pieces: string, alternate?: string): Page {
  return { title, line, pieces, alternate }
}

export const brothers: Story = {
  id: 'brothers',
  language: 'en',
  title: 'Two Shores',
  pages: [
    page('First Light', 'The sun was barely up when I found a letter in the sand. The hand was mine.', 'SUN SAND HAND'),
    page('Low Tide', 'The tide had spared one line. “Bring our red kite.”', 'TIDE LINE KITE'),
    page(
      'The Crossing',
      'I took the first boat home. My brother took the last. We hadn’t spoken in years.',
      'BOAT HOME BROTHER LAST',
    ),
    page('Paper Wings', 'He brought the paper. I brought the string. We both brought glue.', 'PAPER BOTH GLUE STRING'),
    page('Reflection', 'In the water we were ten again. He still had both front teeth.', 'WATER TEETH FRONT TEN'),
    page(
      'Day for Night',
      'We lost the last of the light looking for the tail.',
      'LOST LAST LIGHT TAIL',
      'The last time we lost the tail, we were light enough to fly.',
    ),
    page(
      'Two Shores',
      '“I missed you,” I called across the creek. “I know,” he called back.',
      'MISSED ACROSS CREEK BACK KNOW',
    ),
    page(
      'Home',
      'At home we wrote two letters to ourselves. A boat for each. We let the tide take them.',
      'HOME WROTE TWO BOAT TIDE TAKE',
    ),
  ],
}

export const irmaos: Story = {
  id: 'brothers',
  language: 'pt-BR',
  title: 'Duas margens',
  pages: [
    page(
      'Primeira luz',
      'Ao nascer do sol, achei uma carta na areia. Reconheci a letra. Era minha.',
      'SOL LETRA AREIA',
    ),
    page('Maré baixa', 'A maré poupou uma linha. “Traga a nossa pipa vermelha.”', 'MARÉ PIPA LINHA'),
    page(
      'A travessia',
      'Peguei o primeiro barco para casa. Meu irmão pegou o último. Fazia anos que não nos falávamos.',
      'BARCO CASA MEU PEGOU',
    ),
    page('Asas de papel', 'Ele trouxe o papel. Eu trouxe a linha. Nós dois trouxemos cola.', 'PAPEL LINHA DOIS COLA'),
    page(
      'Reflexo',
      'Na água, tínhamos dez anos de novo. Ele ainda tinha os dois dentes da frente.',
      'ÁGUA ANOS DOIS DENTES',
    ),
    page(
      'Anoitecer',
      'Era noite. A linha da pipa apontava para o norte.',
      'NOITE NORTE PIPA LINHA',
      'Ao norte, a pipa sumiu na noite. Desta vez, segurei a linha.',
    ),
    page(
      'Duas margens',
      '“Senti sua falta”, gritei do outro lado do rio. “Eu sei”, ele gritou de volta.',
      'SENTI FALTA OUTRO LADO VOLTA',
    ),
    page(
      'Em casa',
      'Em casa escrevemos duas cartas para nós mesmos. Um barco para cada uma. A maré levou os dois.',
      'CASA DUAS CARTAS BARCO DOIS MARÉ',
    ),
  ],
}

export function fromBook(id: string, chapter = 0): Story {
  const book = books.find(b => b.id === id)!
  const section = book.chapters[chapter]
  const first = book.chapters.slice(0, chapter).reduce((n, c) => n + c.pages.length, 0)
  const pages = bookLevels(book)
    .slice(first, first + section.pages.length)
    .map(layout => ({
      title: layout.title,
      line: layout.line,
      pieces: layout.words.join(' '),
      reference: layout.passage,
      layout,
    }))
  return { id: book.id + '-' + chapter, language: book.language, title: section.title, pages }
}
