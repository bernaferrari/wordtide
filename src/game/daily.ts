import { layout } from './layout.ts'
import type { Level } from './types.ts'

// The first two pieces can exchange places on a two-reading day. Their
// order on the board determines the sentence, regardless of move order.
function puzzle(
  title: string,
  line: string,
  words: string,
  start: string,
  solution: string,
  nudge: string,
  other?: string,
) {
  const level: Level = {
    title,
    line,
    words: words.split(' '),
    ...layout(start, solution),
  }
  const reverse = other
    ? { ...level, line: other, solution: [level.solution[1], level.solution[0], ...level.solution.slice(2)] }
    : undefined
  return { level, nudge, reverse }
}

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// Each story passes a word from one day to the next. The original
// seven entries keep their old ids, saved boards and weekday links.
export const weekTitles = [
  'The Blue Trail',
  'The Last Train',
  'Pocket Time',
  'The Garden',
  'Upstairs Sea',
  'Air Mail',
  'Low Water',
  'Night Bus',
]
export const days = [
  // The Blue Trail
  puzzle(
    'Wet Paint',
    'At sunset the sea paints the sky.',
    'SEA SKY SUNSET PAINTS',
    'I6V G2H C5H A2V',
    'C5V E7H C5H E2V',
    'Match letters. Who paints whom?',
    'At sunset the sky paints the sea.',
  ),
  puzzle(
    'Paw Prints',
    'Our cat paints the town with four blue feet.',
    'CAT PAINTS TOWN BLUE FEET',
    'A1H C7H A3V I3V E9H',
    'D6V C7H F4V E1V C4H',
    'Which four-letter word touches BLUE?',
  ),
  puzzle(
    'The Trail',
    'The blue trail ends at a red door.',
    'BLUE TRAIL ENDS RED DOOR',
    'E1H C9H D2V I4V A3V',
    'G4V C5H B2H F7H D2V',
    'A word can fit and still need to move.',
  ),
  puzzle(
    'Visitors',
    'We knock. The moon opens the door in her socks.',
    'KNOCK MOON DOOR SOCKS',
    'A3V C9H E1H I3V',
    'F3V C4H D2V C7H',
    'Which O do the two short words share?',
  ),
  puzzle(
    'On Loan',
    'The moon lends us a wolf and a very long leash.',
    'MOON WOLF LENDS LEASH',
    'A3V I4V C1H C9H',
    'E3V C4V C6H G3V',
    'One word touches all three others.',
  ),
  puzzle(
    'In Pursuit',
    'The moon follows the wolf to the sea.',
    'MOON WOLF FOLLOWS SEA',
    'I3V F1H A2V B9H',
    'D3H D6H E2V E8H',
    'Match the letters. Read from the top.',
    'The wolf follows the moon to the sea.',
  ),
  puzzle(
    'Homecoming',
    'At sunset our cat comes home with the sea in her eyes.',
    'CAT HOME SUNSET SEA EYES',
    'C6V D9H B1H I3V A3V',
    'H4V C3H C6H C6V F3V',
    'What crosses the cat’s tail?',
  ),
  // The Last Train
  puzzle(
    'Moon Pass',
    'At dusk the last train takes on the moon.',
    'TRAIN MOON LAST TAKES',
    'A3V A9H C2V I3V',
    'C5H G2V C2V E4V',
    'Which long word can cross LAST?',
  ),
  puzzle(
    'Reserved',
    'A dog saves me a seat next to the moon.',
    'MOON DOG SEAT NEXT',
    'A3V E9H I4V C1H',
    'D3V C4H G3V D6H',
    'Which two words can meet MOON?',
  ),
  puzzle(
    'Stowaway',
    'The dog has my ticket tucked under one ear.',
    'DOG TICKET EAR TUCKED',
    'A1V B9H G5V I1V',
    'B7H B2H F2V B2V',
    'Which long word can cross EAR?',
  ),
  puzzle(
    'Punch Line',
    'One punch in the ticket lets a star shine through.',
    'TICKET STAR SHINE LETS',
    'A2V G2V I4V C3V',
    'E2V C3V C3H G2V',
    'The ticket inspector has mixed up two pieces.',
  ),
  puzzle(
    'Headlights',
    'A lone star lights the track over the lake.',
    'LAKE LONE STAR TRACK LIGHTS',
    'C9H A1V I6V C1H D3H',
    'D3V A6H F5H H3V D3H',
    'One lake. Two ways to light the track.',
    'The lake lights the track with one lone star.',
  ),
  puzzle(
    'In Passing',
    'The rails follow the reeds across the still water of the lake.',
    'LAKE REEDS RAILS FOLLOW WATER',
    'B5V C9H A1H I1V F2V',
    'G4V A4V A4H D2V D7H',
    'Three words have five letters. Follow the crossings.',
  ),
  puzzle(
    'Terminus',
    'The reeds give way to my old street. Dad waits in his slippers.',
    'REEDS STREET DAD OLD GIVE',
    'D9H B1H A8H E3H I3V',
    'C3V C7H A6H A4V F4V',
    'Where do the two short words meet?',
  ),
  // Pocket Time
  puzzle(
    'Hemline',
    'Gran keeps a spare hour in the hem of her coat.',
    'HOUR COAT SPARE KEEPS',
    'I3V C6V A3V C2H',
    'D5H E4V G2V C2H',
    'Which word can cross KEEPS?',
  ),
  puzzle(
    'A Snag',
    'The coat catches on a nail. All sixty minutes spill out.',
    'COAT MINUTES NAIL SIXTY SPILL',
    'G1V C3V A1H I3V A5V',
    'E1V C3V F6V B4H C9H',
    'Which words can cross MINUTES?',
  ),
  puzzle(
    'The Hunt',
    'We find nine minutes inside the old hall clock.',
    'MINUTES CLOCK NINE FIND OLD',
    'I2V A9H B1H A2V G7V',
    'F2V B3V D4H D2V B5H',
    'Which short word can cross CLOCK?',
  ),
  puzzle(
    'Cold Feet',
    'The clock has lost two socks. Both fit my left foot.',
    'LOST LEFT CLOCK SOCKS',
    'E9H B1H I3V A2V',
    'D5H G2V D4V B7H',
    'Which two pieces can swap places?',
    'Two left socks hold the minutes the clock lost.',
  ),
  puzzle(
    'A Mugful',
    'We squeeze the socks over a steaming pot of tea.',
    'SOCKS TEA POT OVER SQUEEZE',
    'C1H A6V E3H I1V B9H',
    'B2V H5V D4H E4V B6H',
    'Find a home for the three-letter words.',
  ),
  puzzle(
    'Tea Break',
    'My tea turns cold while Gran tells a story.',
    'TURNS TELLS TEA STORY',
    'A3V I3V D6V E9H',
    'C2V C2H D6V C6H',
    'Which five-letter word can meet TEA?',
    'Gran tells me a story. My tea turns into lemonade.',
  ),
  puzzle(
    'Just Enough',
    'Her story takes exactly one hour. We stitch it back in.',
    'STORY HOUR TAKES BACK',
    'A4V D1H I2V C9H',
    'F3V E5H B3H C2V',
    'Look for the letters that STORY can share.',
  ),
  // The Garden
  puzzle(
    'First Frost',
    'Snow covers a rose on the garden gate.',
    'SNOW ROSE GATE COVERS',
    'C9H F1H A7H G3V',
    'E4H E2V B5H G3V',
    'Which short word can cross COVERS?',
  ),
  puzzle(
    'Under Glass',
    'We slip the rose inside a jar to keep it warm.',
    'ROSE JAR SLIP KEEP',
    'C1H I5V D9H A3V',
    'C5H C3V C7H F4V',
    'Start small. Where does the jar belong?',
  ),
  puzzle(
    'A Rustle',
    'A tiny forest wakes inside the jar.',
    'JAR FOREST TINY WAKES INSIDE',
    'F2V I2V A3V A1H A9H',
    'C3H G3V B5V D2V B6H',
    'Which long word can touch three others?',
  ),
  puzzle(
    'Timber',
    'In the forest a snail cuts down a pine.',
    'FOREST PINE DOWN CUTS',
    'A2V C8H I4V G2V',
    'E3V G2V D4H C8H',
    'Try taking a word out before planting another.',
  ),
  puzzle(
    'Slow Build',
    'One pine makes a fine boat for the snail.',
    'PINE FINE BOAT SNAIL MAKES',
    'A7H I2V C2V D1H A9H',
    'E7H H4V C2V F4V B4H',
    'One snail. Two ways to build a boat.',
    'A fine sailor, the snail makes a boat of pine.',
  ),
  puzzle(
    'River Bend',
    'The boat turns left where the river meets the rain.',
    'BOAT RAIN RIVER LEFT TURNS',
    'F9H B2H A3V A9H I3V',
    'D1H D4H D4V C7H G1V',
    'Which long word can cross BOAT?',
  ),
  puzzle(
    'Spring',
    'By dawn the rain has filled the garden with roses.',
    'RAIN DAWN GARDEN ROSES',
    'I1V A2V B9H B1H',
    'D4V A7H C5H G2V',
    'Does the rain arrive before dawn?',
    'The rain clears at dawn. Roses fill the garden.',
  ),
  // Upstairs Sea
  puzzle(
    'A Drip',
    'The sea moves in upstairs on a rainy day.',
    'SEA RAINY DAY MOVES',
    'F2H A3V A9H I3V',
    'D5H F4V D8H D1V',
    'Where can the two short words go?',
  ),
  puzzle(
    'Upstream',
    'On a rainy morning a fish swims up the stairs.',
    'RAINY FISH SWIMS STAIRS',
    'B1H A2V I3V C9H',
    'D3V G2V B4V B4H',
    'Which word can cross all three others?',
  ),
  puzzle(
    'Tea Guest',
    'The fish asks for a tall glass of water.',
    'FISH WATER GLASS ASKS TALL',
    'C1H I3V A9H A7H A1V',
    'G4V B2V E3V D6H B4H',
    'Which short word can cross both long ones?',
  ),
  puzzle(
    'Room Service',
    'I bring the water in my best blue cup.',
    'WATER CUP BEST BLUE BRING',
    'D1H I5V E4H C2V B9H',
    'A5H G3V C2V E4H E4V',
    'Try trading the two words already in place.',
  ),
  puzzle(
    'Deep End',
    'A whale dives into the cup and comes up for air.',
    'CUP WHALE INTO AIR COMES',
    'F1H I3V C9H G6V A1V',
    'B6V E2V C3V E4H B6H',
    'Where can the shortest words come up for air?',
  ),
  puzzle(
    'At Last',
    'The whale and I share a very small smile.',
    'WHALE SHARE SMILE SMALL VERY',
    'C9H E7H I1V B4V A1H',
    'E1V D2H A5H B4V H1V',
    'Look for two ways to share a smile.',
    'I share a very small secret. The whale gives me a smile.',
  ),
  puzzle(
    'Good Night',
    'I fall asleep with a smile as the sea hums through the floor.',
    'SMILE SEA HUMS FALL FLOOR',
    'A3V A9H E9H A1H I3V',
    'G1V E2V B2H D4H D4V',
    'Which four-letter word can cross SEA?',
  ),
  // Air Mail
  puzzle(
    'First Snow',
    'A letter falls out of the snow.',
    'SNOW LETTER FALLS OUT',
    'F3H B1H D9H A7V',
    'B7H B5H B3V D3V',
    'Look for a place to land the shortest word.',
  ),
  puzzle(
    'Paper Cut',
    'The letter is a map cut from white paper.',
    'LETTER MAP WHITE PAPER CUT',
    'A2V D1H C3H I4V D9H',
    'G2V C5V C3H C7H E5H',
    'Which five-letter word can meet MAP?',
  ),
  puzzle(
    'X Marks',
    'On the map a red bird stands for my street.',
    'MAP BIRD RED STANDS STREET',
    'G7H A7H A3V A1H D9H',
    'C5H A7H G2V D3V D3H',
    'Which long word can cross BIRD?',
  ),
  puzzle(
    'Nesting',
    'The bird has built a nest out of lost keys.',
    'BIRD KEYS NEST BUILT',
    'C5V E2H A2V I3V',
    'E2H C5V B6H E2V',
    'Lift a word to make room in the nest.',
  ),
  puzzle(
    'Open Sesame',
    'One of the keys opens a little green door.',
    'KEYS DOOR OPENS GREEN LITTLE',
    'A3H A6V D9H I4V B1H',
    'C7H E3H F3V H2V A5H',
    'Which five-letter word meets both KEYS and DOOR?',
  ),
  puzzle(
    'Ajar',
    'The door opens on a field of falling snow.',
    'DOOR SNOW FIELD OPENS',
    'I3V A6V C1H C9H',
    'B3H D7H B5H D3V',
    'Which five-letter word can cross all three others?',
  ),
  puzzle(
    'Reply',
    'I write a letter home in the snow. I sign it with love.',
    'HOME LOVE SNOW LETTER',
    'D9H I2V A5V B1H',
    'D3V G3V B4H C6H',
    'One envelope. Two ways to sign the letter.',
    '“With love from home,” says a letter in the snow.',
  ),
  // Low Water
  puzzle(
    'Sunrise',
    'At low tide a church bell rings under the sand.',
    'TIDE BELL LOW RINGS',
    'A5V C1H E9H I3V',
    'B4H E3V E5H C3V',
    'Which four-letter word can cross LOW?',
  ),
  puzzle(
    'Rush Hour',
    'The bell wakes an entire town of crabs.',
    'BELL CRABS TOWN WAKES',
    'G6V I3V A9H A3V',
    'E5V B5H D1H F1V',
    'Find the crossing that wakes the town.',
  ),
  puzzle(
    'Market Day',
    'The crabs sell pearls for a pinch of salt.',
    'SELL SALT CRABS PEARLS PINCH',
    'G5V A3V A9H I2V A1H',
    'F1V F6V B6H B3H B3V',
    'What will the crabs accept in trade?',
    'The crabs sell salt for a pinch of pearls.',
  ),
  puzzle(
    'Riches',
    'I trade my last grain of salt for a green pearl.',
    'SALT PEARL LAST GREEN',
    'G5V A3V D8H I3V',
    'D8H C5H G5V D2V',
    'Try setting one piece aside before trading.',
  ),
  puzzle(
    'Hold Still',
    'Inside the pearl a little boy holds a net.',
    'PEARL NET HOLDS LITTLE INSIDE',
    'I5V G1H G4V A9H A1V',
    'H2V E1V A7H C3H D3V',
    'Which long word can meet both PEARL and NET?',
  ),
  puzzle(
    'A Catch',
    'The boy dips his net into a pool of stars.',
    'NET STARS POOL DIPS INTO',
    'I1V C1H C9H F7H A1V',
    'B4V A6H H3V E3V E4H',
    'Which piece can cross NET?',
  ),
  puzzle(
    'Rising',
    'He tips the stars into the tide. I wave him home.',
    'STARS TIDE TIPS WAVE HOME',
    'C5H C9H H1V A2V I5V',
    'C5H C2H C2V E4V B7H',
    'Check both ends of each four-letter word.',
  ),
  // Night Bus
  puzzle(
    'All Aboard',
    'The night bus stops outside my bedroom window.',
    'NIGHT BUS STOPS WINDOW',
    'A5V A1H E9H I2V',
    'D4V D2H F2V B4H',
    'Which five-letter word reaches the window?',
  ),
  puzzle(
    'A Seat',
    'A fox on the bus slides over to make room.',
    'BUS FOX SLIDES OVER',
    'D9H G1V A2V I4V',
    'C2H C5V E2V C6H',
    'Which short word can cross SLIDES?',
  ),
  puzzle(
    'Small Change',
    'The fox pays his fare with a bright red leaf.',
    'FOX LEAF PAYS FARE',
    'I5V C9H E1H A3V',
    'F5V C5H C3H D2V',
    'Where can PAYS meet FARE?',
  ),
  puzzle(
    'Fall',
    'I pay with a leaf from the same old tree.',
    'LEAF TREE FROM OLD',
    'I3V D5H B3H A5V',
    'D2V B3H D5H F5V',
    'You can move a word that already fits.',
  ),
  puzzle(
    'The View',
    'From the roof we watch our tree grow smaller.',
    'TREE GROW ROOF FROM SMALLER',
    'H1V A8H C1H E9H C6H',
    'I5V A2V A3H D3V C6H',
    'Two four-letter words can change the view.',
    'From our tree we watch the roof grow smaller.',
  ),
  puzzle(
    'A Shortcut',
    'The roof brushes past a cloud full of birds.',
    'ROOF BIRDS FULL PAST',
    'A2V I3V C9H E1H',
    'D4H D2V G4V B6H',
    'Which short word can cross ROOF?',
  ),
  puzzle(
    'First Stop',
    'At dawn the birds carry me back to my bedroom window.',
    'BIRDS WINDOW DAWN BACK',
    'D9H B1H I4V A2V',
    'E3V B6H B4V E3H',
    'Find a place for the shortest words first.',
  ),
]

