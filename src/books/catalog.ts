import { bibleChapters } from './bible.ts'

// The offline compiler chooses positions independently for each language.
// Chapters can override the shared progression without changing the rules.
// A number borrows the decision profile of that story level.
export type Step =
  | number
  | { moves: number; forks: number; split?: boolean; solutions?: number; subtle?: number; outline?: string }

export type Page = [
  title: string,
  text: string,
  pieces: string,
  passage?: string,
  scripture?: string,
  reflection?: string,
]
export type Chapter = {
  title: string
  art: number
  subject?: 'dawn' | 'linen' | 'ark' | 'crossing' | 'shepherd' | 'storm' | 'emmaus'
  pages: Page[]
  progression?: Step[]
}
export type Book = {
  id: string
  language: 'en' | 'pt-BR'
  category: string
  title: string
  chapters: Chapter[]
}

function creation(language: Book['language'], title: string): Book {
  const pt = language === 'pt-BR'
  return {
    id: pt ? 'genesis-pt' : 'genesis',
    language,
    title,
    category: pt ? 'Bíblia' : 'Bible',
    chapters: bibleChapters(pt, title),
  }
}

export const books: Book[] = [
  creation('en', 'In the Beginning'),
  creation('pt-BR', 'No princípio'),
  {
    id: 'varal',
    language: 'pt-BR',
    category: 'Poesia',
    title: 'O varal',
    chapters: [
      {
        title: 'O varal',
        art: 0,
        subject: 'linen',
        pages: [
          ['Manhã', 'No quintal de casa, o sol acorda no varal.', 'CASA SOL VARAL'],
          ['Lençóis', 'Minha avó estende o céu em dois lençóis.', 'AVÓ ESTENDE LENÇÓIS'],
          ['Pregadores', 'Prende cada ponta com um bico de madeira.', 'CADA PONTA BICO'],
          ['Vento', 'O vento entra pela gola e sai pelo punho.', 'VENTO ENTRA GOLA SAI'],
          ['Camisa', 'Por um instante, a camisa vazia do meu pai volta a ter braços.', 'CAMISA VAZIA PAI VOLTA'],
          ['Chuva', 'Uma gota. Duas. Corremos para salvar o céu.', 'GOTA DUAS PARA SALVAR'],
          ['Dobras', 'Ela de um lado, eu do outro. A cada dobra, mais perto.', 'LADO OUTRO CADA DOBRA'],
          [
            'De volta',
            'Hoje dobro a roupa sozinha. Do outro lado, ainda sinto a mão dela.',
            'HOJE DOBRO OUTRO SINTO DELA',
          ],
        ],
      },
    ],
  },
]
