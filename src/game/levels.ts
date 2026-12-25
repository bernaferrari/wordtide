import type { Level, Placement, Pos } from './types.ts'

export const chapters: string[] = [
  'Daybreak',
  'The Harbor',
  'Coral Garden',
  'Pearl Banks',
  'Open Water',
  'Night Crossing',
]

// Boards use spreadsheet coordinates, A1 (top left) through I9 (bottom right).
// H and V mark the direction from a word’s first letter. Both layouts follow
// the order of the words, so the same word keeps its color after a move.
function point(code: string): Pos {
  return { x: code.charCodeAt(0) - 65, y: Number(code[1]) - 1 }
}

function layout(codes: string): Placement[] {
  return codes.split(' ').map(code => ({ ...point(code), vertical: code[2] === 'V' }))
}

function puzzle(
  title: string, line: string,
  text: string, start: string, solution: string,
  features: { frame?: boolean; fixed?: string; rocks?: string; pearls?: string } = {},
): Level {
  const words = text.split(' ')
  return {
    title, line, words,
    start: layout(start),
    solution: layout(solution),
    frame: features.frame,
    fixed: features.fixed?.split(' ').map(word => words.indexOf(word)) ?? [],
    rocks: features.rocks?.split(' ').map(point) ?? [],
    pearls: features.pearls?.split(' ').map(point) ?? [],
  }
}

