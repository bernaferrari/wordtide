import type { Chapter, Page } from './catalog.ts'
import verses from './scripture.json' with { type: 'json' }

// Verse text from the public-domain World English Bible Updated (engwebp)
// and Bíblia Portuguesa Mundial (porbrbsl, in revision). See README for sources.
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
        ['Forty Nights', 'It rained on the earth forty days and forty nights.', 'RAINED DAYS NIGHTS'],
        ['Quarenta noites', 'E choveu sobre a terra quarenta dias e quarenta noites.', 'SOBRE TERRA DIAS'],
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
          'Ele esperou ainda outros sete dias, e soltou a pomba; e ela não voltou mais para ele.',
          'DIAS POMBA MAIS',
        ],
      ],
      [
        'GEN 9:13',
        [
          'The Promise',
          'I set my rainbow in the cloud, and it will be a sign of a covenant between me and the earth.',
          'RAINBOW CLOUD SIGN EARTH',
        ],
        [
          'A aliança',
          'Coloco o meu arco-íris na nuvem, e ele será um sinal de uma aliança entre mim e a terra.',
          'NUVEM SERÁ SINAL ENTRE',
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
        ['Stand Still', 'The LORD will fight for you, and you shall be still.', 'LORD FIGHT SHALL STILL'],
        ['Aquietem-se', 'O SENHOR lutará por vocês, e vocês ficarão quietos.', 'SENHOR LUTARÁ FICARÃO QUIETOS'],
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
        ['Night Watch', 'There was the cloud and the darkness, yet it gave light by night.', 'CLOUD YET LIGHT NIGHT'],
        ['Vigília', 'Havia a nuvem e a escuridão, mas ela iluminava a noite.', 'HAVIA NUVEM MAS NOITE'],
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
        ['My Shepherd', 'The LORD is my shepherd; I shall lack nothing.', 'LORD SHALL LACK NOTHING'],
        ['Meu pastor', 'O SENHOR é o meu pastor; nada me faltará.', 'SENHOR PASTOR NADA FALTARÁ'],
      ],
      [
        'PSA 23:2',
        ['Green Pastures', 'In green fields he makes a place for me to lie down and rest.', 'GREEN MAKES PLACE LIE'],
        ['Verde', 'Em pastos verdes, ele me faz deitar para descansar.', 'PASTOS VERDES FAZ DEITAR'],
      ],
      [
        'PSA 23:2',
        ['Quiet Water', 'He leads me beside still waters.', 'LEADS BESIDE STILL WATERS'],
        ['Águas calmas', 'Ele me guia até a beira de um rio de águas calmas.', 'ATÉ BEIRA RIO ÁGUAS'],
      ],
      [
        'PSA 23:3',
        ['The Path', 'He restores my soul and guides my steps along the right path.', 'SOUL STEPS ALONG RIGHT PATH'],
        [
          'O caminho',
          'Ele restaura a minha alma. Ele me guia pelos caminhos da justiça por amor do seu nome.',
          'MINHA ALMA GUIA PELOS AMOR',
        ],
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
        ['Ao meu lado', 'A tua vara e o teu cajado, eles me consolam.', 'TUA VARA TEU CAJADO'],
      ],
      [
        'PSA 23:5',
        [
          'At the Table',
          'You prepare a table before me in the presence of my enemies. You anoint my head with oil. My cup runs over.',
          'BEFORE ANOINT HEAD RUNS OVER',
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
        [
          'Anoitecer',
          'Naquele dia, ao cair da tarde, ele lhes disse: “Passemos para o outro lado.”',
          'CAIR TARDE LHES DISSE LADO',
        ],
      ],
      [
        'MAR 4:36',
        ['The Crossing', 'They left the crowd and took Jesus with them in the boat.', 'LEFT TOOK WITH BOAT'],
        [
          'Travessia',
          'Deixando a multidão, eles levaram Jesus consigo no barco em que ele já estava.',
          'LEVARAM JESUS CONSIGO BARCO',
        ],
      ],
      [
        'MAR 4:36',
        ['In Company', 'Other small boats were also with him.', 'OTHER SMALL BOATS WERE ALSO'],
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
        ['Awake', 'Teacher, don’t you care that we are dying?', 'TEACHER CARE THAT WE ARE'],
        ['O grito', 'Mestre, não te importas que pereçamos?', 'MESTRE NÃO TE IMPORTAS QUE'],
      ],
      [
        'MAR 4:39',
        [
          'A Great Calm',
          'He awoke and rebuked the wind, and said to the sea, “Peace! Be still!” The wind ceased and there was a great calm.',
          'AWOKE SAID PEACE STILL CALM',
        ],
        [
          'A calmaria',
          'Ele despertou, repreendeu o vento e disse ao mar: “Paz! Aquiete-se!” O vento cessou e houve grande calmaria.',
          'ELE DISSE MAR PAZ HOUVE',
        ],
      ],
      [
        'MAR 4:41',
        ['Who Is This?', 'Who then is this, that even the wind and the sea obey him?', 'WHO EVEN WIND SEA OBEY'],
        ['Quem é este?', 'Quem é este, que até o vento e o mar lhe obedecem?', 'QUEM ESTE ATÉ VENTO MAR'],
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
        ['Uma pergunta', 'Por que vocês buscam entre os mortos aquele que vive?', 'VOCÊS BUSCAM ENTRE MORTOS AQUELE'],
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
          'Their eyes were opened and they recognized him; then he vanished out of their sight.',
          'EYES WERE THEY HIM THEN OUT SIGHT',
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
