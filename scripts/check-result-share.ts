import { buttons } from './browser.ts'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

declare const window: Window & { sharedImage?: [string, string, number]; copiedBytes?: number }

const game = new URL('../Wordtide.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome' })
const errors: string[] = []
try {
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(9000)
  page.on('pageerror', error => errors.push(error.message))
  // Capture the payload locally. No OS share sheet or clipboard writes.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      value: (data: ShareData) => location.search.includes('daily') && data.files?.[0]?.type === 'image/png',
    })
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: { files: File[] }) => {
        const file = files[0]
        window.sharedImage = [file.name, file.type, file.size]
        throw new DOMException('Dismissed', 'AbortError')
      },
    })
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        write: async ([item]: ClipboardItem[]) => {
          window.copiedBytes = (await item.getType('image/png')).size
        },
      },
    })
  })
  const button = buttons(page)
  const click = (name: string) => button(name).click()
  const preview = page.locator('.picture-preview img')
  const letters = page.getByRole('switch', { name: 'Show letters' })
  async function solve() {
    for (let i = 0; i < 8 && !(await page.locator('.solved').count()); i++) {
      await page.keyboard.press('Shift+h')
      await click('Place')
    }
    await page.locator('.win').waitFor()
  }
  async function show(visible: boolean) {
    await page.locator('.win .share-result').click()
    await preview.waitFor()
    assert.equal(await letters.getAttribute('aria-checked'), String(visible))
    assert(
      await page
        .locator('.dialog.share')
        .evaluate(el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1),
    )
  }
  async function download() {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Save image' }).click(),
    ])
    assert.equal(file.suggestedFilename(), 'Wordtide.png')
    const data = await readFile(await file.path())
    assert.equal(data.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.equal(data.readUInt32BE(16), 1080)
    assert.equal(data.readUInt32BE(20), 1350)
    return data
  }
  await page.goto(game + '?classic')
  await click('Mute sound')
  await solve()
  await show(true)
  const original = await download()
  await click('Copy image')
  await page.getByText('Copied', { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => window.copiedBytes), original.length)
  await letters.click()
  assert(!(await download()).equals(original))
  await page.keyboard.press('Escape')
  await page.locator('.share').waitFor({ state: 'detached' })
  await page.locator('.win .close').click()
  await click('Share result')
  await preview.waitFor()
  await click('Close')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await click('Next')
  await page.getByText('Early Riser', { exact: true }).waitFor()
  assert.equal(await page.locator('dialog[open]').count(), 0)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(game + '?daily=sat')
  await solve()
  await show(false)
  const hidden = await download()
  await page.locator('.share .primary').click()
  assert.deepEqual(await page.evaluate(() => window.sharedImage), ['Wordtide.png', 'image/png', hidden.length])
  assert.equal(await page.getByRole('alert').count(), 0)
  await page.locator('.share .close').click()
  await click('Find the other line')
  await solve()
  await page.setViewportSize({ width: 568, height: 320 })
  await show(false)
  assert(hidden.equals(await download()), 'Hidden daily image revealed the chosen reading')

  await page.goto(game + '?classic')
  await click('Levels')
  await click('Create')
  await click('Try an example')
  await click('Play')
  await solve()
  await show(false)
  assert.deepEqual(errors, [])
  console.log('Verified Next, PNG, copy, share cancellation, hidden daily readings and custom puzzle privacy.')
} finally {
  await browser.close()
}
