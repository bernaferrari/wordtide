import { echoSolutions, tray, validEcho, type Echo } from './echo.ts'
import type { Story, Page } from './stories.ts'

// Each number after a source is the zero-based letter initially on the
// upper beam. Lowercase marks the shared cell of the two destination words.
function page(
  title: string,
  line: string,
  lesson: string,
  deal: string,
  beams: number[],
  across: string,
  down: string,
  docked = '',
): Page {
  const parts = deal.normalize('NFC').split(' ')
  const sources = parts.map(w => w.slice(0, -1))
  const words = [across, down].map(w => w.toUpperCase())
  const dx = across.search(/\p{Ll}/u),
    dy = down.search(/\p{Ll}/u)
  const left = Math.floor((9 - across.length) / 2)
  const top = 8
  const targets = [
    { x: left, y: top + dy, vertical: false },
    { x: left + dx, y: top, vertical: true },
  ]
  const single = beams.length === 1
  const e: Echo = {
    sources,
    beams,
    goals: single ? [words[1]] : words,
    slots: single ? [targets[1]] : targets,
    anchor: single ? { word: words[0], at: targets[0] } : undefined,
    start: parts.map((w, x) => ({ x, y: beams[0] - Number(w.at(-1)), vertical: true })),
  }
  beams.forEach((_, j) => e.start.push(e.slots[Number(docked[j])] ?? tray(e, j)))
  if (
    ![1, 2].includes(beams.length) ||
    beams[0] < 0 ||
    ![3, 4].includes(down.length) ||
    (!single && down.length !== across.length) ||
    ![down.length, down.length + 1].includes(sources.length) ||
    sources.some(w => !/^\p{Lu}{3,5}$/u.test(w)) ||
    !validEcho(e, e.start)
  )
    throw Error('Check Echo sources: ' + title)
  const solution = echoSolutions(e)[0]
  if (!solution || dx < 0 || dy < 0 || words[0][dx] !== words[1][dy]) throw Error('Check Echo layout: ' + title)
  return {
    title,
    line,
    pieces: words.join(' '),
    rule: 'plain',
    echo: e,
    lesson,
    layout: { title, line, words: [...sources, ...e.goals], start: e.start, solution, fixed: [] },
  }
}