export const levels: Level[] = [
  // Daybreak
  puzzle(
    'First Light', 'On the turning tide, ribbons of foam drift out to sea.',
    'TIDE DRIFT FOAM', 'A1H E3V F9H', 'C3H E3V E6H', { frame: true },
  ),
  puzzle(
    'Early Riser', 'One gull’s call turns the morning gold.',
    'GULL CALL GOLD', 'D5H F2H A9H', 'D5H F2V D5V', { frame: true },
  ),
  puzzle(
    'Sea Glass', 'In the sand, a little green moon of glass.',
    'GLASS SAND GREEN', 'E3V A8H H2V', 'E3V E6H E3H',
  ),
  puzzle(
    'Low Water', 'A pool in the rock holds the whole sky.',
    'ROCK POOL SKY', 'E1V A6H H5V', 'C5H D4V F4V',
  ),
  puzzle(
    'Little Signs', 'A crab leaves a trace along the path.',
    'CRAB TRACE PATH', 'B3V D8H E2H', 'E6H E3V C3H',
  ),
  puzzle(
    'Soft Steps', 'Bare feet find the cool side of the dune.',
    'BARE FEET FIND DUNE', 'F7H A3H F1V D6V', 'B7H E5V E5H G3V',
  ),
  puzzle(
    'High Dune', 'The wind bends the tall grass into waves.',
    'WIND BENDS TALL GRASS', 'F7H H1V A3H B5V', 'D4H F2V D5V B6H',
  ),
  puzzle(
    'Wake Up', 'A hermit crab opens the door of a borrowed shell.',
    'HERMIT OPENS SHELL DOOR', 'B2V C8H H3V D2H', 'B5H D3H B4V D2V',
  ),

  // The Harbor
  puzzle(
    'Safe Haven', 'A boat tugs at the rope around its post.',
    'BOAT ROPE POST', 'B1V F8H D5H', 'G2V E4V D5H',
    { fixed: 'POST' },
  ),
  puzzle(
    'Overhead', 'A little flag sews the sky back into blue.',
    'FLAG SEWS BLUE', 'B6V F2H E4V', 'D5H D7H E4V',
    { fixed: 'BLUE' },
  ),
  puzzle(
    'On Deck', 'High above the deck, a sail billows to catch the sun.',
    'SAIL CATCH HIGH DECK', 'A8H C5H B2H I3V', 'D4V C5H G5V F3V',
    { fixed: 'CATCH' },
  ),
  puzzle(
    'Morning Market', 'A flash of silver, then the fish slip through the net.',
    'SILVER FISH FLASH NET', 'B3V F2H E3V F8H', 'C4H C2V E3V G3V',
    { fixed: 'FLASH' },
  ),
  puzzle(
    'Little Fleet', 'Red hulls rest in the curve of the cove.',
    'RED HULLS REST COVE', 'B6V A3H F7H G2V', 'F5H B7H F5V G2V',
    { fixed: 'COVE' },
  ),
  puzzle(
    'Lantern Row', 'Lights bloom like stars along the pier.',
    'LIGHTS BLOOM PIER STARS', 'I3V A2H D6H B5V', 'B3H B2V D6H G3V',
    { fixed: 'PIER' },
  ),
  puzzle(
    'Homeward', 'A bell rings once and the mist lifts.',
    'BELL RINGS MIST LIFTS', 'A6H F3V H6V A2H', 'B5V F3V E4H B7H',
    { fixed: 'RINGS' },
  ),
  puzzle(
    'Last Call', 'A cloud draws a soft brush over the white tower.',
    'CLOUD BRUSH TOWER WHITE', 'B4H A8H H3V C2H', 'B4H E2V H3V D6H',
    { fixed: 'CLOUD TOWER' },
  ),

  // Coral Garden
  puzzle(
    'Garden Gate', 'At high tide, the gates of the reef garden open.',
    'GARDEN OPEN REEF', 'H4V B4V B2H', 'B4H F2V D4V',
    { rocks: 'D3 F7 C7' },
  ),
  puzzle(
    'Ink Cloud', 'A curl of ink turns the water dark.',
    'INK DARK CURL WATER', 'G7H B6V A4H H1V', 'G3V D5H C8H E4V',
    { rocks: 'B5 C5 H6 C6' },
  ),
  puzzle(
    'Slow Dance', 'Kelp sways to the soft beat of the surf.',
    'KELP SWAYS SOFT BEAT', 'D3H H4V B2V B7H', 'D3H B5V B5H E2V',
    { fixed: 'KELP', rocks: 'F7 C4 F2 C8' },
  ),
  puzzle(
    'In Bloom', 'A rose of coral grows from stone.',
    'CORAL GROWS ROSE STONE', 'G1V A3H H6V A7H', 'C2V B4H E6H F4V',
    { rocks: 'H4 B6 E8 E2 G7' },
  ),
  puzzle(
    'Hide and Seek', 'A tiny tail hides among the leaves.',
    'TINY TAIL HIDES LEAVES', 'B1V D4H H5V A7H', 'C5V D4H B6H E2V',
    { fixed: 'TAIL', rocks: 'G7 C3 G3 D8 B5' },
  ),
  puzzle(
    'Clear Path', 'An eel slips like silk through a gate of stone.',
    'EEL SLIPS STONE GATE', 'A3H F1V D4V F8H', 'E2V D4H D4V B2H',
    { fixed: 'STONE', rocks: 'C7 C8 G3 C6 G6 G7' },
  ),
  puzzle(
    'Spotted', 'A ray wears a map of stars on its back.',
    'RAY WEARS STARS BACK', 'H7V A7H E3H C1V', 'E6V B6H F2V E4H',
    { rocks: 'H5 E2 F8 B8 B4 H2' },
  ),
  puzzle(
    'Passing Parade', 'Stripes meet spots in a bright, passing stream.',
    'STRIPES SPOTS MEET STREAM', 'A3V D1H C5H H4V', 'B3H F2V C5H H3V',
    { fixed: 'MEET', rocks: 'D2 F8 C6 G4 B4 C7 G7' },
  ),

  // Pearl Banks
  puzzle(
    'First Treasure', 'A pearl sleeps in the hollow of a shell.',
    'PEARL SLEEPS SHELL', 'D8H D2H B4V', 'F2V C3H H3V',
    { pearls: 'F6' },
  ),
  puzzle(
    'Hidden Moon', 'An oyster keeps a little moon safe.',
    'OYSTER KEEPS MOON SAFE', 'A6H E4H H6V B1V', 'F3V B5H E3H C2V',
    { pearls: 'F5' },
  ),
  puzzle(
    'Good Fortune', 'Luck lies close to shore today.',
    'LUCK LIES CLOSE SHORE', 'B6V H6V C5H C1H', 'C3V G3V C5H E3V',
    { fixed: 'CLOSE', pearls: 'E6' },
  ),
  puzzle(
    'One Breath', 'Dive deep and bring a little light with you.',
    'DIVE DEEP BRING LIGHT', 'B3H E7H B5V H1V', 'D5V B8H E2V C6H',
    { pearls: 'D6 E2' },
  ),
  puzzle(
    'The Search', 'A searching hand finds a small, round light.',
    'HAND FINDS ROUND LIGHT', 'B6V C5H A2H I4V', 'D7H C5H F1V D4V',
    { fixed: 'FINDS', pearls: 'D7 F1' },
  ),
  puzzle(
    'Secret Pocket', 'Hold a white seed of the sea in your palm.',
    'HOLD WHITE SEED SEA', 'D2H B4V H3V D8H', 'C5V B5H F3V F3H',
    { rocks: 'F7 H2 D3', pearls: 'C5 F3' },
  ),
  puzzle(
    'Shimmer', 'Bubbles rise like beads on a broken thread.',
    'BUBBLES RISE LIKE BEADS', 'B1V E8H D6H H1V', 'D2V B8H D6H D4H',
    { fixed: 'LIKE', rocks: 'C6 G7 E2', pearls: 'D4 B8' },
  ),
  puzzle(
    'A Gift', 'An open palm holds a single drop of sun.',
    'OPEN PALM HOLDS DROP SUN', 'E4V B2V E2H F8H A8H', 'E4V F2V D4H C2H H4V',
    { fixed: 'OPEN', rocks: 'C4 F7 C7 H3', pearls: 'F4 H6' },
  ),

  // Open Water
  puzzle(
    'Offshore', 'The wake draws a long line east.',
    'WAKE DRAWS LINE EAST', 'B3V H4V C2H C7H', 'D5H E3V G2V C7H',
    { fixed: 'EAST', rocks: 'C3 G6 C6 E8', pearls: 'E5' },
  ),
  puzzle(
    'Windward', 'Spray leaps over the bow to meet us.',
    'SPRAY LEAPS OVER BOW', 'G1V C5V B2H F8H', 'D7H D3V B4H B3V',
    { rocks: 'B6 B7 H3 H4 F9 H5', pearls: 'D4 H7' },
  ),
  puzzle(
    'Bright Wings', 'Flying fish skim the backs of waves.',
    'FLYING FISH SKIM WAVES', 'C4H F2H F6V B5V', 'C4H C4V F2V B2H',
    { fixed: 'FLYING', rocks: 'H6 B4 D8 F1 G3', pearls: 'C2 F5' },
  ),
  puzzle(
    'Old Friends', 'A whale lends its song to the deep sea.',
    'WHALE LENDS SONG DEEP SEA', 'A7H D5H F2H B1V H7V', 'D2V D5H B4V G5V B4H',
    { fixed: 'LENDS', rocks: 'C5 G3 E8 H6', pearls: 'D2 G8' },
  ),
  puzzle(
    'Cloudbreak', 'Rain writes brief notes on the blue.',
    'RAIN WRITES BRIEF NOTES BLUE', 'C6H D3H H5V B1V A8H', 'C5V A7H E4V H1V E4H',
    { rocks: 'E2 G7 C4 C3 D9', pearls: 'H4 A7' },
  ),
  puzzle(
    'Still Point', 'In the calm heart of the storm, a feather floats.',
    'CALM HEART STORM FLOATS FEATHER', 'I6V D3H B8H A1H B5H', 'B3H G4V D7H D2V B5H',
    { fixed: 'FEATHER', rocks: 'A3 C4 F9 H6 B7', pearls: 'D7 G4' },
  ),
  puzzle(
    'Long Swell', 'The ocean rocks a tired ship to sleep.',
    'OCEAN ROCKS TIRED SHIP SLEEP', 'D6H A9H I1V E1V B3V', 'D6H B4H B2V C8H F4V',
    { fixed: 'OCEAN', rocks: 'C6 G3 H8 D2', pearls: 'F8 B2 D4' },
  ),
  puzzle(
    'Far Shore', 'Land is a thin thread at the edge of the world.',
    'LAND THIN THREAD EDGE WORLD', 'A8H E4H C1V E7H E1H', 'H2V E4H E4V E7H A9H',
    { fixed: 'THIN EDGE', rocks: 'C7 G3 G8 B3 D3', pearls: 'E9 H3' },
  ),

  // Night Crossing
  puzzle(
    'Afterglow', 'The last rays paint the clouds pink.',
    'LAST RAYS PAINT CLOUDS PINK', 'H6V C1H B3V D4H C8H', 'E4V I1V A7H D4H C6V',
    { fixed: 'CLOUDS', rocks: 'D3 H5 G2 G8 B8', pearls: 'E7 I1' },
  ),
  puzzle(
    'Nightfall', 'Dusk spills violet over the deck.',
    'DUSK SPILLS VIOLET OVER DECK', 'H6V C1V F3V E1H A8H', 'D2V D4H F3V B3V A5H',
    { fixed: 'VIOLET', rocks: 'G2 E8 B2 E2 G6 B7', pearls: 'B5 I4' },
  ),
  puzzle(
    'North Star', 'The needle points to a star that stands still.',
    'NEEDLE POINTS STAR STANDS STILL', 'B8H C4H A4V B1H I5V', 'A6H C4H E2H H4V E2V',
    { fixed: 'POINTS', rocks: 'G6 C3 C7 F3 D2 D3', pearls: 'E6 H2 H9' },
  ),
  puzzle(
    'Deep Glow', 'Each stroke of the oar wakes a blue flame.',
    'EACH STROKE WAKES BLUE FLAME', 'F7H B1V A8H H1V E2V', 'E6H A8H F5V D3H E2V',
    { fixed: 'FLAME', rocks: 'D7 C7 C3 C4 H8 D4', pearls: 'F9 G3 H6' },
  ),
  puzzle(
    'Silver Road', 'A full moon lays a road across the black.',
    'FULL MOON LAYS ROAD ACROSS BLACK', 'B5H I6V F6V A8H A2H H1V', 'B5H F4H D6H E1H G1V E4V',
    { fixed: 'FULL', rocks: 'C3 H6 C7 E3 B4', pearls: 'G4 E8' },
  ),
  puzzle(
    'Night Watch', 'A lone lantern swings in slow time with the tide.',
    'LONE LANTERN SWINGS SLOW TIME TIDE', 'C1V A3V I4V E3H D5H C7H', 'A9H F3V H2V E3H D6V C7H',
    { fixed: 'SLOW TIDE', rocks: 'G4 C6 B2 H8 E1', pearls: 'H6 D9 F9' },
  ),
  puzzle(
    'Almost Home', 'From the dark shore, a beacon blinks the way home.',
    'DARK SHORE BEACON BLINKS WAY HOME', 'B8H D6H B1V D2H I7V E4H', 'A5H D6H D1H D1V B4V E6V',
    { fixed: 'SHORE', rocks: 'D7 G3 C3 G7 H5 B7', pearls: 'D5 H1 E9' },
  ),
  puzzle(
    'New Day', 'At first light, ribbons of foam drift on the tide again.',
    'FIRST LIGHT FOAM DRIFT TIDE AGAIN', 'I3V B5H G1V A2H A6V D8H', 'F1V B5H F1H E3H C7H D4V',
    { fixed: 'LIGHT', rocks: 'G6 C4 C8 B6 H4 F9', pearls: 'D6 I1 F3' },
  ),
]
