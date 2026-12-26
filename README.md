# Letterdrift

Letterdrift is a free React and TypeScript word game. A letter arrives from three summers in the future. Each crossword reveals one line of an original story. After the last line, you can keep playing for as long as you like.

Open **Letterdrift.html** in a browser to play offline. The game saves progress on this device. Switching browsers, moving the offline file, or switching from the local server to the offline file can start a separate save.

## Play

- Fill the outline exactly. Each dot holds one letter. Where two words cross, their letters must match.
- **Open Water** starts at level 6. Connect all the words anywhere on the board. More than one crossword can work.
- **Star Map** starts at level 8. Cross matching letters on every gold star and connect all the words. A dark circle shows where a letter is waiting for a match. A filled gold circle marks a lit star.
- Grab a word by any letter. The spaces it can fit light up. Drag onto one and release when the word snaps into place. It turns to fit when the crossings match. You can pull away to set a word aside.
- Tap to rotate. If one letter is already lined up for a turn, tapping anywhere on the word uses it as the pivot.
- An anchor holds a word in place. All other words can move, including ones that start inside the outline.
- Guided play highlights the first three puzzles by default. Change it in **How to play**. **Hint** previews a move, and **Place** makes it. Hints are unlimited.
- In **Levels**, swipe, drag sideways, use the arrows or select a dot to change chapters. Horizontal trackpad gestures work too. Look for puzzle outlines, waves and constellations. A soft tint and check mark show which ones you've solved. An outline marks your current puzzle. **Journal** collects each line as you solve it.
- Finish the story to unlock **Free play**. Choose **Keep playing** after the last line or **Free play** in Levels. The game reshuffles the story puzzles with new starting positions, orientations and anchors. You can revisit a chapter and pick up your current remix later.
- Tab chooses a word. Arrow keys move it, Enter turns it, Z undoes a move, H previews or applies a hint, and Escape cancels.
- Use the speaker icon for one-tap mute. **How to play** has independent **Music** and **Effects** sliders. The game remembers the mix on this device.
- Turn off background motion under **How to play**. Device-level reduced motion also stops the moving light and disables transitions.

The previous edition's completion marks and preferences carry forward. The first two layouts are compatible. Later in-progress puzzles start fresh because their words and outlines changed.

## Develop

Use Node 24 and npm. Run `npm ci` and then `npm run dev` for the local game.

### Where to start

- [App.tsx](src/App.tsx) handles the game session, moves, hints and transitions.
- [Board.tsx](src/Board.tsx) renders the puzzle and handles input. [drag.ts](src/game/drag.ts) controls snapping and automatic turns.
- [levels.ts](src/game/levels.ts) picks the puzzle type for each level. [verses.ts](src/game/verses.ts) contains the story.
- [rules.ts](src/game/rules.ts) checks moves and wins. [water.ts](src/game/water.ts) finds joins and hints for Open Water and Star Map.
- [Refraction.tsx](src/Refraction.tsx) paints the backgrounds. [refractionGL.ts](src/refractionGL.ts) animates them.

### Commands

| Command                   | Result                                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run lint`            | Runs Oxlint with warnings treated as errors.                                                                                         |
| `npm run format`          | Formats source and documentation with Oxfmt. Use `npm run format:check` to verify without writing.                                   |
| `npm run build`           | Type-checks the app and writes the static site to `dist/`.                                                                           |
| `npm run portable`        | Builds the site and regenerates the offline `Letterdrift.html` with art, fonts, audio, and license notices embedded.                 |
| `npm test`                | Checks level geometry, progression, reachability, rules, hint paths, guided gestures and free play deals.                            |
| `npm run test:game`       | Tests mouse, keyboard and touch with Google Chrome and an isolated production preview.                                               |
| `npm run test:drops`      | Exercises off-center grabs, turns, slight movement on release, overlapping hints, cancellation and rapid joins on the offline build. |
| `npm run test:variations` | Checks the two new puzzle types with real drags, undo, hints, saves and reloads.                                                     |
| `npm run test:portable`   | Plays the offline build in Chrome using hints. Verifies every reveal, saved progress, journal chapters and free play.                |
| `npm run test:motion`     | Tests the offline build with normal and reduced motion, including interrupted resets, replay and level changes.                      |
| `npm run test:screens`    | Checks puzzle, help, chapter and story completion layouts from the smallest phones through 4K.                                       |
| `npm run layouts`         | Rebuilds the fitted crosswords after editing puzzle words. Pass `-- --preview` to print the boards without saving.                   |

### Puzzle design

Edit `src/game/verses.ts` for the story and word choices. The generator searches for clean crossings, then arranges the loose words outside the outline. It writes `src/game/layouts.ts` using spreadsheet coordinates from A1 to I9. C3H starts at C3 and runs across. Only the second tutorial deliberately leaves a loose word on a pivot point.

`src/game/levels.ts` selects the rules for each puzzle. Star Maps use the original crossings as their targets. Open Water accepts any connected arrangement with legal crossings. The solver in `src/game/water.ts` builds possible crosswords from shared letters and tries to keep the player's existing joins.

Every slot in a silhouette is a real word space. Any legal connected filling of that exact silhouette wins. Hints consider all valid assignments of equal-length words. If a move is blocked, a hint can set one word aside without undoing the whole board.

### Light and artwork

The menu uses original SVG chapter illustrations and previews derived from the puzzle geometry. During play, two painted layers of prisms move independently. They slide apart as each puzzle opens, settling in a new position. Chapter changes dissolve between paintings. A WebGL fragment shader bends them as waves pass from a matching letter. On devices without accelerated WebGL the game moves the layers with the browser compositor and draws a soft wave over them.

Each fit sends a few stars out from the join. The last one reveals a night sky over the water. The sun moves across the inlet over the eight puzzles in each chapter. With background motion turned off or reduced motion enabled, the finished scene appears as a still illustration.
