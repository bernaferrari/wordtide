import type { SavedProgress } from '../src/game/progress.ts'
import { buttons } from './browser.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const cut = process.argv.includes('--cut')
const sizes = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [430, 932],
  [568, 320],
  [667, 375],
  [812, 375],
  [844, 390],
  [932, 430],
  [520, 720],
  [600, 568],
  [600, 768],
  [600, 960],
  [768, 1024],
  [820, 1180],
  [1024, 1366],
  [1024, 600],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
]
const browser = await chromium.launch({ channel: 'chrome', timeout: 90_000 })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', offline: true, hasTouch: true })
  await page.goto(new URL(cut ? '../Wordtide.html?cut' : '../Wordtide.html?classic', import.meta.url).href)
  const button = buttons(page)
  const click = (name: string) => button(name).click()
  await click('Mute sound')
  await page.evaluate(() => document.fonts.ready)
  // Use an almost full journal to exercise long puzzle titles beside checks.
  await page.evaluate(cut => {
    const key = cut ? 'wordtide.cut.1' : 'wordtide.progress.1'
    const save: SavedProgress = JSON.parse(localStorage.getItem(key)!)
    save.current = cut ? 11 : 47
    save.solved = Array.from({ length: save.current }, (_, i) => i)
    localStorage.setItem(key, JSON.stringify(save))
  }, cut)
  await page.reload()
  await click('Hint')
  const check = async (surface: string, selectors: string) => {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      const overflow = await page.evaluate(async selectors => {
        const failures: string[] = []
        function check() {
          for (const el of document.querySelectorAll(selectors)) {
            const r = el.getBoundingClientRect()
            // Font descenders can extend past a line box. Check the full
            // painted extent against the screen and any clipped container.
            const clipped = getComputedStyle(el).overflowY !== 'visible'
            if (
              r.left < -1 ||
              r.top < -1 ||
              r.top + Math.max(r.height, el.scrollHeight) > innerHeight + 1 ||
              r.right > innerWidth + 1 ||
              el.scrollWidth > el.clientWidth + 1 ||
              (clipped && el.scrollHeight > el.clientHeight + 1)
            )
              failures.push(el.className + ' ' + el.textContent.trim().slice(0, 36))
          }
        }
        const chapters = document.querySelectorAll<HTMLButtonElement>('.chapter-dots button')
        if (!chapters.length) check()
        for (const button of chapters) {
          button.click()
          await new Promise(requestAnimationFrame)
          check()
        }
        return failures
      }, selectors)
      assert.deepEqual(overflow, [], surface + ' at ' + width + '×' + height + ' overflowed ' + overflow.join(', '))
    }
  }
  await check('Puzzle', '.brand, .options, .toolbar, .action-label, .heading, .guidance, .board')
  await click('How to play')
  await check('Help', '.help, .mix, .guide-switch, .help .primary')
  await click('Got it')
  await click('Levels')
  await check('Chapters', '.levels, .level-list button')
  await click('Close')
  for (let i = 0; i < 8; i++) {
    await click('Hint')
    await click('Highlight')
    await click('Preview')
    await click('Place')
    if (await page.locator('.board-shell.solved').count()) break
  }
  await page.getByRole('button', { name: 'Read the story' }).waitFor()
  await check('Story complete', '.win, .win .poem, .win .primary, .end-options button')
  await click('Keep playing')
  await click('Levels')
  await button('Free play').waitFor()
  await check('Unlocked chapters', '.levels, .level-list button, .library-actions > *')
  console.log('Puzzle, help, all chapters and the final reveal fit at ' + sizes.length + ' display sizes.')
} finally {
  await browser.close()
}
