import { riddles } from './riddles.ts'

type Clue = { en: string; pt: string; test: (order: number[]) => boolean }
type OrderPuzzle = { cards: number[]; clues: Clue[]; answer: number[] }

// Keep the words on the stamps and in the clues identical in both languages.
const en = (id: number) => riddles[id][1]
const pt = (id: number) => riddles[id][3]

function before(a: number, b: number): Clue {
  return {
    en: `${en(a)} comes before ${en(b)}.`,
    pt: `${pt(a)} vem antes de ${pt(b)}.`,
    test: order => order.indexOf(a) < order.indexOf(b),
  }
}

function justBefore(a: number, b: number): Clue {
  return {
    en: `${en(a)} comes right before ${en(b)}.`,
    pt: `${pt(a)} vem logo antes de ${pt(b)}.`,
    test: order => order.indexOf(a) + 1 === order.indexOf(b),
  }
}

function gap(a: number, b: number, count: 1 | 2): Clue {
  const stamps = count === 1 ? 'One stamp' : 'Two stamps'
  const selos = count === 1 ? 'um selo' : 'dois selos'
  return {
    en: `${stamps} between ${en(a)} and ${en(b)}.`,
    pt: `Há ${selos} entre ${pt(a)} e ${pt(b)}.`,
    test: order => Math.abs(order.indexOf(a) - order.indexOf(b)) === count + 1,
  }
}

function beside(a: number, b: number): Clue {
  return {
    en: `${en(a)} is next to ${en(b)}.`,
    pt: `${pt(a)} fica ao lado de ${pt(b)}.`,
    test: order => Math.abs(order.indexOf(a) - order.indexOf(b)) === 1,
  }
}

function apart(a: number, b: number): Clue {
  return {
    en: `${en(a)} is not next to ${en(b)}.`,
    pt: `${pt(a)} não fica ao lado de ${pt(b)}.`,
    test: order => Math.abs(order.indexOf(a) - order.indexOf(b)) > 1,
  }
}

export const orders: OrderPuzzle[] = [
  {
    cards: [1, 4, 8, 0],
    clues: [justBefore(8, 1), before(0, 4), before(1, 0)],
    answer: [8, 1, 0, 4],
  },
  {
    cards: [12, 19, 13, 14],
    clues: [before(14, 12), gap(19, 13, 1), before(12, 19)],
    answer: [14, 13, 12, 19],
  },
  {
    cards: [23, 24, 28, 20, 21],
    clues: [justBefore(23, 28), before(20, 24), gap(21, 24, 1), before(20, 23)],
    answer: [21, 20, 24, 23, 28],
  },
  {
    cards: [36, 35, 32, 30, 39],
    clues: [beside(32, 35), before(39, 36), beside(32, 30), gap(36, 35, 1)],
    answer: [30, 32, 35, 39, 36],
  },
  {
    cards: [48, 44, 41, 49, 40, 42],
    clues: [apart(49, 40), beside(41, 48), gap(40, 44, 1), before(42, 41), beside(44, 48)],
    answer: [40, 42, 44, 48, 41, 49],
  },
  {
    cards: [58, 55, 59, 52, 51, 50],
    clues: [gap(55, 51, 2), before(52, 59), apart(58, 50), beside(51, 50), before(50, 52), gap(51, 58, 1)],
    answer: [50, 51, 52, 58, 55, 59],
  },
]
