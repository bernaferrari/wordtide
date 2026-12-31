export const chapters = ['The Letter', 'Two Tickets', 'In the Attic', 'No Wind', 'The Other End', 'Return Post']

// Each line is one reveal. Read in sequence, the six journal pages tell a story.
function verse(title: string, line: string, pieces: string) {
  return { title, line, words: pieces.split(' ') }
}

export const verses = [
  // The Letter
  verse('First Light', 'At low tide, letters drift ashore in the foam.', 'TIDE DRIFT FOAM'),
  verse('Early Riser', 'At a gull’s call, the ink turns gold.', 'GULL CALL GOLD'),
  verse('Familiar Hand', 'The first note is in my own hand.', 'FIRST NOTE HAND'),
  verse('Postmark', 'It’s dated three summers from now.', 'DATED THREE FROM'),
  verse('Instructions', '“Fly the red kite at twelve tonight.”', 'TWELVE RED KITE'),
  verse('Missing', 'We lost that kite on the last day I was ten.', 'LOST LAST KITE TEN'),
  verse('Long Silence', 'I call my brother for the first time in years.', 'CALL FIRST TIME YEARS'),
  verse('One Ring', 'One ring. Then I hear that laugh.', 'RING HEAR THEN THAT'),

  // Two Tickets
  verse('Two of Us', '“You got a letter too?” he asks.', 'GOT LETTER TOO'),
  verse('His Half', 'His says, “Bring a hundred yards of kite string.”', 'BRING YARDS STRING'),
  verse('Old Habits', 'He still keeps a small ball of it in his coat.', 'STILL KEEPS SMALL COAT'),
  verse('Same Train', 'We take seats at opposite ends of the same train.', 'TAKE SAME TRAIN ENDS'),
  verse('Platform Four', 'Off the train, we shake hands. His beard is just like mine.', 'TRAIN BEARD HANDS MINE SHAKE'),
  verse('Peace Offering', 'He cuts a pear in half. The bigger piece is mine.', 'CUTS PEAR HALF PIECE MINE'),
  verse('Shortcut', 'Our shortcut home is a street now. It even has a name.', 'HOME STREET EVEN NAME'),
  verse('Still There', 'The spare key is still beneath the wrong pot.', 'SPARE KEY BENEATH POT STILL'),

  // In the Attic
  verse('Local Weather', 'The attic has its own small weather.', 'ATTIC SMALL WEATHER ITS OWN'),
  verse('Snowfall', 'One sneeze and the whole room snows.', 'ONE WHOLE ROOM SNOWS'),
  verse('Inventory', 'Six odd socks. A tooth in a tin.', 'SIX SOCKS TOOTH TIN'),
  verse('The Map', 'A pin marks our town on a map of the moon.', 'MOON TOWN MAP PIN'),
  verse('Under Cover', 'Under the map, a streak of red.', 'UNDER MAP STREAK RED'),
  verse('The Wreck', 'A torn paper wing. Two bent sticks. No tail.', 'PAPER TORN WING TAIL BENT TWO'),
  verse('The Secret', '“I found it the day after our fight.”', 'FOUND DAY AFTER FIGHT OUR'),
  verse('The Wait', '“I kept it. I thought you might come back.”', 'THOUGHT MIGHT COME BACK KEPT'),

  // No Wind
  verse('Repairs', 'We mend the torn kite with our map of the moon.', 'MEND TORN KITE MAP MOON'),
  verse('New Tail', 'We tie a pair of socks together. They make a fine tail.', 'MAKE FINE TAIL PAIR TIE'),
  verse('Almost', 'I try to say sorry. Out comes “Glue.”', 'SAY SORRY COMES GLUE TRY'),
  verse('Take Two', '“I’m sorry,” I say. This time it comes out right.', 'SAY SORRY COMES RIGHT THIS TIME'),
  verse('An Answer', 'He pulls me close. Now we’re both stuck together with glue.', 'PULLS CLOSE STUCK GLUE BOTH'),
  verse('Eleven Fifty', 'We reach the beach with ten minutes to spare.', 'REACH BEACH TEN SPARE'),
  verse('Dead Calm', 'No wind. The sea is as still as the sand.', 'WIND STILL SEA SAND'),
  verse('The Run', 'We run until the wet sand gives way to stars.', 'RUN WET SAND UNTIL GIVES STARS'),

  // The Other End
  verse('Liftoff', 'At twelve, the kite tugs us both off our feet.', 'TWELVE KITE TUGS FEET BOTH'),
  verse('Weightless', 'For a moment the whole town hangs below us.', 'WHOLE TOWN HANGS BELOW MOMENT'),
  verse('High Water', 'Above the sea I see another one. It has windows.', 'SEA SEE ONE ABOVE WINDOWS'),
  verse('A Kitchen', 'Through one, I see us at a kitchen table.', 'ONE SEE KITCHEN TABLE'),
  verse('Older', 'We look a little older. His beard is gone.', 'LOOK LITTLE OLDER BEARD GONE'),
  verse('The Table', 'Two cups of tea, a pen, a sheet of blue paper.', 'CUPS PEN SHEET BLUE PAPER TEA'),
  verse('Look Up', 'My older self looks up and gives a small wave.', 'OLDER SELF LOOKS GIVES SMALL WAVE'),
  verse('The Drop', 'A hundred yards of string fall into my hands.', 'HUNDRED YARDS STRING INTO HANDS FALL'),

  // Return Post
  verse('Landing', 'We land in the dunes, one sock each. Both left.', 'LAND DUNES ONE SOCK EACH BOTH LEFT'),
  verse('Dawn', 'The kite is gone. My brother is here.', 'KITE GONE BROTHER HERE'),
  verse(
    'Breakfast',
    'On the bakery steps we split a sweet roll. He saves me the last bite.',
    'SPLIT SWEET STEPS LAST BITE ROLL',
  ),
  verse(
    'A Small Habit',
    'Every Sunday after that, we meet for tea. We both come early.',
    'EVERY SUNDAY AFTER MEET EARLY COME',
  ),
  verse('Three Summers', 'Three summers later, he shaves off his beard.', 'THREE LATER BEARD SHAVES SUMMERS'),
  verse(
    'Upstairs',
    'One tap. Then two. The tip of a red kite at the kitchen window.',
    'TIP KITE TAP TWO WINDOW KITCHEN',
  ),
  verse(
    'Our Turn',
    'He finds a pen. I tear blue paper in two. Seven words on each.',
    'FINDS PEN TEAR BLUE PAPER TWO SEVEN WORDS',
  ),
  verse(
    'First Light Again',
    'At low tide, two paper boats drift out through the foam.',
    'TIDE DRIFT FOAM TWO OUT PAPER LOW',
  ),
]