// Pins identify a specific puzzle, independent of the recipient’s clock.
// Use the local civil date as a UTC day number so DST cannot skip a day.
export function dayKey(id: number) {
  const weekday = weekdays[id % 7].slice(0, 3).toLowerCase()
  return id < 7 ? weekday : Math.floor(id / 7) + 1 + '-' + weekday
}

const epoch = Date.UTC(2026, 11, 21)
const dayMS = 86400000
const localDate = (now: Date) => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())

export function dayIndex(key: string | null, now = new Date()) {
  const pinned = key ? days.findIndex((_, i) => dayKey(i) === key) : -1
  if (pinned >= 0) return pinned
  const elapsed = (localDate(now) - epoch) / dayMS
  return ((elapsed % days.length) + days.length) % days.length
}

// Present the archive in chronological order, ending with this Monday.
export function archive(now = new Date()) {
  const today = dayIndex(null, now)
  const monday = localDate(now) - (today % 7) * dayMS
  const format = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return weekTitles.map((_, i) => {
    const ago = weekTitles.length - 1 - i
    const week = (Math.floor(today / 7) + weekTitles.length - ago) % weekTitles.length
    const from = monday - ago * 7 * dayMS
    return { week, caption: ago ? format.formatRange(new Date(from), new Date(from + 6 * dayMS)) : 'This week' }
  })
}
