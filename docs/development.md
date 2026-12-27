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

Open the URL printed by Vite. To try a different mode, append one of these suffixes to the base URL or to the path of the standalone HTML file.

| Suffix                   | Opens                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `?cut`                   | The director’s cut, 12 puzzles across three chapters                                                                |
| `?book=genesis`          | In the Beginning, CSB                                                                                               |
| `?book=genesis-pt`       | No princípio, NAA                                                                                                   |
| `?book=varal`            | O varal, an original poem in Brazilian Portuguese                                                                   |
| `?daily` or `?daily=sat` | Today’s puzzle or a fixed puzzle. `?daily=sat` opens the first story’s Saturday and `?daily=8-mon` opens Night Bus. |
| `?variations`            | Story boards with experimental rules and separate saves                                                             |
| `#currents` or `#mix/1`  | Twelve prototypes, or a guided path through Drift, Confluence, and Hinges                                           |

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

## Browser tests

Build the offline file first with `npm run portable`. Most browser suites use Google Chrome through Playwright. The collection suite uses Playwright’s Chromium by default. Install it with `npx playwright install chromium` or run `PLAYWRIGHT_CHANNEL=chrome npm run test:books` with Chrome installed.

| Command                    | Coverage                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `npm run test:portable`    | Offline story, alternate readings, journal, free play, and reload                   |
| `npm run test:books`       | Collections, quote reveals, interrupted transitions, journal, and save upgrades     |
| `npm run test:game`        | Mouse, keyboard, and touch on an isolated production preview                        |
| `npm run test:hints`       | Staged clues, crossing previews, keyboard play, saved boards and both languages     |
| `npm run test:endings`     | Six chapter illustrations, normal and reduced motion, and phone and desktop layouts |
| `npm run test:discoveries` | Authored story sequences by touch with hints off                                    |
| `npm run test:frames`      | React commits during a drag, 120 Hz input simulation, and same-frame release        |
| `npm run test:drops`       | Off-center grabs, turns, release movement, cancellation, and rapid joins            |
| `npm run test:motion`      | Normal and reduced motion, interrupted resets, replay, and level changes            |
| `npm run test:screens`     | Phone through 4K layouts. Add `-- --cut` for the short story.                       |
| `npm run test:studio`      | Editor, custom play, file round trips, Fog, and Linked Words                        |
| `npm run test:links`       | Shared puzzles across sessions, manual copy, phone sharing, and invalid links       |
| `npm run test:share`       | Solution pictures, hidden letters, PNG download, and native sharing                 |
| `npm run test:daily`       | All 56 puzzles, alternate readings, date changes, archive, journal and pinned links |
| `npm run test:cut`         | Short story, alternate solution, and save isolation                                 |
| `npm run test:variations`  | Open Water and Star Map with real drags, undo, hints, and reload                    |
| `npm run test:currents`    | Drift, Confluence, Hinges, and their guided sequence                                |

### Drag performance

React sets up a grab and commits the result. Between those events, [drag.ts](../src/game/drag.ts) tracks each change of snap target, even if a player lifts before the next paint. [dragFrame.ts](../src/dragFrame.ts) schedules one update per display frame. [dragView.ts](../src/dragView.ts) writes the latest transform and updates highlights when the landing cell changes. A turn or reversal measures the moving letters so the next animation starts at the angle on screen.

Run `npm run test:frames` after rebuilding the offline game. The test counts React commits during real browser frames, then sends four pointer events per simulated 120 Hz frame. It checks that the grabbed letter follows the last sample within one CSS pixel. The reported time covers input handling and DOM writes. Measuring actual display cadence requires a high-refresh display.

## Light and artwork

The menu pairs SVG chapter illustrations with previews derived from puzzle geometry. Two painted layers slide apart as a board opens. A WebGL fragment shader bends them around a matching letter. Devices without accelerated WebGL use compositor movement and a soft wave.

The last join reveals a night sky over the water. The sun moves across the inlet over eight puzzles. Each chapter ends in a scene tied to the last line, from the answering light across the water to the paper boats beneath the lighthouse. Turning off background motion or enabling device-level reduced motion leaves a still illustration.

## Deploying to Vercel

The Vercel project `wordtide` follows the private GitHub repository `bernaferrari/wordtide`. Push to `main` to publish the production site. Push a feature branch to get a preview URL. Check the deployment status on the GitHub commit or in the [Vercel dashboard](https://vercel.com/bernaferraris-projects/wordtide).

[vercel.json](../vercel.json) runs `npm run build`, including TypeScript checks, and publishes only `dist/`. The downloadable offline edition is built separately with `npm run portable`.
