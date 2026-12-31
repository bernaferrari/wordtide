import type { SavedProgress } from '../src/game/progress.ts'
import { readSave, buttons } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { books } from '../src/books/catalog.ts'
import { bookOpening } from '../src/books/opening.ts'
import { bookLevels } from '../src/books/index.ts'

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    offline: true,
  })
  const errors: string[] = []
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push(request.url())
  })
  page.on('pageerror', e => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.setDefaultTimeout(30000)
  const btn = buttons(page)
  const shot = async (name: string) => {
    if (process.argv.includes('--preview'))
      await page.screenshot({ path: 'test-results/book-' + name + '.jpg', quality: 92 })
  }
  const menu = async () => {
    await page.locator('.brand').tap()
    await page.locator('.library').waitFor()
  }
  const shelf = async () => {
    await menu()
    assert.equal(await page.locator('.library-actions .voyage-link').getAttribute('href'), '?voyage')
    await btn(/^(Collections|Coleções)$/).tap()
    await page.locator('.collection-list').waitFor()
    await page.locator('.collections a[href="?voyage"]').waitFor()
  }
  const url = new URL('../Wordtide.html', import.meta.url)
  await page.goto(url.href + '?classic')
  await btn('Mute sound').tap()
  await shelf()
  await shot('shelf')
  for (const book of books) {
    const pt = book.language === 'pt-BR'
    const levels = bookLevels(book)
    const turns: Record<number, string[]> = pt
      ? { 2: ['LUZ'], 3: ['MANHÃ'], 42: ['PEDRA'] }
      : { 2: ['LIGHT'], 3: ['DAY'], 42: ['AWAY', 'STONE'] }
    await page.locator('a[href="?book=' + book.id + '"]').tap()
    await page.waitForURL(url.href + '?book=' + book.id)
    assert.equal(await page.locator('html').getAttribute('lang'), book.language)
    await btn(pt ? 'Ativar som' : 'Turn on sound').waitFor()
    await shot(book.id + '-play')
    await menu()
    const voyage = pt ? '?voyage&lang=pt' : '?voyage'
    const voyageLink = page.locator('.library-actions .voyage-link')
    assert.equal(await voyageLink.getAttribute('href'), voyage)
    assert.equal(await voyageLink.innerText(), pt ? 'Viagem' : 'Voyage')
    assert.equal(await page.locator('[data-solved]').count(), 0)
    await shot(book.id + '-menu')
    await page.setViewportSize({ width: 320, height: 568 })
    for (const [index, chapter] of book.chapters.entries()) {
      if (index) await page.keyboard.press('ArrowRight')
      await page.getByRole('heading', { name: chapter.title, exact: true }).waitFor()
      await shot(book.id + '-chapter-' + index)
      // The panorama extends beyond the viewport by design. Measure the
      // interactive content and text, including any clipped level labels.
      const clipped = await page
        .locator('.levels button, .levels h2, .level-label, .library-actions a')
        .evaluateAll(items =>
          items
            .filter(item => {
              const box = item.getBoundingClientRect()
              return (
                box.x < -1 ||
                box.y < -1 ||
                box.right > innerWidth + 1 ||
                box.bottom > innerHeight + 1 ||
                item.scrollWidth > item.clientWidth + 1
              )
            })
            .map(item => item.textContent),
        )
      assert.deepEqual(clipped, [], book.title)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await btn(pt ? 'Fechar' : 'Close').tap()
    for (const [i, level] of levels.entries()) {
      await page.getByRole('heading', { name: level.title, exact: true }).waitFor()
      const guidance = page.locator('.guidance')
      assert(!/TIDE/.test(await guidance.innerText()))
      if (level.scripture && i >= 2 && bookOpening[level.title]) {
        await page.keyboard.press('h')
        assert.equal(await guidance.textContent(), bookOpening[level.title])
        await page.keyboard.press('Escape')
      }
      // Tap away from the pivot. These scenes should turn into place
      // without needing a particular grip, a hint or a second try.
      if (level.scripture) {
        for (const word of turns[i + 1] ?? []) {
          const index = level.words.indexOf(word)
          await page
            .locator('[data-word="' + word + '"] .tile')
            .nth(1)
            .tap()
          const saved = await page.evaluate(readSave, 'wordtide.book.' + book.id + '.1')
          assert.deepEqual(saved.games[i].board[index], level.solution[index], level.title)
        }
      }
      for (let m = 0; m <= level.words.length; m++) {
        await page.keyboard.press('Shift+h')
        await btn(pt ? /^Colocar .+ aqui$/ : /^Place .+ here$/).waitFor()
        await page.keyboard.press('h')
        if (await page.locator('.board-shell.solved').count()) break
      }
      const win = page.locator('dialog.win')
      await win.waitFor()
      if ((i + 1) % 8 === 0) {
        const subject = book.chapters[Math.floor(i / 8)].subject
        assert.equal(await page.locator('[data-passage-ending]').getAttribute('data-passage-ending'), subject)
        await shot(book.id + '-ending-' + (i + 1))
      }
      assert.equal(await win.locator('.poem').getAttribute('aria-label'), level.line)
      assert.deepEqual(
        (await win.locator('[data-reveal] em').allTextContents()).join('').toUpperCase().split('').sort(),
        level.words.join('').split('').sort(),
      )
      if (level.scripture) {
        const summary = win.locator('.passage .reference')
        assert.equal(await summary.textContent(), level.passage + (pt ? ' · NAA' : ' · CSB'))
        assert.equal(await summary.getAttribute('aria-expanded'), 'false')
        assert(level.scripture.includes(level.line))
        await summary.tap()
        assert.equal(await summary.getAttribute('aria-expanded'), 'true')
        assert(await win.locator('.poem').isHidden())
        assert.equal(await win.locator('.reflection').textContent(), level.reflection)
        const verse = win.locator('blockquote')
        assert.equal(await verse.textContent(), level.scripture)
        const credit = win.locator('.translation')
        assert(
          (await credit.getAttribute('aria-label'))?.includes(
            pt ? 'Nova Almeida Atualizada' : 'Christian Standard Bible',
          ),
        )
        if (i === 0) {
          await credit.tap()
          const notice = win.locator('.notice > div')
          assert(await notice.isVisible())
          assert((await notice.textContent())?.includes(pt ? 'Sociedade Bíblica do Brasil' : 'Holman Bible Publishers'))
          await credit.tap()
        }
        assert(await verse.isVisible())
        if ([8, 31, 38, 47].includes(i)) await shot(book.id + '-verse-' + i)
        await summary.tap()
        assert(await verse.isHidden())
        assert(await win.locator('.poem').isVisible())
        if (i === 0) {
          // Interrupt an in-progress turn. Resizing must resume from the
          // current frame rather than jumping to either endpoint.
          await page.emulateMedia({ reducedMotion: 'no-preference' })
          const frames = await summary.evaluate(async button => {
            const body = button.closest('.passage')?.querySelector('.passage-body')
            if (!(button instanceof HTMLButtonElement) || !body) throw Error('Missing passage switch')
            button.click()
            await new Promise(requestAnimationFrame)
            const turn = body.getAnimations()[0]
            turn.pause()
            turn.currentTime = 90
            const middle = body.getBoundingClientRect().height
            button.click()
            await Promise.resolve()
            const reverse = body.getAnimations()[0]
            if (!(reverse.effect instanceof KeyframeEffect)) throw Error('Missing resize animation')
            const from = parseFloat(String(reverse.effect.getKeyframes()[0].height))
            await reverse.finished
            return { middle, from }
          })
          assert(Math.abs(frames.from - frames.middle) < 1)
          assert.equal(await summary.getAttribute('aria-expanded'), 'false')
          assert(await win.locator('.poem').isVisible())
          await page.emulateMedia({ reducedMotion: 'reduce' })
        }
      }
      if (i === 1 || i === levels.length - 1) await shot(book.id + '-' + i)
      if (i + 1 < levels.length) await win.locator('.primary').tap()
    }
    assert.equal(await page.locator('.win .voyage-link').getAttribute('href'), voyage)
    await btn(pt ? 'Reler' : 'Read again').tap()
    await page.locator('.journal').waitFor()
    assert.equal(await page.locator('.journal p').count(), book.chapters[0].pages.length)
    await shot(book.id + '-read')
    if (levels[0].scripture) {
      for (const [index, chapter] of book.chapters.entries()) {
        if (index) await page.keyboard.press('ArrowRight')
        const entries = page.locator('.journal .passage')
        assert.equal(await entries.count(), chapter.pages.length)
        await entries.first().locator('.reference').tap()
        assert.equal(await entries.first().locator('blockquote').textContent(), chapter.pages[0][4])
      }
    }
    await btn(pt ? 'Jogo livre' : 'Free play').tap()
    await page.reload()
    await menu()
    assert.equal(await page.locator('[data-solved]').count(), book.chapters.at(-1)!.pages.length)
    await btn(pt ? 'Coleções' : 'Collections').tap()
    await page.locator('.collections a[href="' + voyage + '"]').waitFor()
    console.log('Completed', book.title)
  }
  await page.locator('.collection').filter({ hasText: 'Wordtide' }).tap()
  await page.waitForURL(url.href + '?classic')
  await menu()
  assert.equal(await page.locator('[data-solved]').count(), 0)
  // Upgrade a completed eight-puzzle collection with an active free-play save.
  // Slot 8 now belongs to the first puzzle in the next chapter.
  for (const book of books.filter(b => b.chapters.length > 1)) {
    const levels = bookLevels(book)
    const key = 'wordtide.book.' + book.id + '.1'
    // Upgrade the original 48-level books and the more recent Portuguese
    // edition. Keep the journal and undo history for unaffected boards.
    const pt = book.id === 'genesis-pt'
    const previous = pt ? '.48.5' : '.48.4'
    const earlierEditions = pt ? ['.48.4', '.48.3', '.48.2', '.48'] : ['.48.3', '.48.2', '.48']
    for (const suffix of [previous, ...earlierEditions]) {
      await page.evaluate(
        ({ key, id, suffix }) => {
          const saved: SavedProgress = JSON.parse(localStorage.getItem(key)!)
          saved.edition = id + suffix
          saved.current = 15
          localStorage.setItem(key, JSON.stringify(saved))
        },
        { key, id: book.id, suffix },
      )
      if (page.url() === url.href + '?book=' + book.id) await page.reload()
      else await page.goto(url.href + '?book=' + book.id)
      await page.getByRole('heading', { name: levels[15].title, exact: true }).waitFor()
      await menu()
      const upgraded = await page.evaluate(readSave, key)
      assert.deepEqual(
        upgraded.solved,
        Array.from({ length: 48 }, (_, i) => i),
      )
      assert.equal(upgraded.edition, book.id + (pt ? '.48.6' : '.48.5'))
      assert(upgraded.games[pt ? 0 : 39].history.length)
      assert(!upgraded.games[48])
      for (const number of [8, 9, 19, 22, 24, 25, 27, 33, 38, 46]) assert(!upgraded.games[number - 1])
      if (suffix === previous) {
        // Puzzle 16 was left untouched in both languages. Keep its
        // actual moves, not only the check mark in the journal.
        assert(upgraded.games[15].history.length)
        assert(upgraded.games[42].history.length)
        assert(!upgraded.games[pt ? 47 : 41])
        continue
      }
      assert(!upgraded.games[1])
      assert(!upgraded.games[14])
      assert(!upgraded.games[42])
      const priorPromise = book.id === 'genesis-pt' ? ['.48.4', '.48.3'] : ['.48.3', '.48.2']
      assert.equal(Boolean(upgraded.games[15]), priorPromise.includes(suffix))
    }
    await page.evaluate(
      ({ key, edition, board }) => {
        const saved: SavedProgress = JSON.parse(localStorage.getItem(key)!)
        const games = Object.fromEntries(Object.entries(saved.games).filter(([k]) => Number(k) < 8))
        games[8] = { board, history: [] }
        localStorage.setItem(
          key,
          JSON.stringify({ ...saved, games, edition, current: 8, solved: saved.solved.slice(0, 8) }),
        )
      },
      { key, edition: book.id, board: levels[8].solution },
    )
    await page.reload()
    await page.getByRole('heading', { name: levels[8].title, exact: true }).waitFor()
    await menu()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await page.locator('[data-solved]').count(), 8)
    const saved = await page.evaluate(readSave, key)
    assert(!saved.games[8])
    assert(!saved.games[7])
    if (book.id === 'genesis-pt') assert(saved.games[0].history.length)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
