import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { stops } from '../src/voyage/index.ts'
import { riddles } from '../src/voyage/riddles.ts'
import { orders } from '../src/voyage/orders.ts'
import { unsent } from '../src/game/unsent.ts'
import { story } from '../src/game/levels.ts'
import { buttons } from './browser.ts'

const url = process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.setDefaultTimeout(6500)
  const button = buttons(page)
  const hit = (name: string) => button(name).last().click()
  const dialog = page.locator('dialog[open]')
  const title = page.locator('h1')
  const words = () =>
    page.locator('.board .word').evaluateAll(els => els.map(e => e.getAttribute('data-word')).join(' '))
  async function solve() {
    for (let i = 0; i < 18; i++) {
      await page.keyboard.press('Shift+h')
      await page.keyboard.press('h')
      if (await page.locator('.board-shell.solved').count()) break
    }
    await page.locator('.win[open]').waitFor()
  }
  async function fits() {
    const bounds = await page.locator('.toolbar').boundingBox()
    assert(bounds && bounds.y + bounds.height <= page.viewportSize()!.height + 1, JSON.stringify(bounds))
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.goto(url + '?classic')
  await page.getByRole('link', { name: 'Voyage', exact: true }).click()
  await hit('Set sail')
  for (let i = 0; i < 8; i++) {
    assert.equal(await words(), stops[i].fills[0])
    await fits()
    if (i === 3) {
      const l = stops[i]
      const indices = l.start.flatMap((n, i) => (l.solution.includes(n) ? [i] : []))
      assert.equal(indices.length, 2)
      for (const j of indices) await page.locator('.word').nth(j).press('s')
      assert.match(await page.locator('.move-budget').innerText(), /1 \/ /)
      await hit('Reset')
      assert.match(await page.locator('.move-budget').innerText(), /0 \/ /)
      await hit('Undo')
      assert.match(await page.locator('.move-budget').innerText(), /1 \/ /)
      await hit('Reset')
      for (const j of indices) await page.locator('.word').nth(j).press('s')
    }
    await solve()
    if (i === 3) assert.match(await page.locator('.result-budget').innerText(), /Target met/)
    if (i < 7) await hit('Next puzzle')
  }
  await hit('Open riddle')
  await page.keyboard.type(riddles[0][1])
  await page.locator('.stamped').waitFor()
  await page.locator('.riddle .primary').click()
  await hit('Map')
  await hit('Album')
  assert.equal(await dialog.locator('.stamp-art').count(), 1)
  await dialog.locator('.album .primary').click()
  await page.getByRole('link', { name: 'Forest' }).click()
  await button('Map').waitFor()
  assert.equal(await words(), stops[8].fills[1])
  await page.keyboard.press('Shift+h')
  await page.keyboard.press('h')
  await hit('Map')
  await page.getByRole('link', { name: 'Português' }).click()
  await button('Mapa').waitFor()
  assert.equal(await words(), stops[8].fills[4])
  assert(await button('Desfazer').isDisabled())
  await hit('Mapa')
  assert.match(await dialog.innerText(), /8 \/ 480/)
  await page.getByRole('link', { name: 'English' }).click()
  await button('Map').waitFor()
  assert(await button('Undo').isEnabled())
  await hit('Map')
  for (let i = 0; i < 5; i++) await hit('Next region')
  await dialog.locator('.postmarks button').last().click()
  await dialog.locator('[data-level="479"]').click()
  assert.equal(await words(), stops[479].fills[1])
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [1280, 720],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await fits()
  }
  await solve()
  await hit('Map')
  for (const rule of ['linked', 'stars', 'fog', 'tangle']) {
    const id = stops.findIndex((l, i) => i >= 400 && l.rule === rule)
    await dialog
      .locator('.postmarks button')
      .nth(Math.floor(id / 8) % 10)
      .click()
    await dialog.locator('[data-level="' + id + '"]').click()
    await solve()
    await hit('Map')
  }
  // Play the last riddle of a full album from the actual final result.
  await page.evaluate(() => {
    const key = 'wordtide.voyage.1'
    const save = JSON.parse(localStorage.getItem(key)!)
    save.current = 479
    save.solved = Array.from({ length: 479 }, (_, i) => i)
    save.stamps = Array.from({ length: 59 }, (_, i) => i)
    localStorage.setItem(key, JSON.stringify(save))
  })
  await page.reload()
  await solve()
  assert.equal(await dialog.locator('h2').textContent(), 'Voyage complete')
  await hit('Open riddle')
  await page.keyboard.type(riddles[59][1])
  await hit('Sealed letter')
  await hit('Check order')
  assert(await dialog.locator('li[data-good=false]').count())
  const row = orders[5].cards.slice()
  const stamps = dialog.locator('.order-strip button')
  for (const [i, n] of orders[5].answer.entries()) {
    const j = row.indexOf(n)
    if (i === j) continue
    await stamps.nth(i).tap()
    await stamps.nth(j).tap()
    ;[row[i], row[j]] = [row[j], row[i]]
  }
  await hit('Check order')
  await dialog.locator('.letter-sheet-text').waitFor()
  await dialog.locator('.stamp-order .primary').click()
  await hit('Album')
  await hit('Read letter')
  assert.match(await dialog.locator('.letter-sheet-text').innerText(), /tomorrow/)
  await page.goto(url + '?voyage&topic=city&lang=pt')
  await hit('Mapa')
  await hit('Álbum')
  await hit('Reler carta')
  assert.match(await dialog.locator('.letter-sheet-text').innerText(), /amanhã/)
  await page.goto(url + '?classic')
  await button('Levels').waitFor()
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save = JSON.parse(localStorage.getItem(key)!)
    localStorage.setItem(key, JSON.stringify({ ...save, current: 7, solved: Array.from({ length: 7 }, (_, i) => i) }))
  })
  await page.reload()
  assert.equal(await title.textContent(), story[7].title)
  await solve()
  await hit('Open unsent letter')
  assert.equal(await title.textContent(), unsent[0].title)
  await solve()
  assert.equal(await page.locator('.poem').getAttribute('aria-label'), unsent[0].line)
  await hit('Back to story')
  await hit('Journal')
  assert.equal(await page.locator('.letter-bonus em').innerText(), unsent[0].line)
  assert.deepEqual(errors, [])
  console.log(
    'Voyage UI passed: first postcard, stamp, bilingual handoff, separate positions, seven rules, screen sizes, bonus letter.',
  )
} finally {
  await browser.close()
}
