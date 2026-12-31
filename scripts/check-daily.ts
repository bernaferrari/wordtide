import type { Level } from '../src/game/types.ts'
import { buttons, readSave } from './browser.ts'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { dayIndex, dayKey, days, archive, weekTitles } from '../src/game/daily.ts'
import { analyze, canPlace, samePlacement } from '../src/game/rules.ts'
import { getHint } from '../src/game/hints.ts'
import { otherLine } from '../src/game/otherLine.ts'
import { decisionSignature, discoveries, storyGraph } from './story-graph.ts'

declare const window: Window & { copied?: string }

const signatures = new Set<string>()
const week = days.slice(0, 7)
assert.equal(days.length, weekTitles.length * 7)
assert(days.length >= 56)
assert.equal(dayIndex('sat', new Date(2030, 0, 1)), 5)
assert.equal(dayIndex('invalid', new Date(2026, 11, 28)), 7)
assert.equal(dayIndex(null, new Date(2026, 11, 20, 23, 59)), days.length - 1)
assert.equal(dayIndex(null, new Date(2026, 11, 21 + days.length)), 0)
for (let i = 0; i < days.length; i++) {
  const now = new Date(2026, 11, 21 + i)
  const weeks = archive(now)
  assert.equal(weeks.at(-1)?.week, Math.floor(i / 7))
  assert.equal(new Set(weeks.map(w => w.week)).size, weekTitles.length)
}

for (const [i, { level, reverse, nudge }] of days.entries()) {
  for (const word of nudge.match(/[A-Z]{2,}/g) ?? [])
    assert(level.words.includes(word), level.title + ' mentions ' + word)
  assert.equal(dayIndex('', new Date(2026, 11, 21 + i)), i)
  assert.equal(dayIndex(dayKey(i)), i)
  if (i % 7 !== 6)
    assert(
      level.words.some(word => days[i + 1].level.words.includes(word)),
      level.title,
    )
  assert(level.start.every((p, n) => canPlace(level, level.start, n, p)))
  assert(!analyze(level, level.start).won)
  const graph = storyGraph(level)
  signatures.add(decisionSignature(discoveries(level), graph))
  assert.equal(graph.solutions, reverse ? 2 : 1, level.title)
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
console.log(
  days.length,
  'daily boards,',
  signatures.size,
  'distinct decisions,',
  days.filter(d => d.reverse).length,
  'alternate readings',
)
assert(signatures.size >= days.length * 0.8)
for (const i of weekTitles.keys()) {
  assert(
    days.slice(i * 7, (i + 1) * 7).some(day => day.reverse),
    weekTitles[i] + ' has no second reading',
  )
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const path = process.env.WORDTIDE_HTML ?? fileURLToPath(new URL('../Wordtide.html', import.meta.url))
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
      await page.keyboard.press('Shift+h')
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
  const today = dayIndex(null)
  assert.equal(await page.locator('h1').textContent(), days[today].level.title)
  await click('Wordtide menu')
  await click('Previous week')
  assert.equal(await page.locator('.level-list button').count(), 7)
  const monday = archive().at(-2)!.week * 7
  await page.locator('[data-level="' + monday + '"]').tap()
  await page.getByRole('heading', { name: days[monday].level.title, exact: true }).waitFor()
  assert.equal(page.url(), home + '?daily=' + dayKey(monday))
  await page.reload()
  assert.equal(await page.locator('h1').textContent(), days[monday].level.title)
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
      await button('Hint').waitFor()
      const attempt = otherLine(reverse, level)
      const game = async () => (await page.evaluate(readSave, 'wordtide.blue-trail.1')).games[id]
      assert.deepEqual((await game()).board, attempt.start)
      assert(await button('Undo').isDisabled())
      await page.keyboard.press('Shift+h')
      await click('Place')
      const midway = await game()
      assert.equal(midway.history.length, 1)
      await page.reload()
      await click('Reset')
      assert.deepEqual((await game()).board, attempt.start)
      await click('Undo')
      assert.deepEqual((await game()).board, midway.board)
      await solve(reverse)
      assert.match((await page.locator('.win .eyebrow').textContent()) ?? '', /Both lines/)
    }
  }
  await click('Read the week')
  await page.getByRole('link', { name: 'Main story' }).waitFor()
  assert.equal(await page.locator('.journal p').count(), 7)
  for (const [i, day] of week.entries()) {
    if (!day.reverse) continue
    const line = page.locator('.journal p').nth(i)
    assert.match((await line.textContent()) ?? '', new RegExp(day.level.line))
    await line.locator('button').tap()
    assert.match((await line.textContent()) ?? '', new RegExp(day.reverse.line))
  }
  await click('Archive')
  assert.equal(await page.locator('[data-solved]').count(), 7)
  await page.locator('[data-level="0"]').tap()
  await page.locator('.win').waitFor()
  assert.equal(await page.locator('.poem').getAttribute('aria-label'), week[0].reverse?.line)
  assert.equal(await page.evaluate(() => localStorage.getItem('wordtide.progress.1')), null)

  // Catch up on an archived week. A shared word survives the transition,
  // and only an explicit replay clears the saved board.
  const start = today >= 7 && today < 14 ? 14 : 7
  await page.goto(home + '?daily=' + dayKey(start))
  await solve(days[start].level)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const shared = await button('Next day').evaluate(el => {
    ;(el as HTMLButtonElement).click()
    return Array.from(document.querySelectorAll('[data-carry] em'), e => e.textContent)
      .join('')
      .toUpperCase()
  })
  assert(days[start].level.words.includes(shared) && days[start + 1].level.words.includes(shared))
  await page.getByRole('heading', { name: days[start + 1].level.title, exact: true }).waitFor()
  assert.equal(page.url(), home + '?daily=' + dayKey(start + 1))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await click('Wordtide menu')
  await page.locator('[data-level="' + start + '"]').tap()
  await button('Next day').waitFor()
  await click('Replay')
  await button('Hint').waitFor()
  assert.equal(await page.locator('.board-shell.solved').count(), 0)
  await page.goto(home + '?daily=' + dayKey(days.length - 1))
  await solve(days.at(-1)!.level)
  await click('Copy link')
  assert.equal(await page.evaluate(() => window.copied), home + '?daily=' + dayKey(days.length - 1))
  await page.goto(home + '?classic')
  await button('Turn on sound').waitFor()
  await click('Wordtide menu')
  await page.getByRole('link', { name: 'Daily puzzle' }).tap()
  await page.getByRole('heading', { name: days[today].level.title, exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('Daily archive, pinned links, journal, main-menu entrance and isolated saves passed.')
} finally {
  await browser.close()
}
