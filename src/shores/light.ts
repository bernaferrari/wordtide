import { layout } from '../game/layout.ts'
import { analyze } from '../game/rules.ts'
import type { Level } from '../game/types.ts'
import type { Page, Story } from './stories.ts'

// Lowercase marks a required crossing. The letter stays visible throughout play.
function page(
  title: string,
  line: string,
  pieces: string,
  solution: string,
  start: string,
  fixed?: number,
  stars = false,
): Page {
  const tokens = pieces.normalize('NFC').split(' ')
  const words = tokens.map(word => word.toUpperCase())
  const rings = tokens.flatMap((word, index) =>
    [...word].flatMap((letter, at) => (letter !== words[index][at] ? [{ index, at }] : [])),
  )
  const level: Level = {
    title,
    line,
    words,
    rings,
    ...layout(start, solution, fixed),
  }
  if (stars) level.stars = analyze(level, level.solution).crossings
  return { title, line, pieces: words.join(' '), layout: level }
}

export const light: Story = {
  id: 'light',
  language: 'en',
  title: 'Borrowed Light',
  pages: [
    page(
      'Nine O’Clock',
      'At nine the whole town went dark. In the kitchen, my brother laughed.',
      'TOWN WENt NINE',
      'C5H C2V F5V',
      'C5H A3V I4V',
      0,
    ),
    page(
      'The Signal',
      'Two taps on the wall. A pause. Then two taps back. I still knew the code.',
      'TAPS WALL PAUSE THEN',
      'E2V C4V B5H E2H',
      'A1H I3V C9H A6V',
    ),
    page(
      'Shadow Play',
      'His hands made a wolf on the wall. My duck scared it away.',
      'WOlF SCaRED WALL DUCK',
      'B6H B4H D3V G4V',
      'D9H B1H I3V A5V',
    ),
    page(
      'The Shed',
      'In the shed we found two old lanterns. We took one each.',
      'SHED TOOK EACH OLD TWO ONE',
      'C2V A4V H5V A5H F3V F5H',
      'D1H C9H C7H I2V A1V I7V',
    ),
    page(
      'Across the Water',
      'I lit mine on the hill. He waved his from a boat down below.',
      'MINE hILL DoWN BOAT HIS LIT',
      'A6H G4V C3V B4H G4H G6H',
      'C1H D9H A1V F3H A8H I7V',
    ),
    page(
      'One by One',
      'A lamp came on next door. Then one more. Then the whole hill.',
      'LAmP CAME NEXT DOOR THEN MORE HILL',
      'A4V H2V I5V C3V F5H A6H G5V',
      'C1H C9H D3H H6V B2V C7H I1V',
    ),
    page(
      'The Great Pear',
      'He drew a bear in the sky. I joined the same dots and got a pear.',
      'BEAR PEAR DREW DOTS',
      'B4H C3V E3V E3H',
      'B4H I4V A5V C1H',
      0,
      true,
    ),
    page(
      'Afterglow',
      'The lights came back on. We looked at each other and turned them off.',
      'CAME BACK EACH THEM OTHER',
      'B7H E3H F2V E5V D5H',
      'I6V B1H G6V A9H A2V',
      undefined,
      true,
    ),
  ],
}

export const luz: Story = {
  id: 'light',
  language: 'pt-BR',
  title: 'Luz emprestada',
  pages: [
    page(
      'Nove horas',
      'Às nove, faltou luz na cidade inteira. Na cozinha, meu irmão riu.',
      'NoVE FALTOU LUZ',
      'F3V B4H D4V',
      'I3V B4H A5V',
      1,
    ),
    page(
      'O sinal',
      'Bati duas vezes na parede do quarto dele. Ele respondeu com mais duas. Eu ainda sabia o código.',
      'BATI DUAS DELE MAIS',
      'D3H B5H B5V E2V',
      'C9H F1H A1V H6V',
    ),
    page(
      'Sombras',
      'A mão dele virou um lobo na parede. O meu pato espantou o lobo.',
      'LoBO PATO mÃO DELE MEU',
      'B7H C4V E5V F2V E5H',
      'C9H B1H A4V I3V G8H',
    ),
    page(
      'O galpão',
      'Na caixa velha havia duas velas. Cada um ficou com uma.',
      'DUAS CADA VELAS VELHA UMA COM',
      'D2V G4V A4H A4V I3V G4H',
      'B7H I6V C9H E1H A1H E3H',
    ),
    page(
      'Do outro lado',
      'A minha vela ficou no alto do morro. A dele, do outro lado, perto do mar. Meu irmão acenou.',
      'mEU aLTO DELE MAR LADO PERTO',
      'A5H F6H B2V A5V F5V H3V',
      'G9H B9H D3H I1V B7H C1H',
    ),
    page(
      'Uma por uma',
      'Uma luz na casa ao lado. Logo outra. Mais uma. A rua toda.',
      'CaSA LOGO OUTRA RUA TODA LUZ MAIS',
      'A7H G3V B3V D5V F6H G3H I5V',
      'D9H A1V C1H E3V E7H A8H C3V',
    ),
    page(
      'A grande pera',
      'Ele desenhou um urso no céu. Fui unir os mesmos pontos e saiu uma pera.',
      'URSO PERA PONTOS UNIR',
      'C2V B5V B5H C2H',
      'C2V H1V C9H A1V',
      0,
      true,
    ),
    page(
      'Depois da luz',
      'A luz voltou. Um olhou para o outro. Apagamos tudo mais uma vez.',
      'LUZ VOLTOU OLHOU OUTRO VEZ',
      'C3H B5H C2V F5V E1V',
      'G1V I2V A3V A9H A1H',
      undefined,
      true,
    ),
  ],
}
