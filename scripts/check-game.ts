import type { SavedProgress } from '../src/game/progress.ts'
import type { Pos } from '../src/game/types.ts'
import { buttons, center, touchEvents } from './browser.ts'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, type Locator, type Browser } from 'playwright'
import { build, preview } from 'vite'

async function play(browser: Browser, url: string, mobile: boolean) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 850 },
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  })
  page.setDefaultTimeout(45_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  const button = buttons(page)
  const press = (locator: Locator) => (mobile ? locator.tap() : locator.click())
  const activate = (name: string | RegExp) => press(button(name))
  const guide = page.getByRole('switch', { name: 'Guided play' })
  const motion = page.getByRole('switch', { name: 'Background motion' })
  const dialog = page.getByRole('dialog')
  const highlights = page.locator('.tile.focus-pair')
  const heading = (name: string | RegExp) => page.getByRole('heading', { name, exact: true }).waitFor()
  const tile = (word: string, letter: string) => page.locator(`[data-word="${word}"] .tile`).nth(word.indexOf(letter))
  const cell = async (x: number, y: number) => {
    const grid = await page.getByRole('group', { name: '9 by 9 word puzzle' }).boundingBox()
    assert(grid)
    return { x: grid.x + ((x + 0.5) * grid.width) / 9, y: grid.y + ((y + 0.5) * grid.height) / 9 }
  }

  // A strip rotates independently of its button. Wait only for finite
  // transitions before using the tile as a pointer target.
  const settle = (locator: Locator) =>
    locator.evaluate(async el => {
      const animations = el.getAnimations({ subtree: true })
      await Promise.allSettled(
        animations.filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished),
      )
    })

  // Use the actual letter positions and native pointer capture, including a
  // continuous touch gesture on mobile. Playwright's touchscreen only taps.
  const cdp = mobile && (await page.context().newCDPSession(page))
  async function drag(source: Locator, destination: Locator | Pos) {
    await settle(page.locator('.board'))
    const from = await center(source)
    const to = 'boundingBox' in destination ? await center(destination) : destination
    if (!mobile) {
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      await page.mouse.move(to.x, to.y, { steps: 6 })
      await page.mouse.up()
      return
    }
    const touch = touchEvents(cdp)
    await touch('touchStart', from)
    await touch('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
    await touch('touchMove', to)
    await touch('touchEnd')
  }

  await page.goto(url + '?classic')
  await heading('First Light')
  assert.deepEqual(await highlights.allTextContents(), ['D', 'D'])
  await activate('Mute sound')
  await activate('How to play')
  await page.getByRole('dialog', { name: 'How to play' }).waitFor()
  assert(await guide.isChecked())
  const music = page.getByRole('slider', { name: 'Music' })
  const effects = page.getByRole('slider', { name: 'Effects' })
  assert.equal(await music.inputValue(), '50')
  assert.equal(await effects.inputValue(), '70')
  await music.press('Home')
  await effects.press('ArrowRight')
  assert(await motion.isChecked())
  await press(motion)
  assert(!(await motion.isChecked()))
  if (mobile) await activate('Got it')
  else await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })

  const initial = button('TIDE, across from row 1, column 1')
  if (mobile) await initial.tap()
  else {
    await initial.press('ArrowRight')
    await button('TIDE, across from row 1, column 2').waitFor()
    await page.keyboard.press('z')
    await initial.press('Enter')
  }
  await button(/^TIDE, down/).waitFor()
  await activate('Reset')
  await initial.waitFor()
  await activate('Undo')
  await button(/^TIDE, down/).waitFor()
  await activate('Reset')
  await settle(initial)

  const joined = button('TIDE, across from row 3, column 3')
  await drag(tile('TIDE', 'D'), tile('DRIFT', 'D'))
  await joined.waitFor()
  await page.reload()
  await joined.waitFor()
  assert.deepEqual(await highlights.allTextContents(), ['F', 'F'])
  await activate('How to play')
  assert(!(await motion.isChecked()), 'Background motion preference was lost on reload')
  assert.equal(await music.inputValue(), '0')
  assert.equal(await effects.inputValue(), '71')
  await music.fill('50')
  await activate('Got it')
  await dialog.waitFor({ state: 'hidden' })
  await activate('Turn on sound')
  await drag(tile('FOAM', 'F'), tile('DRIFT', 'F'))
  await page.getByRole('dialog', { name: 'First Light' }).waitFor()
  const firstLine = 'At low tide, letters drift ashore in the foam.'
  assert.equal(await dialog.locator('.poem').getAttribute('aria-label'), firstLine)
  assert.deepEqual(await dialog.locator('[data-reveal]').allTextContents(), ['tide,', 'drift', 'foam.'])
  await activate('Next level')
  await heading('Early Riser')
  await page.reload()
  await heading('Early Riser')
  await button('Mute sound').waitFor()
  assert.equal(await page.locator('.guidance').textContent(), 'Tap CALL to turn it, or drag it into place.')

  // No preparatory tap. A drag into the upper slot or either L dropped
  // on the first L in GULL should put CALL in the same vertical position.
  const callStart = button('CALL, across from row 2, column 6')
  const callPlaced = button('CALL, down from row 2, column 6')
  const callLetters = callStart.locator('.tile')
  await drag(tile('CALL', 'A'), await cell(5, 2.5))
  await callPlaced.waitFor({ timeout: 2500 })
  await activate('Reset')
  await callStart.waitFor()
  for (const index of [2, 3]) {
    await drag(callLetters.nth(index), tile('GULL', 'L'))
    await callPlaced.waitFor({ timeout: 2500 })
    await activate('Undo')
    await callStart.waitFor()
  }
  // The letters are artwork inside one button. Tap each actual letter
  // position and check the orientation and location announced to players.
  for (const index of [0, 1, 2, 3]) {
    await settle(callStart)
    const { x, y } = await center(callLetters.nth(index))
    if (mobile) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await callPlaced.waitFor({ timeout: 2500 })
    await activate('Undo')
    await callStart.waitFor()
  }
  // The lower arm must also work first, before CALL has moved.
  await drag(tile('GOLD', 'O'), await cell(3, 5.5))
  await button('GOLD, down from row 5, column 4').waitFor({ timeout: 2500 })
  await activate('Undo')
  await button('GOLD, across from row 9, column 1').waitFor()

  if (mobile) await page.setViewportSize({ width: 844, height: 390 })
  await activate('Levels')
  await heading('The Letter')
  assert.equal(await dialog.locator('.miniature').count(), 8)
  assert.match((await dialog.locator('[aria-current="step"]').textContent()) ?? '', /Early Riser/)
  const completed = dialog.locator('[data-solved]')
  assert.equal(await completed.count(), 1)
  assert.equal(await completed.getAttribute('data-level'), '0')
  assert(await completed.getByLabel('Solved').isVisible())
  const fill = (item: Locator) => item.evaluate(el => getComputedStyle(el).backgroundColor)
  assert.notEqual(await fill(completed), await fill(dialog.locator('[data-level="2"]')))
  async function swipe(from: number, to: number) {
    const y = mobile ? 65 : 145
    if (mobile) {
      const touch = touchEvents(cdp)
      await touch('touchStart', { x: from, y })
      await touch('touchMove', { x: (from + to) / 2, y })
      await touch('touchMove', { x: to, y })
      await touch('touchEnd')
    } else {
      await page.mouse.move(from, y)
      await page.mouse.down()
      await page.mouse.move(to, y, { steps: 4 })
      await page.mouse.up()
    }
  }
  await swipe(520, 295)
  await heading('Two Tickets')
  await swipe(295, 520)
  await heading('The Letter')
  if (!mobile) {
    await page.mouse.wheel(110, 0)
    await heading('Two Tickets')
    await page.mouse.wheel(-110, 0)
    await heading('The Letter')
    await page.keyboard.press('ArrowRight')
    await heading('Two Tickets')
    await activate('Previous chapter')
    await heading('The Letter')
  }
  await activate('Journal')
  const verse = dialog.locator('p').filter({ hasText: firstLine })
  assert.equal(await verse.textContent(), firstLine)
  assert.deepEqual(await verse.locator('b').allTextContents(), ['tide', 'drift', 'foam'])
  await press(dialog.getByRole('button', { name: 'Levels', exact: true }))
  assert.equal(await guide.count(), 0)
  await activate('Close')
  await activate('How to play')
  assert(await guide.isChecked())
  await press(guide)
  assert(!(await guide.isChecked()))
  await activate('Got it')
  await activate('Levels')
  await activate('Next chapter')
  await heading('Two Tickets')
  await activate(/Two of Us/)
  await heading('Two of Us')
  const anchor = button(/^LETTER, anchored/)
  assert(await anchor.isDisabled())
  await drag(tile('LETTER', 'L'), tile('GOT', 'G'))
  await drag(tile('GOT', 'G'), tile('LETTER', 'L'))
  assert(await anchor.isDisabled())
  assert(await button('Undo').isDisabled(), 'Moving an anchor or overlapping words must not change the board')

  await activate('Levels')
  await activate('Next chapter')
  await heading('In the Attic')
  await activate(/Local Weather/)
  await heading('Local Weather')
  // Start without an anchor. Drop A just beyond the center of B5.
  // ATTIC turns automatically. Its first T meets WEATHER, its I meets ITS.
  await drag(tile('ATTIC', 'A'), await cell(1.54, 4))
  await settle(button('ATTIC, across from row 5, column 2'))
  await drag(tile('WEATHER', 'T'), tile('ATTIC', 'T'))
  await settle(button('WEATHER, down from row 2, column 3'))
  await drag(tile('OWN', 'W'), tile('WEATHER', 'W'))
  await drag(tile('ITS', 'I'), tile('ATTIC', 'I'))
  await settle(button('ITS, down from row 5, column 5'))
  await drag(tile('SMALL', 'S'), tile('ITS', 'S'))
  const weather = page.getByRole('dialog', { name: 'Local Weather' })
  await press(weather.getByRole('button', { name: 'Levels', exact: true }))

  await activate(/Return Post/)
  await heading('Return Post')
  await activate(/First Light Again/)
  await heading('First Light Again')
  assert.equal(await page.locator('[data-word]').count(), 7)
  for (let i = 0; i < 8; i++) {
    await activate('Hint')
    await activate('Highlight')
    await activate('Preview')
    await button(/^Place \w+ here$/).waitFor()
    await activate('Place')
    await page.locator('.suggestion').waitFor({ state: 'detached' })
    if (await page.locator('.board-shell.solved').count()) break
  }
  await page.getByRole('dialog', { name: 'First Light Again' }).waitFor()
  await activate('Replay')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await heading('First Light Again')
  assert(await button('Undo').isDisabled())
  // Simulate a save from the earlier campaign. Its in-progress boards
  // after the tutorial must be discarded even if the piece counts match.
  await page.evaluate(() => {
    const key = 'wordtide.progress.1'
    const save: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    delete save.edition
    save.current = 16
    localStorage.setItem(key, JSON.stringify(save))
  })
  await page.reload()
  await heading('Local Weather')
  await button('WEATHER, down from row 3, column 1').waitFor()
  assert(await button('Undo').isDisabled())
  await activate('How to play')
  assert(!(await guide.isChecked()))
  await activate('Got it')
  await activate('Levels')
  assert.equal(await dialog.locator('[data-solved]').count(), 1)
  assert.deepEqual(errors, [])
  await page.close()
  console.log((mobile ? 'Touch' : 'Desktop') + ' playthrough passed.')
}

// Isolate the production preview from running dev servers and existing dist files.
const outDir = await mkdtemp(join(tmpdir(), 'wordtide-test-'))
const config = { logLevel: 'error' as const, build: { outDir } }
let server, browser
try {
  await build(config)
  server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })
  const url = server.resolvedUrls?.local[0]
  assert(url)
  for (const mobile of [false, true]) await play(browser, url, mobile)
} finally {
  await browser?.close()
  await server?.close()
  await rm(outDir, { recursive: true, force: true })
}
