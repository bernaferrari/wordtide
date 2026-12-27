import { buttons, center, touchEvents } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium, type Locator } from 'playwright'
import { createServer } from 'vite'

// Test the actual board rules and controls in both pointer environments.
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const base = server.resolvedUrls?.local[0]?.replace(/\/$/, '')
assert(base)
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone ? { width: 320, height: 568 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(8000)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(base + '/#hinges/1')
    await page.locator('.hinge-board').waitFor()
    const report = await page.evaluate(async () => {
      const { hinges }: typeof import('../src/trials/Hinges.tsx') = await import(
        new URL('/src/trials/Hinges.tsx', location.href).href
      )
      const { explore, position }: typeof import('../src/trials/graph.ts') = await import(
        new URL('/src/trials/graph.ts', location.href).href
      )
      return hinges.map(trial => {
        const graph = explore(trial, position)
        const bad = graph.states.filter(
          (state, i) =>
            !trial.solved(state) &&
            (!Number.isFinite(graph.distance[i]) ||
              !trial.moves(state).some(next => position(next) === position(trial.hint(state).next)) ||
              graph.distance[graph.index(trial.hint(state).next)] !== graph.distance[i] - 1),
        )
        return { title: trial.title, states: graph.states.length, distance: graph.distance[0], bad: bad.length }
      })
    })
    assert.equal(report.length, 4)
    for (const r of report) {
      assert.equal(r.bad, 0, r.title)
      assert(r.distance >= 2, r.title)
      console.log(phone ? 'Phone' : 'Desktop', r.title, r.states + ' positions, ' + r.distance + ' turns')
    }
    const click = (locator: Locator) => (phone ? locator.tap() : locator.click())
    const button = buttons(page)
    // Tap, undo, reset and use a hint. The first puzzle takes two turns.
    const sun = page.getByRole('button', { name: /^SUN,/ })
    await click(sun)
    await click(button('Undo'))
    assert.match((await sun.getAttribute('aria-label')) ?? '', /down/)
    await click(sun)
    await click(button('Reset'))
    assert.match((await sun.getAttribute('aria-label')) ?? '', /down/)
    // A physical swing follows the finger or mouse, and the keyboard can turn it back.
    const { x, y } = await center(sun)
    if (phone) {
      const cdp = await page.context().newCDPSession(page)
      const touch = touchEvents(cdp)
      await touch('touchStart', { x, y })
      for (let step = 1; step <= 8; step++) await touch('touchMove', { x: x - step * 4, y })
      await touch('touchEnd')
      await cdp.detach()
    } else {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x - 32, y, { steps: 8 })
      await page.mouse.up()
    }
    assert.match((await sun.getAttribute('aria-label')) ?? '', /across/)
    await sun.focus()
    await page.keyboard.press('Enter')
    assert.match((await sun.getAttribute('aria-label')) ?? '', /down/)
    for (let level = 1; level <= 4; level++) {
      if (level > 1) {
        await page.goto(base + '/#hinges/' + level)
        await page.locator('.hinge-board').waitFor()
      }
      if (level === 4) {
        // An early LETTER turn is blocked by KITE. Name and highlight the blocker.
        const letter = page.getByRole('button', { name: /^LETTER,/ })
        await letter.focus()
        await page.keyboard.press('Enter')
        await page.getByText(/KITE blocks this turn/).waitFor()
        assert.equal(await page.locator('.hinge-arm.blocked-by').count(), 1)
      }
      for (let step = 0; step < 8 && !(await page.locator('.trial-board.finished').count()); step++) {
        await click(button('Hint'))
        assert.equal(await page.locator('.hinge-arm.suggested').count(), 1)
        await click(button('Place'))
      }
      await page.getByRole('dialog').waitFor()
      assert(await page.getByRole('dialog').locator('.current-verse').isVisible())
      await click(button('Replay'))
      await page.locator('.hinge-board').waitFor()
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
