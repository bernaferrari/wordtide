# Wordtide

Wordtide is a free React and TypeScript word game. A letter arrives from three summers in the future. Each crossword reveals one line of an original story. After the last line, you can keep playing for as long as you like.

Open **Wordtide.html** in a browser to play offline. The game saves progress on this device. Switching browsers, moving the offline file, or switching from the local server to the offline file can start a separate save.

## Play

- Fill every outline. When there are two, decide which words belong together. Each dot holds one letter. Where two words cross, their letters must match.
- Grab a word by any letter. Drag it over a slot and release when the word lights up and snaps into place. Guided play also lights up possible slots from a distance. It turns to fit when the crossings match. There are two extra rows of space below the puzzle where you can set words aside without covering the outline.
- Tap to rotate. If one letter is already lined up for a turn, tapping anywhere on the word uses it as the pivot.
- An anchor holds a word in place. All other words can move, including ones that start inside the outline.
- Guided play highlights the first two puzzles by default. Change it in **How to play**. **Hint** previews a move, and **Place** makes it. Hints are unlimited.
- Tap the Wordtide icon or **Levels** to open the menu. Swipe, drag sideways, use the arrows or select a dot to change chapters. Horizontal trackpad gestures work too. A soft tint and check mark show which ones you've solved. An outline marks your current puzzle. **Journal** collects each line as you solve it.
- After a solve, choose **Share** to preview a picture of your board. Turn off **Show letters** to hide the answer. Daily and custom puzzles start with the letters hidden. Save the image or share it directly on supported devices. If you close the story reveal, **Next** takes you straight to the next puzzle.
- Finish the story to unlock **Free play**. Choose **Keep playing** after the last line or **Free play** in Levels. The game reshuffles the story puzzles with new starting positions, orientations and anchors. You can revisit a chapter and pick up your current remix later.
- Tab chooses a word. Arrow keys move it, Enter turns it, Z undoes a move, H previews or applies a hint, and Escape cancels.
- Use the speaker icon for one-tap mute. **How to play** has independent **Music** and **Effects** sliders. The game remembers the mix on this device and shuffles three original pieces with gentle crossfades.
- Turn off background motion under **How to play**. Device-level reduced motion also stops the moving light and disables transitions.

Open `/?cut` on the local server for a 12-puzzle director’s cut with its own save. It tells the story in three short chapters. Return to `/` for the full game.

The 48 story puzzles grow from three to eight words. All the outlines on a board share the same pool of words. Ten puzzles accept more than one arrangement, including three ways to finish **Look Up**. Any valid arrangement completes the puzzle.

On four puzzles, swapping a pair of words also changes what happens in the story. Choose **Find the other line** to try again, then tap the line in **Journal** to switch between the two versions. Hints respect a valid arrangement you’ve already started.

## Collections

Open **Levels → Collections**. Each collection saves its own puzzles, journal, and free play. Sound, motion, and guided play follow you between collections. The local server and offline file accept the same query strings.

| Collection       | Language             | Link               |
| ---------------- | -------------------- | ------------------ |
| In the Beginning | English              | `?book=genesis`    |
| No princípio     | Brazilian Portuguese | `?book=genesis-pt` |
| O varal          | Brazilian Portuguese | `?book=varal`      |

**In the Beginning** and **No princípio** each have 48 puzzles across six chapters. Follow Creation, Noah’s ark, the crossing of the sea, Psalm 23, the storm on the lake and the road to Emmaus. Tap a reference on a reveal or in the journal to read the full verse offline. “Inspired by” and “Inspirado em” mark retellings. Unprefixed references identify verbatim verses or excerpts.

Both editions are bundled [locally](src/books/scripture.json). Reading, credits and play work offline without a Bible API. Each entry holds one verse in English and Brazilian Portuguese. Tap the translation name beneath any verse for the full notice.

