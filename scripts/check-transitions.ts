import { buttons } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.env.WORDTIDE_URL || process.env.LETTERDRIFT_URL || new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })

async function play(reduce: boolean) {
  const page = await browser.newPage({
    viewport: reduce ? { width: 390, height: 844 } : { width: 1366, height: 850 },
    isMobile: reduce,
    hasTouch: reduce,
    offline: url.startsWith('file:'),
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  })
  page.setDefaultTimeout(20_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const button = buttons(page)
  const activate = (name: string | RegExp) => (reduce ? button(name).tap() : button(name).click())
  const heading = (name: string | RegExp) => page.getByRole('heading', { name, exact: true }).waitFor()
  const checkReduced = async () => {
    if (reduce)
      assert.deepEqual(
        await page.evaluate(() =>
          document
            .getAnimations()
            .filter(a => a.playState === 'running')
            .map(a =>
              a instanceof CSSAnimation ? a.animationName : a instanceof CSSTransition ? a.transitionProperty : a.id,
            ),
        ),
        [],
      )
  }
  const sky = page.locator('.victory-sky')
  const solve = async (still = false) => {
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press('h')
      await button('Place').waitFor()
      await page.keyboard.press('h')
      if (i === 0) {
        assert.equal(await sky.count(), 0)
        if (!still) await page.locator('.starburst:not(.finale)').waitFor({ state: 'attached' })
      }
    }
    await sky.waitFor()
    if (!still) assert.equal(await page.locator('.starburst.finale').count(), 1)
    const animated = await sky.evaluate(el =>
      el
        .getAnimations({ subtree: true })
        .some(a => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity),
    )
    assert.equal(animated, !reduce && !still)
    await page.getByRole('dialog').waitFor()
    assert(await sky.locator('.inlet').isVisible(), 'The new sky should remain behind the revealed sentence')
    await checkReduced()
  }
  // The light and tutorial beacons repeat indefinitely. One-shot animations
  // must finish and leave a single interactive board behind.
  const settled = async () => {
    await page.waitForFunction(
      () =>
        !document.querySelector('dialog[open]') &&
        !document
          .getAnimations()
          .some(a => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity),
    )
    assert.equal(await page.getByRole('group', { name: '9 by 9 word puzzle' }).count(), 1)
    assert.equal(await sky.count(), 0)
    await button('Levels').click({ trial: true })
    await checkReduced()
  }

  await page.goto(url + '?classic')
  await activate('Mute sound')
  await activate('How to play')
  await page.keyboard.press('Escape')
  await activate('Levels')
  await activate('Next chapter')
  await heading('Two Tickets')
  await checkReduced()
  await activate('Previous chapter')
  await heading('The Letter')
  await activate('Close')
  await settled()

  // Use keyboard activation to interrupt motion without click stability waits.
  const start = button('TIDE, across from row 1, column 1')
  await start.press('Enter')
  await button('Reset').press('Enter')
  await button('Undo').press('Enter')
  await button(/^TIDE, down/).waitFor()
  await button('Reset').press('Enter')
  await start.waitFor()
  await checkReduced()
  await settled()
  assert(await button('Reset').isDisabled())

  await solve()
  await activate('Next level')
  await heading('Early Riser')
  await checkReduced()
  await settled()
  await activate('How to play')
  await page.getByRole('switch', { name: 'Background motion' }).click()
  await activate('Got it')
  await settled()
  await solve(true)
  await activate('Replay')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await heading('Early Riser')
  await checkReduced()
  await settled()
  assert(await button('Undo').isDisabled())
  await activate(/^CALL, across/)
  assert(await button('Undo').isEnabled())
  await activate('Levels')
  await page.locator('[data-level="4"]').click()
  await heading('Instructions')
  await settled()
  if (!reduce) {
    // A tap on the far end still pivots about the letter over the slot.
    const slip = await page.locator('[data-word="TWELVE"]').evaluate(async el => {
      const joint = el.querySelectorAll('.tile')[2]
      const center = () => {
        const r = joint.getBoundingClientRect()
        return [r.x + r.width / 2, r.y + r.height / 2]
      }
      const start = center()
      const cell = joint.getBoundingClientRect().width
      if (!(el instanceof HTMLElement)) throw Error('Expected a clickable word')
      el.click()
      await new Promise(requestAnimationFrame)
      const animations = el.getAnimations({ subtree: true })
      for (const a of animations) a.pause()
      let peak = 0
      for (const t of [20, 40, 60, 85, 125, 190]) {
        for (const a of animations) a.currentTime = t
        const [x, y] = center()
        peak = Math.max(peak, Math.hypot(x - start[0], y - start[1]))
      }
      for (const a of animations) a.finish()
      return peak / cell
    })
    assert(slip < 0.1, 'Pivot moved by ' + slip + ' cells')
  } else {
    await activate(/^TWELVE, down/)
    await checkReduced()
  }
  await button(/^TWELVE, across/).waitFor()
  assert.deepEqual(errors, [])
  await page.close()
  console.log((reduce ? 'Reduced motion' : 'Normal motion') + ' transitions passed.')
}

try {
  await play(false)
  await play(true)
} finally {
  await browser.close()
}
