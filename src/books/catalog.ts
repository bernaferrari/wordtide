// The offline compiler chooses positions independently for each language.
// Chapters can override the shared progression without changing the rules.
// A number borrows the decision profile of that story level.
export type Step =
  | number
  | { moves: number; forks: number; split?: boolean; solutions?: number; subtle?: number; outline?: string }

export type Page = [title: string, text: string, pieces: string, passage?: string]
export type Chapter = { title: string; art: number; subject?: 'dawn' | 'linen'; pages: Page[]; progression?: Step[] }
export type Book = {
  id: string
  language: 'en' | 'pt-BR'
  category: string
  title: string
  chapters: Chapter[]
}

const passages = ['1:1–2', '1:3–5', '1:6–8', '1:9–13', '1:14–19', '1:20–23', '1:24–31', '2:1–3']
function creation(language: Book['language'], title: string, pages: Page[]): Book {
  const pt = language === 'pt-BR'
  return {
    id: pt ? 'genesis-pt' : 'genesis',
    language,
    title,
    category: pt ? 'Bíblia' : 'Bible',
    chapters: [
      {
        title,
        art: pt ? 4 : 2,
        subject: 'dawn',
        pages: pages.map(([name, line, pieces], i) => [
          name,
          line,
          pieces,
          (pt ? 'Gênesis ' : 'Genesis ') + passages[i],
        ]),
      },
    ],
  }
}

// Original retellings of Genesis 1:1–2:3, not quotations from a translation.
export const books: Book[] = [
  creation('en', 'In the Beginning', [
    ['Over the Deep', 'Before the first dawn, the Spirit of God moved over the deep.', 'SPIRIT MOVED DEEP'],
    ['A Voice', 'God spoke, and light broke through the dark.', 'SPOKE BROKE DARK'],
    ['Between', 'God made a space between the waters and called it sky.', 'GOD WATERS CALLED'],
    ['First Green', 'Dry land rose from the sea. Green shoots took root.', 'DRY LAND ROSE SEA'],
    ['Timekeepers', 'The sun keeps time by day. At night, the moon and stars take their turn.', 'SUN TIME STARS TAKE'],
    ['Alive', 'The seas teem with fish. Wings beat against the sky.', 'SEAS TEEM FISH WINGS'],
    ['In His Image', 'God made man and woman in his own image and gave them care of the earth.', 'GOD MADE MAN GAVE'],
    ['Holy Rest', 'God blessed the seventh day and made it holy. His work was done.', 'SEVENTH DAY MADE HOLY DONE'],
  ]),
  creation('pt-BR', 'No princípio', [
    ['Sobre as águas', 'Antes da primeira manhã, o Espírito de Deus pairava sobre as águas.', 'DEUS SOBRE ÁGUAS'],
    ['Uma voz', 'Deus falou, e a luz abriu caminho na escuridão.', 'FALOU LUZ ABRIU'],
    ['Entre as águas', 'Deus abriu um espaço entre as águas e o chamou de céu.', 'DEUS ABRIU ÁGUAS'],
    ['Primeiro verde', 'Do mar saiu a terra seca. Do chão, a erva e o fruto.', 'TERRA SECA ERVA FRUTO'],
    ['O tempo', 'O sol marca o dia. A lua e as estrelas velam pela noite.', 'MARCA DIA LUA VELAM'],
    ['Asas', 'O mar se enche de vida. As aves abrem as asas no céu.', 'VIDA AVES ABREM ASAS'],
    [
      'À sua imagem',
      'Deus criou o homem e a mulher à sua imagem e lhes deu a terra para cuidar.',
      'DEUS CRIOU HOMEM LHES',
    ],
    [
      'Descanso',
      'Deus abençoou o sétimo dia e o fez santo. Sua obra estava pronta.',
      'SÉTIMO SANTO OBRA ESTAVA PRONTA',
    ],
  ]),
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
