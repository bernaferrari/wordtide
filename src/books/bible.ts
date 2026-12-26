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
type Scene = [reference: Reference, english: Page, portuguese: Page]

function page(pt: boolean, ref: Reference, [title, line, pieces]: Page): Page {
  const [code, number] = ref.split(' ')
  const lang = pt ? 1 : 0
  const passage = names[code as keyof typeof names][lang] + ' ' + number
  return [title, line, pieces, passage, verses[ref][lang]]
}

const opening: Reference[] = [
  'GEN 1:2',
  'GEN 1:3',
  'GEN 1:8',
  'GEN 1:12',
  'GEN 1:16',
  'GEN 1:21',
  'GEN 1:27',
  'GEN 2:3',
]
export function bibleChapters(pt: boolean, title: string, pages: Page[]): Chapter[] {
  const creation: Chapter = {
    title,
    art: pt ? 4 : 2,
    subject: 'dawn',
    pages: pages.map((p, i) => page(pt, opening[i], p)),
  }
  return [
    creation,
    ...journey.map(({ titles, art, subject, scenes }) => ({
      title: titles[pt ? 1 : 0],
      art,
      subject,
      pages: scenes.map(([ref, en, br]) => page(pt, ref, pt ? br : en)),
    })),
  ]
}

const journey: { titles: [string, string]; art: number; subject: Chapter['subject']; scenes: Scene[] }[] = [
  {
    titles: ['The Olive Leaf', 'A folha de oliveira'],
    art: 0,
    subject: 'ark',
    scenes: [
      [
        'GEN 7:12',
        ['Forty Nights', 'the rain fell on the earth forty days and forty nights.', 'RAIN FELL EARTH'],
        ['Quarenta noites', 'e caiu chuva sobre a terra durante quarenta dias e quarenta noites.', 'SOBRE TERRA DIAS'],
      ],
      [
        'GEN 8:1',
        ['Remembered', 'God remembered Noah. A wind passed over the water.', 'NOAH WIND OVER WATER'],
        ['Lembrança', 'Deus se lembrou de Noé. Um vento soprou sobre a terra.', 'DEUS VENTO SOBRE TERRA'],
      ],
      [
        'GEN 8:6',
        ['A Window', 'After forty days, Noah opened a window in the ark.', 'FORTY DAYS NOAH'],
        ['Uma janela', 'Noé abriu na arca a janela que ele mesmo fez.', 'NOÉ MESMO FEZ'],
      ],
      [
        'GEN 8:7',
        ['Back and Forth', 'Noah sent out a raven. It flew back and forth over the water.', 'RAVEN FLEW FORTH WATER'],
        ['Ida e volta', 'Um corvo voava de um lado para o outro até secar a terra.', 'CORVO VOAVA OUTRO'],
      ],
      [
        'GEN 8:9',
        ['No Place', 'The dove found no place to rest her foot.', 'DOVE FOUND PLACE FOOT'],
        ['Sem pouso', 'A pomba não achou onde pousar o pé. Noé a tomou na mão.', 'POMBA NÃO ACHOU NOÉ'],
      ],
      [
        'GEN 8:11',
        ['At Dusk', 'At dusk she came back. A fresh olive leaf was in her beak.', 'DUSK CAME FRESH OLIVE'],
        [
          'Ao entardecer',
          'Ao cair da tarde, a pomba voltou com uma folha de oliveira no bico.',
          'CAIR TARDE POMBA BICO',
        ],
      ],
      [
        'GEN 8:12',
        ['Seven Days', 'Seven more days. This time the dove did not come back.', 'MORE TIME DOVE'],
        [
          'Sete dias',
          'Esperou mais sete dias e de novo soltou a pomba; ela, porém, já não voltou mais para ele.',
          'DIAS NOVO POMBA',
        ],
      ],
      [
        'GEN 9:13',
        [
          'The Promise',
          'I have placed my bow in the clouds, and it will be a sign of the covenant between me and the earth.',
          'HAVE PLACED CLOUDS SIGN',
        ],
        [
          'A aliança',
          'porei o meu arco nas nuvens e ele será por sinal da aliança entre mim e a terra.',
          'POREI ARCO SERÁ SINAL',
        ],
      ],
    ],
  },
  {
    titles: ['Through the Sea', 'Pelo mar'],
    art: 1,
    subject: 'crossing',
    scenes: [
      [
        'EXO 14:10',
        ['Behind Them', 'Israel looked back. Pharaoh was close. They cried out to the LORD.', 'BACK CRIED LORD'],
        [
          'Atrás deles',
          'Olharam para trás. Com medo do faraó, os filhos de Israel clamaram ao Senhor.',
          'TRÁS MEDO ISRAEL',
        ],
      ],
      [
        'EXO 14:14',
        ['Stand Still', 'The LORD will fight for you, and you must be quiet.', 'LORD WILL FIGHT QUIET'],
        ['Fiquem calmos', 'O SENHOR lutará por vocês; fiquem calmos.', 'SENHOR LUTARÁ VOCÊS FIQUEM'],
      ],
      [
        'EXO 14:15',
        ['Forward', 'God told Moses to send the people forward.', 'GOD TOLD MOSES SEND'],
        ['Em frente', 'Deus mandou Moisés dizer ao povo de Israel que seguisse em frente.', 'DEUS MANDOU POVO ISRAEL'],
      ],
      [
        'EXO 14:19',
        ['The Cloud', 'The cloud moved from the front of the camp to stand behind them.', 'MOVED FROM FRONT STAND'],
        [
          'A nuvem',
          'A nuvem que guiava o povo mudou de lado e parou atrás do acampamento.',
          'NUVEM GUIAVA MUDOU PAROU',
        ],
      ],
      [
        'EXO 14:20',
        [
          'Night Watch',
          'There was cloud and darkness, it lit up the night, and neither group came near the other all night long.',
          'CLOUD GROUP CAME NEAR',
        ],
        [
          'Vigília',
          'A nuvem trouxe trevas aos egípcios, mas deu luz a Israel durante a noite.',
          'NUVEM TREVAS ISRAEL NOITE',
        ],
      ],
      [
        'EXO 14:21',
        ['East Wind', 'Moses held out his hand. A strong east wind blew all night.', 'MOSES HELD HAND NIGHT'],
        [
          'Vento leste',
          'Moisés estendeu a mão. A noite toda, um forte vento do leste abriu o mar.',
          'MÃO NOITE FORTE MAR',
        ],
      ],
      [
        'EXO 14:22',
        ['Between Walls', 'A wall of water on each side. Dry ground under their feet.', 'WATER EACH UNDER THEIR'],
        ['Entre muros', 'Um muro de água de cada lado. Sob os pés, terra seca.', 'ÁGUA CADA TERRA SECA'],
      ],
      [
        'EXO 15:20',
        [
          'The Dance',
          'Miriam took a tambourine in her hand. The women followed her in dance.',
          'TOOK HAND WOMEN DANCE',
        ],
        ['A dança', 'Miriã pegou o tamborim e saiu à frente das mulheres que dançavam.', 'MIRIÃ PEGOU FRENTE QUE'],
      ],
    ],
  },
  {
    titles: ['Psalm 23', 'Salmo 23'],
    art: 2,
    subject: 'shepherd',
    scenes: [
      [
        'PSA 23:1',
        ['My Shepherd', 'The LORD is my shepherd; I have what I need.', 'THE LORD WHAT NEED'],
        ['Meu pastor', 'O SENHOR é o meu pastor; nada me faltará.', 'SENHOR PASTOR NADA FALTARÁ'],
      ],
      [
        'PSA 23:2',
        ['Green Pastures', 'In green fields he makes a place for me to lie down and rest.', 'GREEN MAKES PLACE LIE'],
        ['Verde', 'Ele me faz repousar em pastos verdejantes.', 'ELE FAZ REPOUSAR PASTOS'],
      ],
      [
        'PSA 23:2',
        ['Quiet Water', 'he leads me beside quiet waters.', 'LEADS BESIDE QUIET WATERS'],
        ['Águas calmas', 'Ele me guia até a beira de um rio de águas calmas.', 'ATÉ BEIRA RIO ÁGUAS'],
      ],
      [
        'PSA 23:3',
        ['The Path', 'He restores my soul and guides my steps along the right path.', 'SOUL STEPS ALONG RIGHT PATH'],
        ['O caminho', 'Guia-me pelas veredas da justiça por amor do seu nome.', 'GUIA VEREDAS JUSTIÇA AMOR NOME'],
      ],
      [
        'PSA 23:4',
        [
          'The Valley',
          'Even in the valley of the shadow of death, I fear no evil. You are with me.',
          'EVEN FEAR EVIL ARE',
        ],
        ['O vale', 'Ando pelo vale da sombra da morte. Não temo o mal, pois tu estás comigo.', 'ANDO TEMO POIS COMIGO'],
      ],
      [
        'PSA 23:4',
        ['Beside Me', 'Your rod and your staff bring me comfort as I walk.', 'ROD STAFF BRING COMFORT'],
        ['Ao meu lado', 'Teu bordão e teu cajado me dão consolo no vale.', 'BORDÃO CAJADO DÃO VALE'],
      ],
      [
        'PSA 23:5',
        [
          'At the Table',
          'You prepare a table before me in the presence of my enemies; you anoint my head with oil; my cup overflows.',
          'PREPARE ENEMIES HEAD OIL CUP',
        ],
        [
          'À mesa',
          'Tu pões a mesa diante de mim. Óleo na cabeça. Meu cálice transborda.',
          'PÕES MESA DIANTE ÓLEO CABEÇA',
        ],
      ],
      [
        'PSA 23:6',
        [
          'Home',
          'Your love and goodness follow me all the days of my life. I will live in the house of the LORD.',
          'LOVE DAYS LIFE LIVE HOUSE LORD',
        ],
        [
          'Em casa',
          'O bem e o amor me seguem toda a vida. Vou morar na casa do Senhor para sempre.',
          'BEM AMOR TODA VIDA MORAR CASA',
        ],
      ],
    ],
  },
  {
    titles: ['A Great Calm', 'A calmaria'],
    art: 3,
    subject: 'storm',
    scenes: [
      [
        'MAR 4:35',
        ['Evening', 'At dusk Jesus said to them, “Let’s go over to the other side.”', 'JESUS SAID THEM OVER SIDE'],
        ['Anoitecer', 'Vamos passar para a outra margem.', 'VAMOS PASSAR PARA OUTRA MARGEM'],
      ],
      [
        'MAR 4:36',
        ['The Crossing', 'They left the crowd and took Jesus with them in the boat.', 'LEFT TOOK WITH BOAT'],
        ['Travessia', 'Levaram Jesus consigo no barco em que ele estava.', 'LEVARAM CONSIGO ESTAVA BARCO'],
      ],
      [
        'MAR 4:36',
        ['In Company', 'And other boats were with him.', 'OTHER BOATS WERE WITH HIM'],
        ['Companhia', 'Outros barcos pequenos iam com eles pelo mesmo mar.', 'OUTROS BARCOS IAM MESMO MAR'],
      ],
      [
        'MAR 4:37',
        ['The Squall', 'A storm broke over the lake. Waves beat against the boat.', 'STORM BROKE OVER BEAT BOAT'],
        [
          'Vendaval',
          'O vento ficou forte. As ondas batiam no barco, que já se enchia de água.',
          'VENTO FICOU FORTE BATIAM BARCO',
        ],
      ],
      [
        'MAR 4:38',
        [
          'The Cushion',
          'In the stern, his head on a cushion, Jesus slept through the storm.',
          'STERN HEAD JESUS SLEPT STORM',
        ],
        [
          'Na popa',
          'Na popa do barco, com a cabeça sobre um travesseiro, Jesus dormia.',
          'BARCO CABEÇA SOBRE JESUS DORMIA',
        ],
      ],
      [
        'MAR 4:38',
        [
          'Awake',
          'So they woke him up and said to him, “Teacher! Don’t you care that we’re going to die?”',
          'WOKE AND CARE GOING DIE',
        ],
        ['O grito', 'Mestre, o senhor não se importa que pereçamos?', 'MESTRE SENHOR NÃO IMPORTA QUE'],
      ],
      [
        'MAR 4:39',
        [
          'A Great Calm',
          'He got up, rebuked the wind, and said to the sea, “Silence! Be still!” The wind ceased, and there was a great calm.',
          'SAID STILL THERE GREAT CALM',
        ],
        [
          'A calmaria',
          'Acalme-se! Fique quieto! O vento se aquietou, e tudo ficou bem calmo.',
          'FIQUE VENTO TUDO FICOU CALMO',
        ],
      ],
      [
        'MAR 4:41',
        ['Who Is This?', 'Who then is this? Even the wind and the sea obey him!', 'WHO EVEN WIND SEA OBEY'],
        ['Quem é este?', 'Quem é este que até o vento e o mar lhe obedecem?', 'QUEM ESTE ATÉ VENTO MAR'],
      ],
    ],
  },
  {
    titles: ['The Emmaus Road', 'Rumo a Emaús'],
    art: 5,
    subject: 'emmaus',
    scenes: [
      [
        'LUK 24:1',
        [
          'At First Light',
          'On the first day of the week, the women came to the tomb at dawn with spices.',
          'FIRST WEEK WOMEN CAME TOMB',
        ],
        [
          'De madrugada',
          'No primeiro dia da semana, bem cedo, as mulheres foram ao túmulo com aromas.',
          'DIA SEMANA BEM TÚMULO AROMAS',
        ],
      ],
      [
        'LUK 24:2',
        ['The Stone', 'They found the stone rolled away from the tomb.', 'THEY FOUND STONE AWAY'],
        ['A pedra', 'A pedra que fechava o túmulo já não estava no lugar.', 'PEDRA TÚMULO ESTAVA LUGAR'],
      ],
      [
        'LUK 24:5',
        ['A Question', 'The two men asked, “Why do you seek the living among the dead?”', 'TWO ASKED SEEK AMONG DEAD'],
        [
          'Uma pergunta',
          'Por que vocês estão procurando entre os mortos aquele que vive?',
          'VOCÊS ESTÃO ENTRE MORTOS AQUELE',
        ],
      ],
      [
        'LUK 24:6',
        [
          'Risen',
          'He has risen! Call to mind what he told you while he was still in Galilee.',
          'CALL TOLD WHILE STILL GALILEE',
        ],
        [
          'Ressuscitou',
          'Ele não está aqui. Ressuscitou. Lembrem o que lhes disse na Galileia.',
          'ELE ESTÁ LEMBREM QUE LHES',
        ],
      ],
      [
        'LUK 24:15',
        [
          'On the Road',
          'As the two talked on the road to Emmaus, Jesus drew near and walked with them.',
          'TALKED ROAD DREW NEAR WALKED',
        ],
        [
          'Na estrada',
          'Dois amigos iam pela estrada de Emaús. Jesus se aproximou e foi com eles.',
          'DOIS PELA EMAÚS JESUS ELES',
        ],
      ],
      [
        'LUK 24:29',
        [
          'Stay',
          'The day was nearly over. They asked him to stay with them for the night.',
          'DAY OVER ASKED STAY FOR NIGHT',
        ],
        [
          'Fica conosco',
          'O dia já estava no fim. Eles pediram que Jesus ficasse com eles naquela noite.',
          'DIA FIM PEDIRAM JESUS FICASSE NOITE',
        ],
      ],
      [
        'LUK 24:30',
        [
          'Breaking Bread',
          'At the table Jesus took the bread in his hands, gave thanks, broke it and gave it to them.',
          'TABLE JESUS TOOK BREAD HIS HANDS AND THEM',
        ],
        [
          'O pão',
          'À mesa, Jesus tomou o pão nas mãos, deu graças, partiu e serviu aos dois.',
          'MESA JESUS TOMOU PÃO NAS MÃOS DEU DOIS',
        ],
      ],
      [
        'LUK 24:31',
        [
          'Open Eyes',
          'Then their eyes were opened, and they recognized him, but he disappeared from their sight.',
          'EYES WERE THEY HIM THEN BUT SIGHT',
        ],
        [
          'Olhos abertos',
          'Seus olhos se abriram. Eles reconheceram Jesus, e ele sumiu de vista.',
          'SEUS OLHOS ABRIRAM ELES JESUS ELE SUMIU',
        ],
      ],
    ],
  },
]
