import assert from 'node:assert/strict'
import { chromium, type Page } from 'playwright'
import { fileURLToPath } from 'node:url'

declare const window: Window & { copied?: string | null; shared?: string; denyCopy?: boolean }

// Serve the built game under a subpath, wholly inside isolated browser contexts.
const game = 'https://wordtide.test/games/wordtide/'
const path = fileURLToPath(new URL('../Wordtide.html', import.meta.url))
const browser = await chromium.launch({ channel: 'chrome', timeout: 90000 })
const errors: string[] = []
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true })
const click = (page: Page, name: string | RegExp) => button(page, name).click()
async function open(url: string, phone = false) {
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    hasTouch: phone,
    isMobile: phone,
    viewport: { width: 390, height: 844 },
  })
  page.setDefaultTimeout(6500)
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    if (route.request().url().split('?')[0] === game) return route.fulfill({ path })
    errors.push(route.request().url())
    return route.abort()
  })
  await page.addInitScript(touch => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (url: string) => {
          if (window.denyCopy) throw new Error('blocked')
          window.copied = url
        },
      },
    })
    if (touch)
      Object.defineProperty(navigator, 'share', {
        value: async (data: ShareData) => {
          window.shared = data.url
        },
      })
  }, phone)
  await page.goto(url)
  await page.locator('.board').waitFor()
  return page
}
async function solve(page: Page) {
  for (let n = 0; n < 8 && !(await page.locator('.solved').count()); n++) {
    await page.keyboard.press('Shift+h')
    await click(page, 'Place')
  }
  await page.locator('.win').waitFor()
  return page.locator('.poem').getAttribute('aria-label')
}
try {
  const author = await open(game + '?from=preview')
  await click(author, 'Levels')
  await click(author, 'Create')
  await click(author, 'Try an example')
  await author.getByLabel('Puzzle style').selectOption('Linked Words')
  await click(author, 'Copy link')
  const link = await author.evaluate(() => window.copied)
  assert(link)
  assert.equal(link.split('#')[0], game)
  assert.match(link, /#play=1\.[A-Za-z0-9_-]+$/)
  await click(author, 'Save')
  await click(author, 'My puzzles')
  await author.evaluate(() => {
    window.copied = null
  })
  await click(author, 'Copy link for Stars & Shine')
  assert.equal(await author.evaluate(() => window.copied), link)
  await click(author, 'Editor')
  await click(author, 'Arrange')
  await author.getByLabel('Puzzle title').fill('🌊 Away')
  await author.evaluate(() => {
    window.denyCopy = true
  })
  await click(author, 'Copy link')
  const field = author.getByLabel('Puzzle link', { exact: true })
  const another = await field.inputValue()
  assert.notEqual(another, link)
  assert(
    await field.evaluate(
      e => e instanceof HTMLInputElement && e.selectionStart === 0 && e.selectionEnd === e.value.length,
    ),
  )
  await author.keyboard.press('Escape')
  await field.waitFor({ state: 'hidden' })
  await button(author, 'Copy link').waitFor()
  const friend = await open(link, true)
  const progress = () => friend.evaluate(() => localStorage.getItem('wordtide.progress.1'))
  const initial = await progress()
  assert.equal(await friend.locator('.level-title').textContent(), 'Shared')
  assert.equal(await friend.locator('.board .word').count(), 5)
  assert(await friend.locator('.board [data-word="SEA"]').isVisible())
  assert.equal(await friend.locator('dialog[open]').count(), 0)
  assert.equal(await button(friend, 'Editor').count(), 0)
  assert(!(await friend.getByText('Stars shine over the sea.').count()))
  assert.equal(await solve(friend), 'Stars shine over the sea.')
  await click(friend, 'Replay')
  await button(friend, 'Hint').waitFor()
  assert.equal(friend.url(), link)
  await friend.goto(another)
  await friend.getByRole('heading', { name: '🌊 Away' }).waitFor()
  await friend.reload()
  await friend.getByRole('heading', { name: '🌊 Away' }).waitFor()
  await click(friend, 'Levels')
  await button(friend, 'Create').waitFor()
  assert.equal(friend.url(), game)
  assert.equal(await progress(), initial)
  await click(friend, 'Create')
  await click(friend, 'Try an example')
  await friend.getByLabel('Puzzle style').selectOption('Linked Words')
  await click(friend, 'Share')
  assert.equal(await friend.evaluate(() => window.shared), link)
  await friend.goto(link)
  await friend.reload()
  await friend.getByText('Shared', { exact: true }).waitFor()
  await solve(friend)
  await click(friend, 'Make your own')
  assert.equal(await friend.getByLabel('Hidden message').inputValue(), '')
  assert.equal(friend.url(), game)
  assert.equal(await friend.locator('.studio-actions, .design').count(), 0)
  await friend.getByLabel('Hidden message').fill('Sea breeze')
  await click(friend, 'Make puzzle')
  assert(await button(friend, 'Play').isEnabled())
  const broken = await open(game + '#play=1.broken')
  await broken.getByText(/incomplete or invalid/).waitFor()
  assert.equal(broken.url(), game)
  assert.equal(await broken.locator('.level-title').textContent(), 'Level 01')
  assert.deepEqual(errors, [])
  console.log(
    'Shared a five-piece puzzle across isolated browsers, solved and replayed it, checked native sharing, manual copy, navigation, and malformed links.',
  )
} finally {
  await browser.close()
}