- English uses the [Christian Standard Bible](https://read.csbible.com/) under [Holman’s electronic quotation terms](https://csbible.com/wp-content/uploads/2018/03/CSB_Pew_Bible_2nd_Printing.pdf#page=2). Scripture quotations marked CSB have been taken from the Christian Standard Bible®, Copyright © 2017 by Holman Bible Publishers. Used by permission. Christian Standard Bible® and CSB® are federally registered trademarks of Holman Bible Publishers.
- Portuguese uses [Nova Almeida Atualizada (NAA)](https://www.sbb.org.br/nova-almeida/o/a-nova-almeida-atualizada), © 2017 Sociedade Bíblica do Brasil. Todos os direitos reservados. [Electronic quotation terms](https://www.mundocristao.com.br/wp-content/uploads/2023/08/Biblia-365-NAA.pdf#page=4) cover up to 500 verses, exclude complete biblical books and require quotations to account for less than 25% of the total work. The [NAA verse reader](https://www.bible.com/pt/bible/1840/GEN.1.2.NAA) supplies the wording. Line breaks are normalized. “Inspirado em” identifies original retellings. The quotation checks apply to the complete multilingual game. Recheck the proportions before releasing a separate edition.

The two [journeys](src/books/bible.ts) use different words and layouts. Their [staged boards](scripts/bible-boards.mjs) share a shortest-path curve, including pauses after harder puzzles. Several levels let a word fit on either of two outlines. Level 32 has three outlines and six finishes. Levels 30, 37 and 45 require temporarily setting a word aside. Level 47 uses eight pieces, and both finales accept multiple solutions.

**O varal** is an original eight-puzzle poem about folding laundry with a grandmother. Accents count as part of the letter on the board.

### Adding a collection

1. Add a `Book` to [the catalog](src/books/catalog.ts). Give it a stable ID for links and saves. Select `en` or `pt-BR`, a category, a sky from 0 through 5, and an optional illustration. Use the same number of levels per chapter within a collection.
2. Write each line in its own language and choose the pieces. Each uppercase piece must appear once in the line. The optional fourth field gives a source passage. Keep the order of published pages stable to preserve progress.
3. Use the shared eight-step introduction or supply a chapter’s `progression`. A number borrows a story level’s move count, opening choices, split, and number of solutions. A custom step can request specific `moves`, `forks`, `solutions`, and `subtle` counts. For instance, `{ moves: 4, forks: 3, solutions: 2 }` asks for four moves, about three words with competing slots, and two ways to finish. The automatic split search uses two pairs. For a larger split, supply `split: true` and an `outline` with one coordinate per word in the same format as [the story layouts](src/game/layouts.ts). The compiler deals the spare pieces.
4. Run `npm run books` and review the report. The [compiler](scripts/generate-books.mjs) searches the new words for crossings and scores their decision graphs. It checks move and solution counts, allows one fork of variation, and verifies that hints finish the puzzle. Change the word choices if a layout fails. The search runs offline and writes [the deals](src/books/deals.json).
5. Run `npm test`, then `npm run portable` and `npm run test:books`. Play the results before publishing. A graph cannot measure vocabulary, emotional impact or how quickly a player sees a crossing.

## A daily pilot

Open `/?daily` for The Blue Trail, a seven-puzzle experiment with a separate save. Opening the page selects the local weekday. During the pilot, the same seven puzzles repeat weekly and the menu makes all seven playable. The daily link pins a weekday (for example `/?daily=sat`) so a friend can try the same puzzle later. Hosting is still needed for cross-device links.

Every puzzle passes a word to the next one. On Monday and Saturday, two arrangements reveal different sentences. Either completes the day. Find both to switch between them in the journal. There are no timers or streaks.

## Make a puzzle

1. Open **Levels → Create**. Write a message and tap **Make puzzle**, or choose **Try an example**.
2. Use up to 110 characters and include at least two different words that share a letter. The editor picks up to six connected words. Tap the colored pieces to change the selection. Add a title if you like. Puzzle pieces use 2–8 letters from A–Z. Other text stays in the reveal.
3. Use **Arrange** to cycle through possible solutions. You can also drag the words or tap to turn them. Leave space between parallel words. Use the curved arrow to undo a layout change.
4. Choose a style. The editor checks that the pieces connect and that there’s room to deal them. **Play** tests a fresh deal without changing your story. Use **Editor** to return.
5. **Save** stores the puzzle in **My puzzles** on this device and browser. Tap its title to edit it and choose **Update** to save your changes. Drafts and test moves are temporary.
6. Choose **Copy link** or **Share** in the web editor or **My puzzles**. Anyone who opens the link starts playing immediately. They can replay it or make their own. Later edits won’t change a link you’ve already sent.

The part after `#play=` contains the message and puzzle layout. It’s encoded, readable by anyone with the link, and stays out of the web request. No database or account is needed. Use **My puzzles** to download a `.wordtide` backup or **Import & play** to open one. Older `.letterdrift` puzzles still work.

[Watch the editor, Linked Words, and Fog](previews/Studio.mp4)

## Develop

Use Node 24 and npm. Run `npm ci` and then `npm run dev` for the local game.

Links use the current web address, including the deployment path. A localhost link only works on the same device while the server runs. Once hosted, copy links from the public game. To point previews or the offline build to that same site, set `VITE_PUBLIC_GAME_URL` to its full URL before building. Without a site configured, the offline file offers export instead.

### Experiments

The story and the Levels menu stand on their own. Open `#currents` for twelve prototypes or `#mix/1` for a guided sequence through Drift, Confluence and Hinges. These save completion separately. The earlier story variations have their own save at `?variations`. The editor can still make Open Water, Star Map, Fog and Linked Words puzzles.

Run `npm run test:currents` to play the prototypes in Chrome. Run `npm run graphs` to verify every reachable prototype position and write the interactive exploration tool to `test-results/Currents.html`.

### Where to start

- [App.tsx](src/App.tsx) handles the game session, moves, hints and transitions.
- [Board.tsx](src/Board.tsx) renders the puzzle and handles input. [drag.ts](src/game/drag.ts) controls snapping and automatic turns.
- [Studio.tsx](src/Studio.tsx) is the editor. [composer.ts](src/game/composer.ts) arranges and validates designs, and [deal.ts](src/game/deal.ts) finds room for the starting pieces.
- [levels.ts](src/game/levels.ts) pairs each line with its board. [verses.ts](src/game/verses.ts) contains the story.
- [rules.ts](src/game/rules.ts) checks moves and wins. [water.ts](src/game/water.ts) finds joins and hints for Open Water and Star Map.
- [Refraction.tsx](src/Refraction.tsx) paints the backgrounds. [refractionGL.ts](src/refractionGL.ts) animates them.

### Commands

| Command                    | Result                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run lint`             | Runs Oxlint with warnings treated as errors.                                                                                         |
| `npm run format`           | Formats source and documentation with Oxfmt. Use `npm run format:check` to verify without writing.                                   |
| `npm run build`            | Type-checks the app and writes the static site to `dist/`.                                                                           |
| `npm run portable`         | Builds the site and regenerates the offline `Wordtide.html` with art, fonts, audio, and license notices embedded.                    |
| `npm test`                 | Checks level geometry, progression, reachability, rules, hint paths, guided gestures and free play deals.                            |
| `npm run test:game`        | Tests mouse, keyboard and touch with Google Chrome and an isolated production preview.                                               |
| `npm run test:discoveries` | Plays the authored story sequences by touch with hints off, including both orders of the first double turn.                          |
| `npm run test:drops`       | Exercises off-center grabs, turns, slight movement on release, overlapping hints, cancellation and rapid joins on the offline build. |
| `npm run test:share`       | Checks the solved board, PNG download, hidden letters, native sharing and direct advance in the portable game.                       |
| `npm run test:links`       | Checks sharing between isolated browser sessions, replay, manual copy, phone sharing and invalid links using the portable build.     |
| `npm run test:studio`      | Tests the editor, custom play, file round trips, Fog and Linked Words in offline Chrome.                                             |
| `npm run test:variations`  | Checks Open Water and Star Map with real drags, undo, hints, saves and reloads.                                                      |
| `npm run test:portable`    | Plays the offline build in Chrome using hints. Verifies every reveal, saved progress, journal chapters and free play.                |
| `npm run test:motion`      | Tests the offline build with normal and reduced motion, including interrupted resets, replay and level changes.                      |
| `npm run test:screens`     | Checks 23 display sizes from small phones through 4K. Add `-- --cut` to test the short story.                                        |
| `npm run test:daily`       | Checks the seven daily puzzles, both readings, the journal and links against the portable build.                                     |
| `npm run test:cut`         | Plays the short story by touch, tries an alternate solution in Same Train and checks save isolation.                                 |
| `npm run story:report`     | Compares the decisions and possible solutions in both versions of the story.                                                         |
| `npm run layouts`          | Rebuilds the fitted crosswords after editing puzzle words. Pass `-- --preview` to print the boards without saving.                   |

### Puzzle design

Edit `src/game/verses.ts` for the story and word choices. The generator searches for clean crossings, then arranges the loose words outside the outline. It writes `src/game/layouts.ts` using spreadsheet coordinates from A1 to I9. C3H starts at C3 and runs across. The `composed` entries in [generate-layouts.mjs](scripts/generate-layouts.mjs) pin down specific turns, crossings and story images. The same geometry checks apply to these and generated boards.

[story-graph.ts](scripts/story-graph.ts) looks at each puzzle in two ways. First it assigns pieces to slots, allowing each word to move once. If no route works, it lets a fitted word move aside. Tests check that the real board has room for the move. A turn and a drag to the same slot count as one decision. The report counts loose words with multiple opening destinations under `forks`. The `shared` column counts how many of those words can start on different outlines. The `subtle` column counts wrong openings that leave every remaining loose word at least one legal destination.

The second pass tries every legal move from a loose word into a slot and leaves fitted words untouched. In `npm run story:report`, `single` means there is a solution using only words with one legal destination. `safe` means every sequence of these loose-word placements succeeds, including choices between several slots. `revisit` means a fitted word has to move. `deadEnds` counts distinct positions with no further loose-word moves. `similar` names the last puzzle with the same tree of choices after ignoring word names and slot locations. Human playtesting is still needed to judge difficulty.

The design tests preserve specific moments. At the beach two words already agree where they meet, yet a third word proves they’re reversed. At breakfast a pair of crossings together identifies a word that either crossing alone leaves ambiguous. The opening crossword fits inside the finale.

In the optional variations, Star Maps use the original crossings as their targets. Open Water accepts any connected arrangement with legal crossings. The solver in `src/game/water.ts` builds possible crosswords from shared letters and tries to keep the player's existing joins.

Every slot in a silhouette is a real word space. An exact filling wins even when the level contains two separate outlines. Open Water and Star Map still require a single connected crossword. Hints consider all valid assignments of equal-length words. If a move is blocked, a hint can set one word aside without undoing the whole board.

### Light and artwork

The menu uses original SVG chapter illustrations and previews derived from the puzzle geometry. During play, two painted layers of prisms move independently. They slide apart as each puzzle opens, settling in a new position. Chapter changes dissolve between paintings. A WebGL fragment shader bends them as waves pass from a matching letter. On devices without accelerated WebGL the game moves the layers with the browser compositor and draws a soft wave over them.

Each fit sends a few stars out from the join. The last one reveals a night sky over the water. The sun moves across the inlet over the eight puzzles in each chapter. With background motion turned off or reduced motion enabled, the finished scene appears as a still illustration.
