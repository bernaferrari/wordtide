import { reflections } from './reflections.ts'
import type { Chapter, Page } from './catalog.ts'
import verses from './scripture.json' with { type: 'json' }

// Local quotations from the Christian Standard Bible and Nova Almeida
// Atualizada (2017). See the copyright notice in copyright.ts and README.
const names = {
  GEN: ['Genesis', 'Gênesis'],
  EXO: ['Exodus', 'Êxodo'],
  PSA: ['Psalm', 'Salmos'],
  MAR: ['Mark', 'Marcos'],
  LUK: ['Luke', 'Lucas'],
}
type Reference = keyof typeof verses
// Each range selects a contiguous phrase from the bundled verse. Omitting it
// reveals the entire verse. Both views always use the same source text.
type Selection = [title: string, pieces: string, start?: number, end?: number]
type Scene = [reference: Reference, english: Selection, portuguese: Selection]

export function bibleChapters(pt: boolean, title: string): Chapter[] {
  const lang = pt ? 1 : 0
  return journey.map(({ titles, art, subject, scenes }, chapter) => ({
    title: titles?.[lang] ?? title,
    art: art ?? (pt ? 4 : 2),
    subject,
    pages: scenes.map(([ref, en, br], index): Page => {
      const [code, number] = ref.split(' ')
      const passage = names[code as keyof typeof names][lang] + ' ' + number
      const [heading, pieces, start, end] = pt ? br : en
      const verse = verses[ref][lang]
      return [heading, verse.slice(start, end), pieces, passage, verse, reflections[chapter][index][lang]]
    }),
  }))
}

