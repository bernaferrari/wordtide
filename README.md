# Wordtide

Wordtide is a free React and TypeScript word game with 48 puzzles in six chapters. Open **Wordtide.html** in a browser to play offline. The game stores progress on this device in the current browser. Switching browsers or moving the offline file can start a separate save.

## Play

Drag a letter onto a matching letter in another word. If the words run in the same direction, the one you hold turns to fit when there is enough space. Tap any letter to turn its word around that point.

- Connect all the words in one crossword inside the outline. For the first two puzzles, drag the loose words into the fitted shape. After that, you can use any solution that fits the board.
- Anchors hold words still. Rocks block tiles. Cover every pearl with a letter.
- Guided play highlights a pair for the first three puzzles. Change it in Levels or How to play. Hint previews one move, and Place makes that move.
- Levels lets you jump between chapters. Open Journal there to read your collected lines.
- Tab chooses a word. Use the arrow keys to move, Enter to turn, Z to undo, H to preview or apply a hint, and Escape to cancel.

## Develop

Use Node 24 and npm. Run `npm ci` and then `npm run dev` for the local game.

| Command | Result |
| --- | --- |
| `npm run build` | Type-checks the app and writes the static site to `dist/`. |
| `npm run portable` | Builds the site and regenerates the offline `Wordtide.html` with art, fonts, audio, and license notices embedded. |
| `npm test` | Checks level layouts, reachability, rules, hint paths, and guided gestures. |
| `npm run test:game` | Runs Playwright against an isolated production preview using installed Google Chrome, with mouse, keyboard, and emulated touch input. |

Puzzles live in `src/game/levels.ts`. The grid runs from A1 in the upper left to I9 in the lower right. For example, C3H starts at C3 and runs across. A stored solution gives the hint system a fallback. The win condition in `src/game/rules.ts` accepts any legal connected layout covering the pearls.
