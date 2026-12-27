# Wordtide

A letter washes ashore in your handwriting. It’s dated three summers from now.

Fit whole words into a crossword to uncover the story, one line at a time. On nine boards, swapping two words changes the line you discover.

**[Play offline](#play-offline)** · [How to play](#how-to-play) · [Collections](#collections) · [Daily puzzle](#daily-puzzle) · [Make a puzzle](#make-a-puzzle) · [Development](docs/development.md)

<p align="center">
  <img src="previews/First-Light.jpg" width="31%" alt="First Light, with TIDE and FOAM waiting to cross DRIFT">
  <img src="previews/First-Line.jpg" width="31%" alt="The three words settle into the first sentence above a boat at sunset">
  <img src="previews/Two-Tickets.jpg" width="31%" alt="Two Tickets, the second chapter, with eight puzzle shapes beneath a passing train">
</p>

## Play offline

Open [Wordtide.html](Wordtide.html) on GitHub, choose **Download raw file**, then open the saved file in a browser. The game is free. The puzzles, artwork, music, and readings are all in that one file.

Progress and custom puzzles live in your browser. Keep the file in the same place and use the same browser to resume. The development server has its own save.

## How to play

1. **Drag a word by any letter.** Open spots that fit light up in the word’s color. On the first board, slide the **D** in **TIDE** onto the **D** in **DRIFT**. Release when the word snaps into place.
2. **Tap to turn.** If a letter already lines up, it becomes the pivot. You can also drag a word back out and park it below the board. Only anchored words stay fixed.
3. **Swap equal-length words.** Drag one onto the other to preview the exchange. Release to trade places if both words fit their new crossings. Undo returns both words in one step.
4. **Fill every outline.** Each dot holds one letter. Words must agree wherever they cross. If two shapes share a pool of words, either might need the piece in your hand.

Each chapter closes with [an illustrated scene](previews/One-Ring.png). Every valid finish counts. Eleven story puzzles have more than one solution. Choose **Find the other line** to lift just the two words that can trade places. Try them the other way around. The **Journal** keeps both readings. Tap the sentence to switch between them.

<details>
<summary>Hints, navigation, sound, and keyboard controls</summary>

- **Hint** asks a question about your board. **Highlight** points to the letters or the word to reconsider. **Preview** shows one move. Only **Place** or a tap on the dotted destination makes the move. Stop at any step and try your own idea.
- **Guided play** is on for the first two puzzles. In this mode, Hint goes straight to the preview. You can turn the guide on or off under **How to play**.
- Tap the Wordtide icon or **Levels** to open the menu. Swipe sideways or use the arrows to browse chapters. A check marks a solved board.
- **Share** previews a picture of your solution. Turn off **Show letters** to keep the answer a surprise.
- Tap the speaker to mute. Open **How to play** to adjust music, effects, guided play, and background motion. The game respects the device’s reduced-motion setting.
- Use **Tab** to focus a word, **arrow keys** to move, and **Enter** to rotate. **Z** undoes a move, **H** steps through a hint, **Shift + H** jumps to the preview, **Esc** cancels, and **?** opens help.

</details>

## Collections

Open **Levels → Collections**. Each collection has its own progress and journal. Finish one to unlock **Free play**, which deals its words again with new starting positions, orientations, and anchors.

| Collection       | Language            | Puzzles | What you'll uncover                                                   |
| ---------------- | ------------------- | ------: | --------------------------------------------------------------------- |
| Wordtide         | English             |      48 | A letter, two brothers, and a lost red kite                           |
| In the Beginning | English             |      48 | Six chapters from Creation to Emmaus, in the Christian Standard Bible |
| No princípio     | Português do Brasil |      48 | Da criação ao caminho de Emaús, na Nova Almeida Atualizada            |
| O varal          | Português do Brasil |       8 | Um poema sobre dobrar roupa com a avó                                 |

Look for a word that stays where you left it. On the next page, a different crossing might make you move it. Sometimes the first thing to try is the move you just undid.

In the Bible collections, each puzzle reveals a verse or an exact excerpt. Tap its reference to read the full verse and a separate, original reflection. Both languages follow the same difficulty curve. In one scene the sea opens into two banks. In another, a stone moves aside. Each chapter closes with its own illustration.

**Short on time?** Append `?cut` to the game address for a 12-puzzle telling of the story with its own save.

## Daily puzzle

Open **Levels → Daily puzzle** in Wordtide. Each Monday begins a short story. One word travels from each puzzle into the next. In _Pocket Time_, Gran keeps a spare hour in the hem of her coat. On Tuesday the coat catches on a nail.

The daily calendar runs offline using your local date. It cycles through eight stories and 56 boards. The [Daily archive](previews/Upstairs-Sea.png) lets you play the whole week, browse earlier weeks and read your collected lines in the **Journal**. Eleven days have a second reading.

Catching up? Choose **Next day** and watch a word from the sentence land on the new board. Finish all seven puzzles to **Read the week**. Opening a solved day shows your result, with an option to replay. Solved boards keep their checkmarks when the calendar repeats.

Daily share pictures hide the letters by default. On a hosted copy, a shared puzzle link always opens the same board, even if the recipient plays on a different day.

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
