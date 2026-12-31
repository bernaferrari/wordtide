# Developing Wordtide

[Back to the game](../README.md) · [Puzzle design](#puzzle-design) · [New collections](#adding-a-collection) · [Browser tests](#browser-tests)

Wordtide uses React and Vite. The app, puzzle generators, offline builder, and browser tests share a strict TypeScript configuration. All game logic runs in the browser. You can work on puzzles, run the solver, and build a playable game without a backend.

## Start a checkout

Use Node.js 24 and npm. If you have access to this private repository, clone it with the GitHub CLI or your usual Git client.

```sh
gh repo clone bernaferrari/wordtide
cd wordtide
npm ci
npm run dev
```

Open the URL printed by Vite to see the [40-puzzle journey](#journey). To try a different mode, append one of these suffixes to the base URL or to the path of the standalone HTML file.

| Suffix                       | Opens                                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `?curiosities`               | English word gallery. Add `&lang=pt` for the Portuguese set, or use `?curiosities=6` for the first reversal.                 |
| `?curiosities=letter`        | The collected story, with a line for each completed English puzzle                                                           |
| `?curiosities=36`            | Homecoming, the final five puzzles in Curiosities                                                                            |
| `?garden`                    | Local calendar. Add `&date=YYYY-MM-DD` to select an earlier day.                                                             |
| `?classic&create`            | Message puzzle composer                                                                                                      |
| `?voyage`                    | 480-stage campaign using the last topic and language played                                                                  |
| `?voyage&topic=city&lang=pt` | The same campaign with city words in Brazilian Portuguese. Other topics are `coast` and `forest`. Use `lang=en` for English. |
| `?cut`                       | The director’s cut, 12 puzzles across three chapters                                                                         |
| `?book=genesis`              | In the Beginning, CSB                                                                                                        |
| `?book=genesis-pt`           | No princípio, NAA                                                                                                            |
| `?book=varal`                | O varal, an original poem in Brazilian Portuguese                                                                            |
| `?daily` or `?daily=sat`     | Today’s puzzle or a fixed puzzle. `?daily=sat` opens the first story’s Saturday and `?daily=8-mon` opens Night Bus.          |
| `?variations`                | Story boards with experimental rules and separate saves                                                                      |
| `#currents` or `#mix/1`      | Twelve prototypes, or a guided path through Drift, Confluence, and Hinges                                                    |

## Two Shores

Use `?shores` for English or `?shores&lang=pt` for Brazilian Portuguese. Use `?shores=genesis` with either language for the first eight Creation readings. The original campaign is at `?classic`, and the earlier Still Water experiments are at `?still`. The book on the journey map opens the story selector at `?shores#book`.

### Echo

Open `?shores=echo` or `?shores=echo&lang=pt`. Each entry in [echoStory.ts](../src/shores/echoStory.ts) provides a title, a line of the story, a short instruction, the starting words, beam rows, two crossing words and an optional starting placement for the echoes. Each language can use different letters and geometry.

For example, `SAND0 TREE2 WAVE1` puts S, E and A on the upper beam. The trailing digit counts from zero. `[2]` reads row 2 from the left. `[1, -3]` reads row 1 from the left and row 3 from the right. All source words must reach both beams within six rows. One extra word creates a reserve beyond the light.

In `SHeLL` and `SeA`, the lowercase letters mark the shared E. With one beam the across word stays on the board. With two beams both words must have the same length. Use three or four letters per echo and three to five per source word. The optional final string `'01'` seats the first echo across and the second down. Use `'10'` to reverse them.

[echo.ts](../src/shores/echo.ts) derives the echoes from the current positions. Its solver tries both orientations and checks the required letters of each column together. It accepts any valid arrangement without a dictionary. Run `node scripts/check-echo.ts` to check the puzzles and opening moves, then `npm run portable` and `node scripts/check-echo-ui.ts` to test the offline game by touch.

The optional palindrome puzzle lives at `?shores=mirror` or `?shores=mirror&lang=pt` and has its own save. Its vertical word reads the same in either direction. The horizontal word forms a different word in reverse. After the solve, `readBack` reverses both beams and shifts the horizontal strip to keep its crossing with the palindrome. Run `node scripts/check-mirror-ui.ts` after the offline build to check the two readings.

### Six Words

Open `?shores=six` or `?shores=six&lang=pt`. In [six.ts](../src/shores/six.ts), each language supplies six everyday words and three scenes. Each scene gives a title, a line of the story, starting positions, solution positions and an optional anchor index. Keep the pieces in the same order throughout. Their indices determine their colors. Use every word at least once in the story.

The first scene starts with an anchor. The second splits the pool between two groups of three. For the finale, fill five slots with at least three matching crossings and leave the sixth word loose. The last gap should resist a direct placement. Check that exchanges lead to the finish. The hint logic relies on each puzzle having one solution.

Run `node scripts/check-shores.ts` to enumerate solutions and test hints. After `npm run portable`, run `node scripts/check-six-ui.ts` to play both editions by touch, including the final exchanges.

### Borrowed Light

Open `?shores=light` or `?shores=light&lang=pt`. [light.ts](../src/shores/light.ts) defines both editions. Each page supplies a line, pieces, solution and starting coordinates. An optional zero-based piece index fixes an anchor. A final flag replaces the outline with stars at the authored intersections.

For example, `TOWN WENt NINE` circles the T in WENT. All letters are visible in uppercase. A lowercase letter in the source marks a required crossing, and the crossing must match that letter. In the optional symbol view each distinct letter gets a different icon on that board. Switching views preserves legal moves.

For split boards, place the two groups of slots apart using the same coordinate system. Keep at least one length in common across the two halves. The first six pages each have one solution. The last two have open geometry, and the finale saves each discovery. Hints favor layouts the player has yet to find.

Run `node scripts/check-shores.ts` to check uniqueness, openings and replays. After `npm run portable`, run `node scripts/check-light-ui.ts` for a touch playthrough of both languages with whole words and a check of the optional symbol view.

### Author a page

[stories.ts](../src/shores/stories.ts) holds the lines and the words available to the player. A page can be as small as the following example.

```ts
{
  title: 'The Crossing',
  line: 'I took the first boat home. My brother took the last.',
  pieces: 'BOAT HOME BROTHER LAST',
  rule: 'crossing',
}
```

Pick a few distinct uppercase words from the sentence with shared letters. Use NFC text and one code unit per cell. Accents are significant. Translations can use different words, lengths and crossings. The current board supports left-to-right text and top-to-bottom columns. A new script with complex grapheme clusters or right-to-left layout would need rendering and input work.

[compile.ts](../src/shores/compile.ts) uses the editor's existing layout search and deal generator. The default eight-page sequence is below. Set a page's `rule` explicitly to reorder it or use `plain` for an ordinary crossword. If a passage already has a playable `Level`, supply it as `layout` to keep the original positions and rules. The `fromBook` adapter does this for existing collections and carries the verse reference through to the reading. It doesn't duplicate or rewrite the text.

| Rule       | What to look for                                                          |
| ---------- | ------------------------------------------------------------------------- |
| dawn       | A word that can host several crossings                                    |
| ebb        | A chain of three words, opened from one end                               |
| crossing   | Two linked words that start facing the right way                          |
| wings      | A linked pair that needs to turn to fit                                   |
| reflection | Two equal-length words in separate slots that cannot stay exchanged       |
| twilight   | Two interchangeable words first in the list, plus an `alternate` sentence |
| bridge     | Two branches joined by a third word                                       |
| home       | A linked pair whose outline opens the rest of the crossword               |

If the compiler cannot make the specified interaction, it reports the page title. Change the word selection, choose another rule or supply a prepared layout. Use a fresh story ID for a different work. Keep it stable across translations. Progress is separated by story and language. Bump the save version or migrate the saved coordinates if you redeal a published page.

[copy.ts](../src/shores/copy.ts) holds prompts. The shared board gets its English and Portuguese instructions from [books/copy.ts](../src/books/copy.ts) and [guide.ts](../src/game/guide.ts). The palette changes presentation without replacing the board. Prism uses the original Refraction background and shared piece styles. Ink uses CSS alone. Coast and Hills use a panorama. Themes can respond to progress and the reading selected by the player. No vocabulary or illustration mapping is required.

Run `node scripts/check-shores.ts` for opening moves and solver checks. Run `npm run portable` and `npm run test:shores` for the offline browser checks, or set `GAME_URL` to a running server's root URL.

## Source map

| Work on                                  | Start here                                                                                                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Game session, undo, saves                | [App.tsx](../src/App.tsx) and [progress.ts](../src/game/progress.ts)                                                                                           |
| Pointer input, snapping, automatic turns | [Board.tsx](../src/Board.tsx), [drag.ts](../src/game/drag.ts), and [dragView.ts](../src/dragView.ts)                                                           |
| Placement rules and hints                | [rules.ts](../src/game/rules.ts), [hints.ts](../src/game/hints.ts), [clues.ts](../src/game/clues.ts) and [water.ts](../src/game/water.ts)                      |
| Story, layouts, alternate readings       | [verses.ts](../src/game/verses.ts), [layouts.ts](../src/game/layouts.ts), and [levels.ts](../src/game/levels.ts)                                               |
| Collections and readings                 | [catalog.ts](../src/books/catalog.ts), [bible.ts](../src/books/bible.ts), [reflections.ts](../src/books/reflections.ts), and [Passage.tsx](../src/Passage.tsx) |
| Editor and deal generation               | [Studio.tsx](../src/Studio.tsx), [composer.ts](../src/game/composer.ts), and [deal.ts](../src/game/deal.ts)                                                    |
| Animated backgrounds                     | [Refraction.tsx](../src/Refraction.tsx) and [refractionGL.ts](../src/refractionGL.ts)                                                                          |
| Daily archive and pinned links           | [daily.ts](../src/game/daily.ts) and [LevelMenu.tsx](../src/LevelMenu.tsx)                                                                                     |
| Chapter endings                          | [VictorySky.tsx](../src/VictorySky.tsx) and [ChapterEnding.tsx](../src/ChapterEnding.tsx)                                                                      |

## Builds and checks

```sh
npm run lint
npm run format:check
npm test
npm run portable
```

Run `npm run typecheck` to check the app and scripts together. Both `npm test` and `npm run build` run this check. Node.js 24 executes the TypeScript scripts directly, so use explicit `.ts` extensions, type-only imports, and erasable types. Vite compiles the React components and the [interactive graph report](../scripts/graph-report.ts).

Oxlint treats warnings as errors. Use `npm run format` to apply Oxfmt. The main test suite covers placement rules, hints, input, free play, editor layouts, and collection integrity.

`npm run build` writes a static site to `dist/`. Use `npm run preview` to serve it locally. `npm run portable` also runs the [quotation checks](../scripts/check-quotations.ts) and [embeds](../scripts/standalone.ts) the assets and copyright notices in [Wordtide.html](../Wordtide.html). Regenerate and commit that file when the shipped game changes.

### Sharing puzzles

The editor takes up to 110 characters. Select two to six distinct words of two to eight letters each, using A–Z. The remaining text stays in the reveal. You can drag or rotate pieces, undo a change, and cycle through arrangements. The available styles are Classic, Fog, Linked Words, Star Map, and Open Water. Drafts and playtests are temporary until saved. **Import & play** also accepts older `.letterdrift` files.

[SharePuzzle.tsx](../src/SharePuzzle.tsx) uses the current HTTP(S) address, including the deployment path. A localhost link only works on the device serving the game. To direct a preview or offline build to a reachable hosted copy, set `VITE_PUBLIC_GAME_URL` to that copy’s full URL before building. Without that setting, the standalone file offers file export. Pushing the repository to GitHub does not host the game.

The [link format](../src/game/share.ts) stores the message and layout after `#play=`. The fragment stays out of the HTTP request. Anyone with the link can decode it, so keep private information out of puzzles.

## Puzzle design

The player learns one rule about crossings. The puzzle designer gets to decide when that rule will surprise them. A pair of words at the beach agrees at its crossing, but a third word proves the pair is reversed. At breakfast, two crossings together identify a word that either one leaves ambiguous. The opening crossword fits inside the finale. At the midpoint of a reconciliation, one word connects two separate groups. The simplicity of that move gives the next puzzle room to be difficult.

### Tuning Voyage

[The route](../src/voyage/route.ts) has six regions of ten postcards each. Eight stages make a postcard. The [generator](../scripts/generate-voyage.ts) uses a fixed seed and a shared plan for word lengths, board shape, anchors, linked pairs, and opening swaps. The last board on each postcard requires a decision even along an efficient solution. Later regions use more words of the same length and longer cycles of misplaced words.

1. Edit the [word lists](../scripts/vocabulary.ts) in topic order, English first and Brazilian Portuguese second. Use uppercase words in NFC form. A letter with an accent must match the same accent. Keep a broad selection of lengths from three through six. The [difficulty checks](../scripts/check-difficulty.ts) enforce minimum counts. Keep pack IDs stable for saves.
2. Run `npm run voyage` to regenerate [boards.json](../src/voyage/boards.json). The compiler fills the same outline six ways, checking legal placements and the number of possible endings. When revising published boards, version or migrate affected positions in [progress.ts](../src/game/progress.ts). Save completions by stage and unfinished coordinates by vocabulary.
3. Run `npm test`. The [difficulty estimate](../scripts/difficulty.ts) counts decisions, misleading fits, displaced words, legal swaps, and deduction rounds. The [Voyage checks](../scripts/check-voyage.ts) compare the underlying crossword on a 100-point scale. All six versions of a stage must be within eight points. Region means must stay within two points across vocabularies and rise by more than two for each vocabulary. The checks separately play each actual rule, follow hints, and verify an achievable move target. An efficient route can use a direct swap even when hints would set a word aside.
4. Keep [riddles](../src/voyage/riddles.ts), [titles](../src/voyage/titles.ts), and [stamp art](../src/voyage/StampArt.tsx) in postcard order. Each region’s [stamp puzzle](../src/voyage/orders.ts) uses the same clues and stamp IDs in both languages. The tests try every ordering and check that every clue matters. The [letters](../src/voyage/Letter.tsx) mention those pictures in solution order.
5. Build with `npm run portable` and run `npm run test:voyage`. For a quick browser pass use `GAME_URL=http://127.0.0.1:5173/ npm run test:voyage` on a running dev server.

The 8–12 hour design target assumes an average of 60–90 seconds of active play per stage across the full journey. The scores estimate puzzle complexity. They cannot predict how quickly a person reads a word, handles a drag, or sees a pattern. For playtests, compare time in **Map → Album** at each region boundary and ask which boards felt repetitive. The timer stays on the device, counts time on active boards, pauses in menus and hidden tabs, and stops after 90 seconds without input. Riddles and letters are extra.

### Change a story board

1. Edit the sentence and pieces in [verses.ts](../src/game/verses.ts). For a particular silhouette or opening position, see the `composed` entries in [generate-layouts.ts](../scripts/generate-layouts.ts).
2. Run `npm run layouts -- --preview` to print the boards without saving. The generator looks for clean crossings and room for the loose words. The [layout parser](../src/game/layout.ts) reads the same coordinates for the story, collections, and daily puzzles. Coordinates run from A1 to I9. For example, `C3H` means start at C3 and run across.
3. Run `npm run layouts` to regenerate [layouts.ts](../src/game/layouts.ts), then `npm run story:report` to compare decisions and solutions with the full story and the director’s cut.
4. Match the [opening question](../src/game/opening.ts) to the first useful move. If two arrangements tell different stories, register the exchanged words and second sentence in [levels.ts](../src/game/levels.ts). Give the replay a gentle prompt.
5. Run `npm test` and play the board. Check the tempting wrong move, recovery with a hint, and any alternate finish.

### Read the decision graph

[story-graph.ts](../scripts/story-graph.ts) tries assigning words to slots, then considers moving a fitted word aside when necessary. The tests check that the physical board has room for the move. A turn and a drag to the same slot are one placement. The graph measures single-word moves. Players can take a shortcut by swapping two equal-length words in one drag when both fit.

Six sequences connect the story boards. The links use ordinary turns, crossings and moves. For the first five, [check-levels.ts](../scripts/check-levels.ts) checks that the returning pieces start where the previous solution left them. [tones.ts](../src/game/tones.ts) keeps their colors stable without changing piece IDs in a save.

| Chapter       | Boards | What to watch for                                                                                                    |
| ------------- | ------ | -------------------------------------------------------------------------------------------------------------------- |
| The Letter    | 5–8    | KITE stays put as the outline moves. It crosses to the far side, where CALL appears.                                 |
| Two Tickets   | 12–14  | TRAIN loses its anchor. HANDS can take its place. MINE has to leave the smaller half.                                |
| In the Attic  | 20–22  | MAP closes a ring. Lifting it reveals the slot for RED.                                                              |
| No Wind       | 27–29  | SORRY turns back around the same O. SAY reaches its Y. STUCK joins two pairs.                                        |
| The Other End | 35–37  | The windows distinguish SEE from ONE. At the kitchen table either ending works.                                      |
| Return Post   | 46–48  | The two four-piece groups open into the seven-word letters from boards 5 and 10. Their boats launch the final board. |

[LastLetters.tsx](../src/LastLetters.tsx) takes the two messages directly from the story. [check-endings.ts](../scripts/check-endings.ts) checks the art, transitions and reduced-motion reading. For a second reading, [otherLine.ts](../src/game/otherLine.ts) keeps solved pieces in place and lifts the exchanged pair into the two rows below the board. Hints follow the missing reading. Either legal finish still counts.

Run `npm run story:report` for the campaign and director’s cut. Append `-- --books --daily` to include the other collections and the daily calendar. Each metric is a design aid. These measurements stay out of the game itself.

| Column                          | What to look for                                                                                                                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `decisions`, `moves`, `density` | Of the shortest solutions, take the fewest moves that require choosing among slots or lifting a seated word. Divide that count by the total moves on the path.                                  |
| `depth`                         | After a wrong opening, how many placements can it take before any loose word has nowhere to go? Includes the opening. Uses the quickest contradiction for each opening, then takes the maximum. |
| `recovery`                      | At the worst dead end, count the seated words that must move to reach the closest valid solution.                                                                                               |
| `rounds`, `forced`, `pairs`     | Passes of deduction, newly forced slots, and candidates eliminated by two spaces sharing a pair of possible words.                                                                              |
| `revisit`, `park`               | Must the player move a fitted word? Must they set one aside before the exchange works?                                                                                                          |
| `similar`, `echo`               | Earlier puzzle with matching decisions, or with similar lengths and crossing counts but different decisions.                                                                                    |

[deduction.ts](../scripts/deduction.ts) starts with word lengths, anchored words and compatible opening placements. Each round removes candidates using single choices, pairs and the possible letters of neighbors. [check-reasoning.ts](../scripts/check-reasoning.ts) verifies that the deductions preserve every compatible solution. It also follows hints after each legal first placement in the story, books and daily archive.

Use `npm run story:report -- --detail` to inspect the individual choices.

| Report column | Meaning                                                                             |
| ------------- | ----------------------------------------------------------------------------------- |
| `forks`       | Loose words with several legal opening destinations                                 |
| `shared`      | Words with opening destinations on different outlines                               |
| `subtle`      | Wrong openings that still leave every remaining loose word at least one destination |
| `solutions`   | Distinct valid arrangements, independent of move order                              |
| `single`      | A sequence of forced placements can solve the board                                 |
| `safe`        | Every sequence of legal loose-word placements succeeds                              |
| `revisit`     | A fitted word has to move                                                           |
| `deadEnds`    | Positions with no further loose-word move in the placement search                   |
| `similar`     | Last puzzle with matching decisions, including rearrangements when needed           |

A second search explores loose-word moves while keeping fitted words in place. This helps distinguish an easy board with many safe openings from one where a single premature placement forces a rethink. Playtesting still matters for vocabulary, sight lines, and how satisfying a discovery feels.

For the prototypes, `npm run test:graphs` verifies reachability and hints. Run `npm run graphs` to also write an interactive explorer to `test-results/Currents.html`.

### Playtest the discoveries

Start with a fresh browser profile and the offline build. Let a new player play through the first chapter without coaching. Watch what they try before explaining anything. At the end, ask which moment they remember, where they felt stuck and what they would try next.

- Did dragging TIDE teach the first crossing? Did the player turn CALL on purpose?
- At Postmark, did they realize a fitted word can move? If they asked for help, which step of the hint was enough?
- At Missing, did either reading feel complete? Could they discover the second without being told exactly what to swap?
- After One Ring, did they want another chapter? Can they return to a line in the journal?

In a second session, compare the quiet single move of An Answer with the exchange in Eleven Fifty. Record where the player hesitated and why. A missed drag and a difficult deduction need different fixes. Wordtide stores no playtest telemetry.

### Add a daily story

Append a title and seven consecutive boards to [daily.ts](../src/game/daily.ts), starting with Monday. Choose a sky and illustration in [weekArt](../src/ChapterArt.tsx). Carry at least one piece forward each day. When a player chooses **Next day**, [motion.ts](../src/motion.ts) keeps the shared word visible as it moves to the new board. Give at least one board a second line by exchanging its first two pieces. Keep existing IDs in order so pinned links and journal entries still refer to the same boards. Run `npm run test:daily` after rebuilding the portable file.

The first Monday is December 21, 2026. The calendar converts the player’s local year, month and day into a day number before wrapping through the collection. A link such as `?daily=2-tue` selects a board directly. The archive lists the current week and seven prior weeks. The daily save is independent of story progress and shares sound, motion and guide preferences.

## Adding a collection

1. Register a `Book` in [catalog.ts](../src/books/catalog.ts). Choose a stable ID for links and saves, language (`en` or `pt-BR`), category, and title. Give each chapter a sky from 0 through 5 and an optional illustration. Use the same number of pages per chapter.
2. Each page starts with a title, reveal text, and space-separated uppercase pieces. Every piece must appear exactly once in the line. The optional remaining fields hold a reference, full verse, and separate reflection. See [bible.ts](../src/books/bible.ts) for deriving contiguous excerpts from a local translation.
3. Use the shared eight-step introduction or set a chapter’s `progression`. A number borrows a story puzzle’s profile. A step such as `{ moves: 4, forks: 3, solutions: 2 }` requests four moves, roughly three pieces with competing destinations, and two finishes. For a split larger than two pairs, give the step `split: true` and an `outline` with one coordinate per piece.
4. Run `npm run books`. The [compiler](../scripts/generate-books.ts) scores layouts, checks moves and solutions, and verifies hint paths before writing [deals.json](../src/books/deals.json). For automatically generated layouts it allows one fork of variation. If the search fails, try different words.
5. Keep published page order stable. If a revision changes pieces or positions, update [bookRevisions](../src/game/progress.ts) so returning players keep their journal and compatible boards. Run `npm test`, `npm run portable`, and `npm run test:books`.

The [Bible boards](../scripts/bible-boards.ts) have independently authored layouts with the same minimum move counts in both languages. Level 32 has three outlines and six solutions. On levels 30, 37, and 45, the single-word route requires setting a word aside. Level 47 uses eight pieces, and both finales accept multiple solutions. Review the [scripture credits](../README.md#scripture-credits) and quotation checks whenever changing the text or distributing a subset of the game.

## Journey

[Journey](../src/gallery/journey.ts) groups 35 word studies and five Homecoming puzzles into eight chapters. Each chapter has a palette, an illustration and a five-letter word made from the initials of its reward lines. Preserve the order when editing the story. The chapter map and letter read the same completion marks. The bookmark points to the last unfinished puzzle the player visited. A board with incompatible moves restarts without losing its completion mark.

In [words.ts](../src/gallery/words.ts), `sketch` takes a list of strips with zero-based x and y positions. A strip runs across by default. Use `'down'` for a column or a zero-based turning index for a bend. Separate two faces with a slash. The first face belongs to the authored solution. A two-sided strip starts on its second face unless its index is in `open`. Each lock is a strip index and a letter index. Use `tablet` for a word square. The Portuguese miniatures use `weave`, where the capital marks a pivot and the leading digit gives its position on the main word.

A legal placement fills a free path of matching length and agrees with every shared and pinned letter. The hint solver tries to finish the current arrangement before suggesting a correction. A night print transposes the paths, pins and folds. Daily puzzles and night prints store progress separately from the letter.

[Homecoming](../src/gallery/islands.ts) stores one arrangement for each miniature. Play uses only the relative positions of words inside each starting group. Matching perpendicular letters translate one group onto another. Every overlap must agree, and a short search checks that the remaining groups can still join. The final puzzle also requires equal group sizes and two simultaneous crossings on the last move. Each undo snapshot stores the ordered letter pairs, which replay through the same rules on load.

Run `npm test` for the word checks, calendar rotation and every reachable Homecoming path. Run `npm run portable` and then `npm run test:journey` and `npm run test:gallery` for the offline Chrome tests. Set `GAME_URL` to the development server to exercise that build instead.

## Browser tests

Build the offline file first with `npm run portable`. Most browser suites use Google Chrome through Playwright. The collection suite uses Playwright’s Chromium by default. Install it with `npx playwright install chromium` or run `PLAYWRIGHT_CHANNEL=chrome npm run test:books` with Chrome installed.

| Command                    | Coverage                                                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `npm run test:journey`     | All 40 puzzles played in sequence by touch without hints, including the final letter and reload                       |
| `npm run test:gallery`     | Flips, nesting, group joins, rewind, garden, message composer and posters                                             |
| `npm run test:portable`    | Offline story, alternate readings, journal, free play, and reload                                                     |
| `npm run test:voyage`      | First postcard, swaps and reset, switching vocabularies, late rules, final stamp puzzle, saved letter and story bonus |
| `npm run test:books`       | Collections, quote reveals, interrupted transitions, journal, and save upgrades                                       |
| `npm run test:game`        | Mouse, keyboard, and touch on an isolated production preview                                                          |
| `npm run test:hints`       | Staged clues, crossing previews, keyboard play, saved boards and both languages                                       |
| `npm run test:endings`     | Six chapter illustrations, normal and reduced motion, and phone and desktop layouts                                   |
| `npm run test:discoveries` | Authored story sequences by touch with hints off                                                                      |
| `npm run test:frames`      | React commits during a drag, 120 Hz input simulation, and same-frame release                                          |
| `npm run test:drops`       | Off-center grabs, turns, release movement, cancellation, and rapid joins                                              |
| `npm run test:motion`      | Normal and reduced motion, interrupted resets, replay, and level changes                                              |
| `npm run test:screens`     | Phone through 4K layouts. Add `-- --cut` for the short story.                                                         |
| `npm run test:studio`      | Editor, custom play, file round trips, Fog, and Linked Words                                                          |
| `npm run test:links`       | Shared puzzles across sessions, manual copy, phone sharing, and invalid links                                         |
| `npm run test:share`       | Solution pictures, hidden letters, PNG download, and native sharing                                                   |
| `npm run test:daily`       | All 56 puzzles, alternate readings, date changes, archive, journal and pinned links                                   |
| `npm run test:cut`         | Short story, alternate solution, and save isolation                                                                   |
| `npm run test:variations`  | Open Water and Star Map with real drags, undo, hints, and reload                                                      |
| `npm run test:currents`    | Drift, Confluence, Hinges, and their guided sequence                                                                  |

### Drag performance

React sets up a grab and commits the result. Between those events, [drag.ts](../src/game/drag.ts) tracks each change of snap target, even if a player lifts before the next paint. [dragFrame.ts](../src/dragFrame.ts) schedules one update per display frame. [dragView.ts](../src/dragView.ts) writes the latest transform and updates highlights when the landing cell changes. A turn or reversal measures the moving letters so the next animation starts at the angle on screen.

Run `npm run test:frames` after rebuilding the offline game. The test counts React commits during real browser frames, then sends four pointer events per simulated 120 Hz frame. It checks that the grabbed letter follows the last sample within one CSS pixel. The reported time covers input handling and DOM writes. Measuring actual display cadence requires a high-refresh display.

## Light and artwork

The menu pairs SVG chapter illustrations with previews derived from puzzle geometry. Two painted layers slide apart as a board opens. A WebGL fragment shader bends them around a matching letter. Devices without accelerated WebGL use compositor movement and a soft wave.

The last join reveals a night sky over the water. The sun moves across the inlet over eight puzzles. Each chapter ends in a scene tied to the last line, from the answering light across the water to the paper boats beneath the lighthouse. Turning off background motion or enabling device-level reduced motion leaves a still illustration.

## Deploying to Vercel

The Vercel project `wordtide` follows the private GitHub repository `bernaferrari/wordtide`. Push to `main` to publish the production site. Push a feature branch to get a preview URL. Check the deployment status on the GitHub commit or in the [Vercel dashboard](https://vercel.com/bernaferraris-projects/wordtide).

[vercel.json](../vercel.json) runs `npm run build`, including TypeScript checks, and publishes only `dist/`. The downloadable offline edition is built separately with `npm run portable`.