const journey: { titles?: [string, string]; art?: number; subject: Chapter['subject']; scenes: Scene[] }[] = [
  {
    subject: 'dawn',
    scenes: [
      ['GEN 1:2', ['Over the Deep', 'SPIRIT OVER WATERS', 93], ['Sobre as águas', 'DEUS SOBRE ÁGUAS', 70]],
      ['GEN 1:3', ['A Voice', 'LET THERE LIGHT', 16, 34], ['Uma voz', 'DEUS DISSE LUZ', 0, 29]],
      ['GEN 1:8', ['Between', 'GOD SKY DAY'], ['Entre as águas', 'HOUVE TARDE MANHÃ']],
      [
        'GEN 1:12',
        ['First Green', 'SEED KINDS TREES FRUIT', 31, 99],
        ['Primeiro verde', 'TERRA RELVA ERVAS SEMENTE', 0, 97],
      ],
      ['GEN 1:16', ['Timekeepers', 'THE TWO GREAT LIGHTS', 0, 29], ['O tempo', 'DEUS DOIS GRANDES LUZEIROS', 0, 33]],
      ['GEN 1:21', ['Alive', 'ALSO WINGED ITS KIND', 127, 187], ['Asas', 'TODAS AVES SEGUNDO SUAS', 136, 178]],
      ['GEN 1:27', ['In His Image', 'GOD MAN OWN IMAGE', 0, 35], ['À sua imagem', 'ASSIM DEUS CRIOU SER', 0, 42]],
      ['GEN 2:3', ['Holy Rest', 'GOD BLESSED DAY AND DECLARED', 0, 48], ['Descanso', 'TODA OBRA COMO TINHA FEITO']],
    ],
  },
  {
    subject: 'ark',
    titles: ['The Olive Leaf', 'A folha de oliveira'],
    art: 0,
    scenes: [
      ['GEN 7:12', ['Forty Nights', 'RAIN FELL EARTH', 4], ['Quarenta noites', 'CHUVA TERRA SOBRE']],
      ['GEN 8:1', ['Remembered', 'WIND OVER EARTH WATER', 102], ['Lembrança', 'VENTO SOBRE TERRA ÁGUAS', 123]],
      ['GEN 8:6', ['A Window', 'FORTY DAYS NOAH'], ['Uma janela', 'ABRIU TINHA FEITO']],
      ['GEN 8:7', ['Back and Forth', 'RAVEN WATER DRIED'], ['Ida e volta', 'CORVO TENDO SAÍDO']],
      ['GEN 8:9', ['No Place', 'DOVE FOUND PLACE FOOT', 0, 49], ['Sem pouso', 'POMBA NÃO LUGAR PÉS', 0, 84]],
      [
        'GEN 8:11',
        ['At Dusk', 'WHEN DOVE THERE OLIVE', 0, 81],
        ['Ao entardecer', 'TARDE BICO FOLHA NOVA VOLTOU', 0, 71],
      ],
      ['GEN 8:12', ['Seven Days', 'SENT OUT DOVE', 40], ['Sete dias', 'DIAS NOVO POMBA']],
      ['GEN 9:13', ['The Promise', 'HAVE PLACED CLOUDS SIGN'], ['A aliança', 'POREI ARCO SERÁ SINAL']],
    ],
  },
  {
    subject: 'crossing',
    titles: ['Through the Sea', 'Pelo mar'],
    art: 1,
    scenes: [
      ['EXO 14:10', ['Behind Them', 'WERE LORD HELP', 96], ['Atrás deles', 'ATRÁS DELES MUITO MEDO', 69, 126]],
      ['EXO 14:14', ['Stand Still', 'LORD WILL FIGHT QUIET', 0, 51], ['Fiquem calmos', 'SENHOR LUTARÁ VOCÊS FIQUEM']],
      ['EXO 14:15', ['Forward', 'LORD SAID MOSES BREAK'], ['Em frente', 'SENHOR VOCÊ ESTÁ ISRAEL']],
      ['EXO 14:19', ['The Cloud', 'CLOUD FROM FRONT STOOD', 99], ['A nuvem', 'TAMBÉM NUVEM DIANTE ATRÁS', 97]],
      ['EXO 14:20', ['Night Watch', 'CLOUD GROUP CAME NEAR', 51], ['Vigília', 'NUVEM MAS NOITE POVO', 59, 142]],
      [
        'EXO 14:21',
        ['East Wind', 'LORD SEA EAST ALL WIND', 48, 116],
        ['Vento leste', 'FORTE VENTO LESTE TODA NOITE', 53, 106],
      ],
      [
        'EXO 14:22',
        ['Between Walls', 'WATERS WALL RIGHT LEFT', 55],
        ['Entre muros', 'ÁGUAS DELES DIREITA ESQUERDA', 55],
      ],
      ['EXO 15:20', ['The Dance', 'WOMEN CAME OUT WITH', 79], ['A dança', 'TODAS SAÍRAM ATRÁS DANÇAS', 54]],
    ],
  },
  {
    subject: 'shepherd',
    titles: ['Psalm 23', 'Salmo 23'],
    art: 2,
    scenes: [
      ['PSA 23:1', ['My Shepherd', 'THE LORD WHAT NEED'], ['Meu pastor', 'SENHOR PASTOR NADA FALTARÁ']],
      ['PSA 23:2', ['Green Pastures', 'LETS DOWN GREEN PASTURES', 0, 37], ['Verde', 'ELE FAZ REPOUSAR PASTOS', 0, 42]],
      ['PSA 23:2', ['Quiet Water', 'LEADS ME BESIDE QUIET WATERS', 39], ['Águas calmas', 'LEVA PARA DAS ÁGUAS', 43]],
      ['PSA 23:3', ['The Path', 'LIFE LEADS ALONG NAME SAKE'], ['O caminho', 'GUIA VEREDAS JUSTIÇA AMOR NOME', 21]],
      ['PSA 23:4', ['The Valley', 'EVEN WHEN VALLEY DANGER', 0, 80], ['O vale', 'ANDE PELO VALE MORTE', 0, 94]],
      ['PSA 23:4', ['Beside Me', 'ROD AND STAFF COMFORT', 82], ['Ao meu lado', 'COMIGO BORDÃO CAJADO CONSOLAM', 79]],
      ['PSA 23:5', ['At the Table', 'TABLE HEAD OIL CUP THE PREPARE'], ['À mesa', 'MESA MEUS CABEÇA ÓLEO CÁLICE']],
      ['PSA 23:6', ['Home', 'LOVE DAYS LIFE LIVE HOUSE LORD'], ['Em casa', 'DIAS VIDA CASA TODO PARA MINHA']],
    ],
  },
  {
    subject: 'storm',
    titles: ['A Great Calm', 'A calmaria'],
    art: 3,
    scenes: [
      [
        'MAR 4:35',
        ['Evening', 'CROSS OVER OTHER SIDE SEA', 51, 97],
        ['Anoitecer', 'VAMOS PASSAR PARA OUTRA MARGEM', 59],
      ],
      ['MAR 4:36', ['The Crossing', 'CROWD TOOK SINCE BOAT', 0, 67], ['Travessia', 'ELES ASSIM COMO BARCO', 0, 68]],
      [
        'MAR 4:36',
        ['In Company', 'OTHER BOATS WERE WITH HIM', 68],
        ['Companhia', 'ASSIM ESTAVA BARCO OUTROS BARCOS', 31],
      ],
      ['MAR 4:37', ['The Squall', 'GREAT AROSE WAVES WERE OVER'], ['Vendaval', 'ONDAS ORA GRANDE VENTO BARCO', 0, 84]],
      [
        'MAR 4:38',
        ['The Cushion', 'IN STERN SLEEPING ON CUSHION', 0, 45],
        ['Na popa', 'JESUS ESTAVA POPA DORMINDO SOBRE', 0, 53],
      ],
      ['MAR 4:38', ['Awake', 'WOKE AND CARE GOING DIE', 46], ['O grito', 'MESTRE SENHOR NÃO IMPORTA QUE', 98]],
      ['MAR 4:39', ['A Great Calm', 'SAID STILL THERE GREAT CALM'], ['A calmaria', 'FIQUE VENTO TUDO FICOU CALMO', 57]],
      [
        'MAR 4:41',
        ['Who Is This?', 'WHO EVEN WIND SEA OBEY', 48, 101],
        ['Quem é este?', 'QUEM ESTE ATÉ VENTO MAR', 60],
      ],
    ],
  },
  {
    subject: 'emmaus',
    titles: ['The Emmaus Road', 'Rumo a Emaús'],
    art: 5,
    scenes: [
      ['LUK 24:1', ['At First Light', 'FIRST WEEK VERY EARLY CAME'], ['De madrugada', 'MAS DIA SEMANA TÚMULO HAVIAM']],
      ['LUK 24:2', ['The Stone', 'THEY ROLLED STONE AWAY'], ['A pedra', 'PEDRA REMOVIDA DO TÚMULO']],
      [
        'LUK 24:5',
        ['A Question', 'DEAD LIVING AMONG YOU ARE', 59, 109],
        ['Uma pergunta', 'VIVE MORTOS ENTRE VOCÊS ESTÃO', 78],
      ],
      ['LUK 24:6', ['Risen', 'HERE HAS RISEN HOW WHEN'], ['Ressuscitou', 'ESTÁ AQUI FALOU VOCÊS AINDA']],
      ['LUK 24:15', ['On the Road', 'WHILE WERE CAME NEAR BEGAN'], ['Na estrada', 'ENQUANTO JESUS SE IA COM']],
      ['LUK 24:29', ['Stay', 'THEY URGED NOW DAY OVER WENT'], ['Fica conosco', 'MAS FIQUE PORQUE TARDE DIA ENTROU']],
      [
        'LUK 24:30',
        ['Breaking Bread', 'WAS TABLE WITH THAT TOOK BREAD BROKE GAVE'],
        ['O pão', 'QUE QUANDO MESA ELE PEGOU DEPOIS DEU ELES'],
      ],
      [
        'LUK 24:31',
        ['Open Eyes', 'EYES WERE THEY HIM THEN BUT SIGHT'],
        ['Olhos abertos', 'ENTÃO OLHOS ABRIRAM ELES JESUS MAS ELE DA'],
      ],
    ],
  },
]
