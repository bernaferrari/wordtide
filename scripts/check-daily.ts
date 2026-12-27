import type { Level } from '../src/game/types.ts'
import { buttons } from './browser.ts'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { dayIndex, dayKey, week } from '../src/game/daily.ts'
import { analyze, canPlace, samePlacement } from '../src/game/rules.ts'
import { getHint } from '../src/game/hints.ts'
import { discoveries, storyGraph } from './story-graph.ts'

declare const window: Window & { copied?: string }

const signatures = new Set<string>()
for (const [i, { level, reverse }] of week.entries()) {
  assert.equal(dayIndex('', new Date(2026, 11, 21 + i)), i)
  assert.equal(dayIndex(dayKey(i)), i)
  assert(level.words.some(word => week[(i + 1) % 7].level.words.includes(word)))
  assert(level.start.every((p, n) => canPlace(level, level.start, n, p)))
  assert(!analyze(level, level.start).won)
  signatures.add(discoveries(level).signature)
  assert.equal(storyGraph(level).solutions, reverse ? 2 : 1)
  for (const puzzle of reverse ? [level, reverse] : [level]) {
    assert(analyze(puzzle, puzzle.solution).won)
    const words = puzzle.line.toUpperCase().match(/[A-Z]+/g) ?? []
    for (const word of puzzle.words) assert.equal(words.filter(w => w === word).length, 1)
    // Keep either interpretation once the player has chosen a subject.
    let board = level.start.slice()
    if (reverse) board[0] = puzzle.solution[0]
    for (let n = 0; n <= board.length && !analyze(level, board).won; n++) {
      const move = getHint(level, board)
      assert(move)
      board[move.index] = move.to
    }
    assert(
      board.every((p, n) => samePlacement(p, puzzle.solution[n])),
      puzzle.title,
    )
  }
}
assert.equal(signatures.size, 7)

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const path = fileURLToPath(new URL('../Wordtide.html', import.meta.url))
  const home = 'https://wordtide.test/pilot/'
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          window.copied = text
        },
      },
    })
  })
  page.setDefaultTimeout(7000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => (route.request().url().startsWith(home) ? route.fulfill({ path }) : route.abort()))
  const button = buttons(page)
  const click = (name: string | RegExp) => button(name).last().tap()
  const solve = async (level: Level) => {
    for (let n = 0; n <= level.words.length && !(await page.locator('.solved').count()); n++) {
      await page.keyboard.press('h')
      await page.getByRole('button', { name: 'Place', exact: true }).waitFor()
      await page.keyboard.press('h')
    }
    await page.locator('.win').waitFor()
    const poem = page.locator('.poem')
    assert.equal(await poem.getAttribute('aria-label'), level.line)
    assert(
      await page
        .locator('.win')
        .evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1),
      level.title,
    )
  }
  await page.goto(home + '?daily')
  const today = await page.evaluate(() => new Date().getDay())
  assert.equal(await page.locator('h1').textContent(), week[(today + 6) % 7].level.title)
  await click('Mute sound')
  for (const [id, { level, reverse }] of week.entries()) {
    await page.goto(home + '?daily=' + dayKey(id))
    assert.equal(await page.locator('h1').textContent(), level.title)
    await solve(level)
    if (reverse) {
      await click('Copy link')
      await page.getByText('Copied', { exact: true }).waitFor()
      assert.equal(await page.evaluate(() => window.copied), home + '?daily=' + dayKey(id))
      await click('Find the other line')
      await solve(reverse)
      assert.match((await page.locator('.win .eyebrow').textContent()) ?? '', /Both lines/)
    }
  }
  await page.reload()
  await click('Wordtide menu')
  assert.equal(await page.locator('[data-solved]').count(), 7)
  await click('Journal')
  assert.equal(await page.locator('.journal p').count(), 7)
  for (const [i, day] of week.entries()) {
    if (!day.reverse) continue
    const line = page.locator('.journal p').nth(i)
    assert.match((await line.textContent()) ?? '', new RegExp(day.level.line))
    await line.locator('button').tap()
    assert.match((await line.textContent()) ?? '', new RegExp(day.reverse.line))
  }
  assert.equal(await page.evaluate(() => localStorage.getItem('wordtide.progress.1')), null)
  assert.deepEqual(errors, [])
  console.log('Seven distinct daily puzzles, nine readings, pinned links, journal and isolated saves passed.')
} finally {
  await browser.close()
}
