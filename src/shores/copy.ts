import type { Rule } from './compile.ts'

const notes: Record<Rule, [string, string]> = {
  plain: ['Cross the words at matching letters.', 'Cruze as palavras nas letras iguais.'],
  dawn: [
    'Drag a word into the outline. Match the letters where they cross.',
    'Arraste uma palavra até o contorno. Cruze as letras iguais.',
  ],
  ebb: [
    'Tap to turn a word. Each crossing reveals more of the outline.',
    'Toque para girar. Cada cruzamento revela mais do contorno.',
  ],
  crossing: ['Drag either linked word to move both.', 'Arraste uma das palavras ligadas para mover as duas.'],
  wings: ['Tap either linked word to turn the pair.', 'Toque em uma das palavras ligadas para girar as duas.'],
  reflection: ['Two words fit. Do they belong there?', 'Duas palavras se encaixam. Será que estão no lugar certo?'],
  twilight: ['Two arrangements tell two different memories.', 'Duas soluções revelam lembranças diferentes.'],
  bridge: ['One word can join both sides.', 'Uma palavra pode unir as duas margens.'],
  home: [
    'Fit the linked words to reveal the next crossing.',
    'Encaixe as palavras ligadas para revelar o próximo cruzamento.',
  ],
}
export function labels(pt: boolean) {
  const l = (a: string, b: string) => (pt ? b : a)
  return {
    echoHelp: l(
      'Each beam reads a letter from every word it crosses. Follow the arrows. Slide a word up or down, or drag it sideways to swap. Fit the pale echoes over the letters below. They keep changing even after you place them. An underline marks a letter to change. The arrow shows the word you need.',
      'Cada linha de luz lê uma letra de cada palavra que atravessa. Siga as setas. Deslize para cima ou para baixo, ou arraste para o lado para trocar palavras. Encaixe os ecos claros nas letras de baixo. Eles continuam mudando. O traço marca a letra que precisa mudar e a seta mostra a palavra desejada.',
    ),
    echoKeys: l(
      'Tap an echo to turn it. With a keyboard, use Tab to choose a word and the arrows to move it. For echoes, press ↓ to place vertically, → to place across or ↑ to lift. H gives a hint. Z undoes a move.',
      'Toque no eco para girar. No teclado, use Tab para escolher e as setas para mover. Nos ecos, ↓ encaixa na vertical, → na horizontal e ↑ retira. H dá uma dica e Z desfaz.',
    ),
    ready: l('Fit the echoes into the matching outlines.', 'Encaixe os ecos nos contornos correspondentes.'),
    readyOne: l('Drag your echo to the outline.', 'Arraste o eco até o contorno.'),
    exchangeEcho: l('Try trading the two echoes below.', 'Tente trocar os dois ecos de baixo.'),
    slide: (w: string, up: boolean) =>
      l('Slide ' + w + (up ? ' up.' : ' down.'), 'Deslize ' + w + (up ? ' para cima.' : ' para baixo.')),
    dock: (w: string, v: boolean) =>
      l('Place ' + w + (v ? ' down.' : ' across.'), 'Encaixe ' + w + (v ? ' na vertical.' : ' na horizontal.')),
    adjust: (a: string, b: string) =>
      l(
        'Change ' + a + ' to ' + b + ' using the words above.',
        'Use as palavras de cima para mudar ' + a + ' para ' + b + '.',
      ),
    six: l('Six Words', 'Seis palavras'),
    scenes: [
      l(
        'Drag words to match letters. Tap a word to turn it.',
        'Arraste as palavras e cruze letras iguais. Toque para girar.',
      ),
      l('Same six words. Which three go together?', 'As mesmas seis palavras. Quais três ficam juntas?'),
      l(
        'One gap left. Drag one word onto another to swap them.',
        'Só falta uma. Arraste uma palavra sobre outra para trocá-las.',
      ),
    ],
    light: l('Borrowed Light', 'Luz emprestada'),
    trade: (a: string, b: string) => l('Swap ' + a + ' and ' + b + '.', 'Troque ' + a + ' e ' + b + ' de lugar.'),
    setAside: (word: string) => l('Set ' + word + ' aside for a moment.', 'Separe ' + word + ' por enquanto.'),
    symbolIntro: l('Drag the circled symbol onto its match.', 'Arraste o símbolo circulado até o símbolo igual.'),
    symbols: l('Use symbols', 'Usar símbolos'),
    letters: l('Use letters', 'Usar letras'),
    lightHelp: l(
      'Drag a word by any letter. Tap to turn it. Cross matching letters. Every circled letter needs a crossing.',
      'Arraste a palavra por qualquer letra. Toque para girar. Cruze letras iguais. Toda letra circulada precisa de um cruzamento.',
    ),
    lightKeys: l(
      'To swap words of the same length, drag one onto the other or press S on each.',
      'Para trocar duas palavras do mesmo tamanho, arraste uma sobre a outra ou aperte S em cada uma.',
    ),
    lessons: [
      l('Drag the circled T in WENT onto the T in TOWN.', 'Arraste o O de NOVE até o O de FALTOU.'),
      l('Same length, different crossings. Tap to turn.', 'Mesmo tamanho, cruzamentos diferentes. Toque para girar.'),
      l('Cross both circled letters.', 'Cruze as duas letras circuladas.'),
      l('Both outlines share the same words.', 'Os dois contornos dividem as mesmas palavras.'),
      l('One circled letter belongs on each side.', 'Há uma letra circulada de cada lado.'),
      l('The word you need may be on the other side.', 'A palavra que falta pode estar do outro lado.'),
      l('Make a crossing on every star. Join all the pieces.', 'Cruze as peças em cada estrela. Ligue todas as peças.'),
      l(
        'Light every star in one connected shape. Many shapes work.',
        'Acenda todas as estrelas numa só figura. Há várias soluções.',
      ),
    ],
    empty: l('Each circled letter needs a crossing.', 'Cada letra circulada precisa de um cruzamento.'),
    shift: l(
      'A circled letter still needs a crossing. Try swapping words.',
      'Falta cruzar uma letra circulada. Tente trocar duas palavras.',
    ),
    preview: l('Try the outlined move.', 'Experimente a jogada indicada.'),
    remaining: (n: number) =>
      n === 0
        ? l('Now connect all the pieces.', 'Agora ligue todas as peças.')
        : n === 1
          ? l('One star left.', 'Falta uma estrela.')
          : l(n + ' stars left.', 'Faltam ' + n + ' estrelas.'),
    skies: l('Your constellations', 'Suas constelações'),
    another: l('Another shape', 'Outra forma'),
    sky: l('Constellation', 'Constelação'),
    menu: l('Storybook', 'Livro'),
    classic: l('Original story', 'História original'),
    next: l('Next', 'Avançar'),
    again: l('Replay', 'Jogar de novo'),
    end: l('Read the story', 'Ler a história'),
    hint: l('Hint', 'Dica'),
    place: l('Place', 'Colocar'),
    undo: l('Undo', 'Desfazer'),
    reset: l('Reset', 'Recomeçar'),
    swap: l('Other memory', 'Outra lembrança'),
    alternate: (a: string, b: string) =>
      l('Swap ' + a + ' and ' + b + ' to change the memory.', 'Troque ' + a + ' e ' + b + ' para mudar a lembrança.'),
    general: l(
      'Drag words into the outline. Tap to turn. Match crossing letters.',
      'Arraste as palavras até o contorno. Toque para girar. Cruze letras iguais.',
    ),
    note: (rule: Rule, pair?: string[]) =>
      rule === 'crossing' && pair
        ? l(
            'Drag ' + pair[0] + ' or ' + pair[1] + '. They move together.',
            'Arraste ' + pair[0] + ' ou ' + pair[1] + '. As duas se movem juntas.',
          )
        : notes[rule][Number(pt)],
    sound: l('Turn on sound', 'Ativar som'),
    mute: l('Mute sound', 'Silenciar'),
    bible: l('In the Beginning', 'No princípio'),
    brothers: l('Two Shores', 'Duas margens'),
    done: l('Solved', 'Resolvido'),
    how: l('How to play', 'Como jogar'),
    help: l(
      'Move words by any letter. Tap a word to turn it, or drag it near a space to let it turn into place. Drag two words of equal length onto one another to exchange them. Only the anchor stays fixed.',
      'Arraste por qualquer letra. Toque para girar ou aproxime a palavra do contorno para encaixar. Arraste uma palavra sobre outra do mesmo tamanho para trocá-las. Só a âncora fica fixa.',
    ),
    keys: l(
      'Use Tab to choose a word, arrows to move and Enter to turn. H previews a move and Z undoes it.',
      'Use Tab para escolher, as setas para mover e Enter para girar. H mostra uma jogada e Z desfaz.',
    ),
    chapter: l('Page', 'Página'),
    theme: l('Theme', 'Tema'),
    prism: l('Prism', 'Prisma'),
    ink: l('Ink', 'Tinta'),
    coast: l('Coast', 'Litoral'),
    hills: l('Hills', 'Serra'),
    motion: l('Motion', 'Movimento'),
    off: l('Off', 'Não'),
    on: l('On', 'Sim'),
    readAll: l('Your letters', 'Suas cartas'),
    go: l('Continue', 'Continuar'),
    turn: l('Tap a piece to turn it.', 'Toque em uma peça para girar.'),
  }
}