export const echo: Story = {
  id: 'echo',
  language: 'en',
  title: 'Echo',
  pages: [
    page(
      'Inside a Shell',
      'My brother held a shell to my ear. “Can you hear the sea?”',
      'The glowing letters make SEA. Drag the pale word into the outline.',
      'SAND0 TREE2 WAVE1',
      [2],
      'SHeLL',
      'SeA',
    ),
    page(
      'Offshore',
      'We took the little boat out. It was my turn to row.',
      'Slide a tall word up or down to change one letter.',
      'BROW0 MOON1 WAVE0',
      [2],
      'BoAT',
      'RoW',
    ),
    page(
      'The Cliffs',
      '“Can you hear me?” he called to the cliffs on the far shore.',
      'Drag one tall word sideways onto another to trade places.',
      'HILL0 SAND1 ROCK0 TREE2',
      [2],
      'SHOrE',
      'HEAr',
    ),
    page(
      'Last Light',
      '“One!” he shouted. The sun was just touching the water.',
      'Two beams make two echoes. Drag each into its own outline.',
      'SNOW0 TURN1 ONCE1',
      [1, 3],
      'SUn',
      'OnE',
    ),
    page(
      'Tea for Two',
      '“Tea?” I offered. “Sea!” the cliffs replied.',
      'A word that moves can change both echoes.',
      'AWAY1 HERE1 TEST0',
      [1, 3],
      'SeA',
      'TeA',
    ),
    page(
      'Across the Bay',
      '“Come here!” I called. His answer sounded very near.',
      'The word beyond the light can trade places with any other.',
      'DEER0 REACH1 ECHO0 PHONE0 EYE0',
      [1, 3],
      'HeRE',
      'NeAR',
    ),
    page(
      'Reflection',
      'The sea held the whole sky. He dipped his oar into a cloud.',
      'Follow the arrows. The lower beam reads from the right.',
      'SAY0 PEAK0 EARS1',
      [1, -3],
      'sEA',
      'sKY',
    ),
    page(
      'The Reply',
      'We waved at a passing boat. Two boys on deck gave us the very same wave.',
      'Both echoes are right. Are they in the right places?',
      'SAW0 AWAY0 MOVE0 HERE1',
      [1, 3],
      'SaME',
      'WaVE',
      '10',
    ),
    page(
      'A Question',
      '“What would you do with an echo if you could tame one?” he asked.',
      'Can you turn RATE into TAME and still keep WHAT?',
      'WARM0 HEART0 EARTH1 OTHER1 WATER0',
      [1, 3],
      'WHaT',
      'TaME',
      '01',
    ),
    page(
      'The Long Way',
      '“Take it home,” I whispered. “Home,” came the echo, in my brother’s voice.',
      'One last crossing. Listen for the returning echo.',
      'BOTH0 GOES1 CAME1 THROW0 EYE0',
      [1, -3],
      'HoME',
      'ECHo',
    ),
  ],
}
export const eco: Story = {
  id: 'echo',
  language: 'pt-BR',
  title: 'Eco',
  pages: [
    page(
      'Na concha',
      'Meu irmão encostou uma concha na minha orelha. “Está ouvindo o mar?”',
      'As letras acesas formam MAR. Arraste a palavra clara até o contorno.',
      'MATO0 CASA1 RIO0',
      [2],
      'PRaIA',
      'MaR',
    ),
    page(
      'No remo',
      'Saímos de barco pela foz do rio. Era a minha vez de remar.',
      'Deslize uma palavra para cima ou para baixo para mudar uma letra.',
      'FRIO0 PIPA1 BOCA1',
      [2],
      'FoZ',
      'RIo',
    ),
    page(
      'Uma gota',
      'Vi uma gota na ponta do remo. Meu irmão jurou que viu o mar inteiro.',
      'Arraste uma palavra para o lado, sobre outra, para trocá-las.',
      'GOLA0 CASA1 TETO0 BOCA1',
      [2],
      'REMo',
      'GoTA',
    ),
    page(
      'Última luz',
      'O sol ainda estava no céu quando a lua apareceu.',
      'Duas linhas de luz formam dois ecos. Encaixe os dois.',
      'SALA0 VOOU1 ALMA1',
      [1, 3],
      'SOl',
      'lUA',
    ),
    page(
      'Amanhã',
      '“Até amanhã!” O som voltou com a voz do mar.',
      'Ao mover uma palavra, os dois ecos podem mudar.',
      'TOCA0 SOMOS1 AMOR1',
      [1, 3],
      'mAR',
      'SOm',
    ),
    page(
      'Do outro lado',
      'Do outro lado da baía, alguém gritou meu nome.',
      'Troque uma das palavras pela que ficou fora da luz.',
      'NOVA0 LEVE1 VEIO0 MEDO1 NELA0',
      [1, 3],
      'NoME',
      'LADo',
    ),
    page(
      'Reflexo',
      'Vi nossa casa de cabeça para baixo no rio. Pela primeira vez na vida, toquei no telhado.',
      'Siga as setas. A linha de baixo começa à direita.',
      'DIAS0 DUAS1 ARCO1 VOAR1',
      [1, -3],
      'CaSA',
      'VIDa',
    ),
    page(
      'A resposta',
      '“Onde você está?” Uma onda bateu no casco.',
      'Os ecos estão certos. Será que estão no lugar certo?',
      'FOGO1 NUNCA0 DADO0 VELA1',
      [1, 3],
      'OnDE',
      'OnDA',
      '10',
    ),
    page(
      'A pergunta',
      '“Quantas vozes vão chegar em casa?” “Duas”, disse ele.',
      'Troque DOIS por DUAS sem perder CASA.',
      'CEDO0 AMOR0 SAIU0 MAIS1 ESTA1',
      [1, 3],
      'CAsA',
      'DUAs',
      '01',
    ),
    page(
      'O caminho de volta',
      '“Hora de voltar!” Ouvi a voz da nossa mãe. Era meu irmão. Por um segundo, tínhamos oito anos.',
      'Um último cruzamento. Preste atenção na volta do eco.',
      'VOOS1 RISO1 TINHA0 NOVA1 OUTRA1',
      [1, -3],
      'HoRA',
      'oUVI',
    ),
  ],
}

// One echo is already seated. Reversing the columns preserves that
// palindrome while the other echo becomes a different word.
function lookingGlass(language: Story['language'], title: string, scene: Page, back: string): Story {
  return { id: 'mirror', language, title, pages: [{ ...scene, back }] }
}

export const mirror = lookingGlass(
  'en',
  'Looking Glass',
  page(
    'Still Noon',
    'At noon we watched the river flow between the trees.',
    'Turn WOLF into FLOW. Can you keep NOON the whole time?',
    'SNOW1 COLOR1 POOL1 SNIFF1',
    [1, 3],
    'FLoW',
    'NoON',
    '1',
  ),
  'At noon a wolf came down to drink. We held our breath.',
)

export const espelho = lookingGlass(
  'pt-BR',
  'Espelho',
  page(
    'Ida e volta',
    'Meu irmão embrulhou o osso num guardanapo. Escreveu “com amor”.',
    'Transforme ROMA em AMOR. Consegue manter OSSO o tempo todo?',
    'VOAR1 SUOR0 SOM0 BOCA1',
    [1, 3],
    'AMoR',
    'oSSO',
    '1',
  ),
  '“Roma”, li do outro lado. O osso era para a nossa cachorra.',
)
