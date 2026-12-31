import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { postcards } from '../src/still/boards.ts'
import { crossings, held, sceneOf, written } from '../src/still/ink.ts'

// Play every postcard with real drags, one again with taps, then write the written ones.
const url = (process.env.GAME_URL ?? new URL('../Wordtide.html', import.meta.url).href) + '?still'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
    { width: 844, height: 390 },
  ]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(url)
    await page.locator('.st-card').nth(written.length).click()
    for (const card of postcards) {
      await page.locator('.st-stage h1', { hasText: card.title }).waitFor()
      // Slots that only show at night or under water have to wait for them.
      const late = (w: number) => (card.slots[card.answer[w]].only ? 1 : 0)
      const order = card.words.map((_, w) => w).sort((a, b) => late(a) - late(b))
      for (const w of order) {
        await page.waitForTimeout(60)
        const word = (await page.locator(`.st-word[data-word=${card.words[w]}]`).boundingBox())!
        const slot = (await page.locator('.st-slot').nth(card.answer[w]).boundingBox())!
        await page.mouse.move(word.x + word.width / 2, word.y + word.height / 2)
        await page.mouse.down()
        await page.mouse.move(slot.x + slot.width / 2, slot.y + slot.height / 2, { steps: 5 })
        await page.mouse.up()
      }
      await page.locator('.st-done').waitFor({ timeout: 2000 })
      const caption = (await page.locator('.st-caption').boundingBox())!
      assert(caption.x + caption.width <= viewport.width + 1, card.title + ' shows its caption')
      assert(caption.y + caption.height <= viewport.height + 1, card.title + ' shows its caption')
      for (const seated of await page.locator('.st-word').all()) {
        const box = (await seated.boundingBox())!
        const clear = box.y + box.height <= caption.y + 1 || box.x + box.width <= caption.x + 1
        assert(clear, `${card.title} keeps its caption off the crossword at ${viewport.width}`)
      }
      await page.locator('.st-caption button').last().click()
    }
    assert.equal(await page.locator('.st-kept').count(), postcards.length, 'every print is kept on the wall')
    await page.reload()
    assert.equal(await page.locator('.st-kept').count(), postcards.length, 'the wall survives a reload')
    assert.deepEqual(errors, [])
    await context.close()
  }

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.goto(url + '#3')
  const boat = page.locator('.st-slot').nth(3)
  const before = (await boat.boundingBox())!.y
  await page.locator('[data-word=TIDE]').tap()
  await page.locator('.st-slot').nth(1).tap()
  await page.waitForTimeout(1900)
  assert((await boat.boundingBox())!.y < before - 60, 'the boat rises with the tide')
  await page.locator('[data-word=TIDE]').tap()
  await page.locator('[data-word=TIDE]').tap()
  await page.waitForTimeout(1900)
  assert(Math.abs((await boat.boundingBox())!.y - before) < 1, 'and settles again when it is lifted')
  await context.close()

  // The written boards, each in an order its clues allow.
  const orders = [
    ['TIDE', 'REEF', 'SUN', 'ISLE', 'BOAT', 'STONE'],
    ['SUN', 'SHADOW', 'WAVE', 'TIDE', 'STAR', 'SAND'],
    ['LIGHT', 'WIND', 'KITE', 'TREE', 'ECHO', 'REEDS'],
  ]
  for (const { viewport, touch } of [
    { viewport: { width: 390, height: 844 }, touch: true },
    { viewport: { width: 320, height: 568 }, touch: true },
    { viewport: { width: 844, height: 390 }, touch: true },
    { viewport: { width: 1440, height: 900 }, touch: false },
  ]) {
    const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(url + '#a')
    for (const [n, card] of written.entries()) {
      await page.locator('.st-stage h1', { hasText: card.title }).waitFor()
      const kept = async () =>
        (await page.evaluate(
          title => JSON.parse(localStorage.getItem('wordtide.still.v1') ?? '{}').pages?.[title]?.letters,
          card.title,
        )) ?? card.slots.map(slot => ' '.repeat(slot.size))
      for (const answer of orders[n]) {
        const slot = card.answers.findIndex(all => all.includes(answer))
        const now = await kept()
        const { world } = sceneOf(card, now)
        const place = world.places[slot]
        const own = [...answer].findIndex((_, k) => !crossings(world, slot, k).length)
        const button = page.locator(`[data-slot="${slot}"]`)
        const box = (await button.boundingBox())!
        const cell = place.down ? box.width : box.height
        const position = { x: cell * (place.down ? 0.5 : own + 0.5), y: cell * (place.down ? own + 0.5 : 0.5) }
        if ((await button.getAttribute('aria-pressed')) !== 'true')
          await (touch ? button.tap({ position }) : button.click({ position }))
        for (const [k, letter] of [...answer].entries()) {
          if (held(card, world, now, slot, k)) continue
          if (touch) await page.locator('.st-keys').getByRole('button', { name: letter, exact: true }).tap()
          else await page.keyboard.press(letter.toLowerCase())
        }
        await page.waitForTimeout(80)
        assert.equal((await kept())[slot], answer)
        if (answer === 'WIND') assert.equal((await kept())[0], 'NIGHT', 'the wind turns light to night')
        if (answer === 'TIDE' && n === 0 && !touch) {
          await page.keyboard.press('Backspace')
          assert.equal((await kept())[slot].trim(), '', 'a finished word lifts out whole')
          await page.keyboard.type('tide')
        }
      }
      await page.locator('.st-done').waitFor({ timeout: 2000 })
      const caption = (await page.locator('.st-caption').boundingBox())!
      const next = (await page.locator('.st-caption button').last().boundingBox())!
      assert(next.x + next.width <= viewport.width, `${card.title} fits its caption at ${viewport.width}`)
      assert(caption.y + caption.height <= viewport.height + 1, `${card.title} shows its caption at ${viewport.width}`)
      await page.locator('.st-caption button').last().click()
    }
    assert.equal(await page.locator('.st-kept').count(), written.length, 'the written prints are kept')
    assert.deepEqual(errors, [])
    await context.close()
  }
  console.log('Still Water plays through on phone, desktop and landscape, by drag, by tap and by keyboard.')
} finally {
  await browser.close()
}
