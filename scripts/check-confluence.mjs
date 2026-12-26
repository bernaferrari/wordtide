import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

// A private server keeps this test independent of the developer's open game.
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const addr = server.httpServer.address()
const base = 'http://127.0.0.1:' + addr.port
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: 'reduce',
    })
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(12000)
    const button = name => page.getByRole('button', { name, exact: true })
    const click = async name => (phone ? button(name).tap() : button(name).click())
    const word = w => button(w + ', loose')
    const tapWord = async w => (phone ? word(w).tap() : word(w).click())
    const open = async n => {
      await page.goto(base + '/#currents')
      await page.goto(base + '/#confluence/' + n)
      await page.locator('.confluence-board').waitFor()
    }
    const join = async (a, b) => {
      await tapWord(a)
      await tapWord(b)
    }
    const solve = async () => {
      for (let i = 0; i < 10; i++) {
        if (await page.locator('.confluence-board button:disabled').count()) break
        await click('Hint')
        await click('Place')
      }
      await page.getByRole('button', { name: 'Puzzle complete' }).waitFor()
    }
    const drag = async (from, to) => {
      const a = await word(from).boundingBox(),
        b = await word(to).boundingBox()
      const p = { x: a.x + a.width / 2, y: a.y + a.height / 2 }
      const q = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
      if (phone) {
        const cdp = await page.context().newCDPSession(page)
        const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
        await send('touchStart', p)
        for (let i = 1; i <= 14; i++)
          await send('touchMove', { x: p.x + ((q.x - p.x) * i) / 14, y: p.y + ((q.y - p.y) * i) / 14 })
        await send('touchEnd')
      } else {
        await page.mouse.move(p.x, p.y)
        await page.mouse.down()
        await page.mouse.move(q.x, q.y, { steps: 14 })
        await page.mouse.up()
      }
    }
    await open(1)
    await drag('SUN', 'LIGHT')
    await page.getByRole('button', { name: 'Puzzle complete' }).waitFor()
    await open(2)
    await join('STAR', 'FISH')
    assert(await button('Split STAR and FISH').isVisible())
    await click('Undo')
    assert(await word('STAR').isVisible())
    await join('STAR', 'FISH')
    await click('Split STAR and FISH')
    assert(await word('FISH').isVisible())
    await join('SUN', 'RISE')
    await click('Reset')
    assert(await word('SUN').isVisible())
    await join('SUN', 'FISH')
    assert.match(await page.locator('.guidance').innerText(), /split SUNFISH/)
    await click('Split SUN and FISH')
    await solve()
    await open(3)
    // A pair of plausible compounds can strand the remaining words.
    await join('SUN', 'FISH')
    await join('MOON', 'LIGHT')
    await click('Hint')
    assert.match(await page.locator('.guidance').innerText(), /Split/)
    await click('Place')
    await solve()
    await open(3)
    await join('SUN', 'FISH')
    await join('MOON', 'RISE')
    await join('STAR', 'LIGHT')
    await page.getByRole('button', { name: 'Puzzle complete' }).waitFor()
    await open(4)
    await word('SEA').focus()
    await page.keyboard.press('Enter')
    await word('SHELL').focus()
    await page.keyboard.press('Enter')
    assert(await button('Split SEA and SHELL').isVisible())
    await solve()
    await open(4)
    await join('SEA', 'SHELL')
    await join('SNOW', 'FALL')
    await join('RAIN', 'BOW')
    await join('STAR', 'FISH')
    await page.getByRole('button', { name: 'Puzzle complete' }).waitFor()
    await page.getByRole('button', { name: 'Puzzle complete' }).click()
    await page.getByText('Snow falls on a seashell beneath the stars.').waitFor()
    await page.getByRole('button', { name: 'Replay' }).click()
    await word('SEA').waitFor()
    if (process.env.SCREENSHOTS) {
      await mkdir('test-results/confluence', { recursive: true })
      await page.screenshot({ path: 'test-results/confluence/' + (phone ? 'phone' : 'desktop') + '.png' })
      await join('SEA', 'SHELL')
      await page.screenshot({ path: 'test-results/confluence/' + (phone ? 'phone' : 'desktop') + '-join.png' })
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    'Confluence passed desktop and touch drags, split, undo, reset, keyboard, hint recovery and alternate endings.',
  )
} finally {
  await browser.close()
  await server.close()
}
