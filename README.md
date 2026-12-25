# Wordtide

Wordtide is a free React and TypeScript word game. A letter arrives from three summers in the future. Each of the 48 crosswords reveals one line of an original story.

Open **Wordtide.html** in a browser to play offline. The game saves progress on this device. Switching browsers, moving the offline file, or switching from the local server to the offline file can start a separate save.

## Play

- Fill the outline exactly. Each dot holds one letter. Where two words cross, their letters must match.
- Drag a word into place. Hold it to see spaces of the same length. Tap a letter to rotate around it, or drag that letter onto its match to turn automatically. You can set words aside anywhere on the board.
- An anchor holds a word in place. All other words can move, including ones that start inside the outline.
- Guided play highlights the first three puzzles by default. Change it in **Levels** or **How to play**. **Hint** previews a move, and **Place** makes it. Hints are unlimited.
- In **Levels**, swipe, use the arrows or select one of six dots to change chapters. The miniatures show the shapes of the actual puzzles. **Journal** collects each line as you solve it.
- Tab chooses a word. Arrow keys move it, Enter turns it, Z undoes a move, H previews or applies a hint, and Escape cancels.
- Turn off background motion under **How to play**. Device-level reduced motion also stops the moving light and disables transitions.

The previous edition's completion marks and preferences carry forward. The first two layouts are compatible. Later in-progress puzzles start fresh because their words and outlines changed.

## Develop

Use Node 24 and npm. Run `npm ci` and then `npm run dev` for the local game.

| Command | Result |
| --- | --- |
| `npm run build` | Type-checks the app and writes the static site to `dist/`. |
| `npm run portable` | Builds the site and regenerates the offline `Wordtide.html` with art, fonts, audio, and license notices embedded. |
| `npm test` | Checks level geometry, progression, reachability, rules, hint paths, and guided gestures. |
| `npm run test:game` | Tests mouse, keyboard and touch with Google Chrome and an isolated production preview. |
| `npm run test:portable` | Plays the entire offline build in Chrome using hints. Verifies every reveal, saved progress and journal chapter. |
| `npm run layouts` | Rebuilds the fitted crosswords after editing puzzle words. Pass `-- --preview` to print the boards without saving. |

### Puzzle design

Edit `src/game/verses.ts` for the story and word choices. The generator searches for clean crossings, then arranges the loose words outside the outline. It writes `src/game/layouts.ts` using spreadsheet coordinates from A1 to I9. C3H starts at C3 and runs across. Only the second tutorial deliberately leaves a loose word on a pivot point.

Every slot in a silhouette is a real word space. Any legal connected filling of that exact silhouette wins. Hints consider all valid assignments of equal-length words. If a move is blocked, a hint can set one word aside without undoing the whole board.

### Light and artwork

The menu uses original SVG chapter illustrations and previews derived from the puzzle geometry. During play, two painted layers of prisms move independently. A WebGL fragment shader bends them as waves pass from a matching letter. On devices without accelerated WebGL the game moves the layers with the browser compositor and draws a soft wave over them.
