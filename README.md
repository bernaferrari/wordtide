# Wordtide

A letter washes ashore in your handwriting. It’s dated three summers from now.

Fit whole words into a crossword to uncover the story, one line at a time. On four boards, swapping two words changes what happens next.

**[Play offline](#play-offline)** · [How to play](#how-to-play) · [Collections](#collections) · [Make a puzzle](#make-a-puzzle) · [Development](docs/development.md)

<p align="center">
  <img src="previews/First-Light.jpg" width="31%" alt="First Light, with TIDE and FOAM waiting to cross DRIFT">
  <img src="previews/First-Line.jpg" width="31%" alt="The three words settle into the first sentence above a boat at sunset">
  <img src="previews/Two-Tickets.jpg" width="31%" alt="Two Tickets, the second chapter, with eight puzzle shapes beneath a passing train">
</p>

## Play offline

Open [Wordtide.html](Wordtide.html) on GitHub, choose **Download raw file**, then open the saved file in a browser. The game is free. The puzzles, artwork, music, and readings are all in that one file.

Progress and custom puzzles live in your browser. Keep the file in the same place and use the same browser to resume. The development server has its own save.

## How to play

1. **Drag a word by any letter.** On the first board, slide the **D** in **TIDE** onto the **D** in **DRIFT**. Release when the word snaps into place.
2. **Tap to turn.** If a letter already lines up, it becomes the pivot. You can also drag a word back out and park it below the board. Only anchored words stay fixed.
3. **Fill every outline.** Each dot holds one letter. Words must agree wherever they cross. If two shapes share a pool of words, either might need the piece in your hand.

Every valid finish counts. Ten story puzzles have more than one solution. When you see **Find the other line**, try another arrangement. The **Journal** keeps both readings. Tap the sentence to switch between them.

<details>
<summary>Hints, navigation, sound, and keyboard controls</summary>

- **Hint** previews a move. **Place** makes it. Hints are unlimited. Guided play starts on for the first two puzzles.
- Tap the Wordtide icon or **Levels** to open the menu. Swipe sideways or use the arrows to browse chapters. A check marks a solved board.
- **Share** previews a picture of your solution. Turn off **Show letters** to keep the answer a surprise.
- Tap the speaker to mute. Open **How to play** to adjust music, effects, guided play, and background motion. The game respects the device’s reduced-motion setting.
- Use **Tab** to focus a word, **arrow keys** to move, and **Enter** to rotate. **Z** undoes a move, **H** previews or applies a hint, **Esc** cancels, and **?** opens help.

</details>

## Collections

Open **Levels → Collections**. Each collection has its own progress and journal. Finish one to unlock **Free play**, which deals its words again with new starting positions, orientations, and anchors.

| Collection       | Language            | Puzzles | What you'll uncover                                                   |
| ---------------- | ------------------- | ------: | --------------------------------------------------------------------- |
| Wordtide         | English             |      48 | A letter, two brothers, and a lost red kite                           |
| In the Beginning | English             |      48 | Six chapters from Creation to Emmaus, in the Christian Standard Bible |
| No princípio     | Português do Brasil |      48 | Da criação ao caminho de Emaús, na Nova Almeida Atualizada            |
| O varal          | Português do Brasil |       8 | Um poema sobre dobrar roupa com a avó                                 |

In the Bible collections, each puzzle reveals a verse or an exact excerpt. Tap its reference to read the full verse and a separate, original reflection. The words and boards differ between languages, but the two journeys share a difficulty curve.

**Short on time?** Append `?cut` to the game address for a 12-puzzle telling of the story. Try `?daily` for **The Blue Trail**, a seven-day pilot in which each puzzle passes a word to the next. It opens on your local weekday and repeats weekly. Both modes keep separate saves.

## Make a puzzle

Open **Levels → Create** in the original story. Try a message like _Meet me by the old oak tree._ Choose **Make puzzle**, tap the words you want to use, and try **Arrange** to see different crossings. **Play** tests the puzzle. **Save** keeps it in **My puzzles**.

- **Offline** — Download a `.wordtide` file from **My puzzles**. A friend can open it with **Import & play**. Try the included [Night sky puzzle](previews/Night-sky.wordtide).
- **On a hosted copy** — **Copy link** or **Share** gives a friend a playable snapshot. Anyone with the link can read the encoded message. Later edits won’t change a link you’ve sent.

## Run locally

Wordtide uses React, TypeScript, and Vite. With Node.js 24 and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the address Vite prints. Run `npm test` to check the puzzles, `npm run build` to create the static site, or `npm run portable` to rebuild the single-file game.

The [development guide](docs/development.md) covers [puzzle design](docs/development.md#puzzle-design), [adding a collection](docs/development.md#adding-a-collection), [browser tests](docs/development.md#browser-tests), and the React and TypeScript source.

## Scripture credits

The [verse text](src/books/scripture.json) is bundled for offline reading. Tap the info icon beside an open reference for its copyright notice.

- English uses the [Christian Standard Bible](https://read.csbible.com/) under [Holman’s electronic quotation terms](https://csbible.com/wp-content/uploads/2018/03/CSB_Pew_Bible_2nd_Printing.pdf#page=2). Scripture quotations marked CSB have been taken from the Christian Standard Bible®, Copyright © 2017 by Holman Bible Publishers. Used by permission. Christian Standard Bible® and CSB® are federally registered trademarks of Holman Bible Publishers.
- Portuguese uses [Nova Almeida Atualizada (NAA)](https://www.sbb.org.br/nova-almeida/o/a-nova-almeida-atualizada), © 2017 Sociedade Bíblica do Brasil. Todos os direitos reservados. [Electronic quotation terms](https://www.mundocristao.com.br/wp-content/uploads/2023/08/Biblia-365-NAA.pdf#page=4) cover up to 500 verses, exclude complete biblical books and require quotations to account for less than 25% of the total work. The [NAA verse reader](https://www.bible.com/pt/bible/1840/GEN.1.2.NAA) supplies the wording. Line breaks are normalized. The quotation checks apply to the complete multilingual game. Recheck the proportions before releasing a separate edition.
