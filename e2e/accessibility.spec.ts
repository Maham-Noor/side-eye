import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, failedAnswer, fakeReviews, lookButton, lookPanel, reportAnswer, stageButton, test } from './helpers'

async function check(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(', ')}`)).toEqual([])
}

// One scan per test: a scan takes several seconds, and separate tests run at the same time.

test('home, empty', async ({ page }) => {
  await page.goto('/')
  await check(page)
})

test('home, after a refused address', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Link to a web page').fill('nope')
  await page.keyboard.press('Enter')
  await expect(page.getByText('That is not a web address we can open.')).toBeVisible()
  await check(page)
})

test('home, finished', async ({ page }) => {
  await fakeReviews(page, { chunks: reportAnswer })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await expect(lookButton(page)).toHaveAttribute('data-mood', 'success')
  await expect(page.getByRole('button', { name: 'Save page' })).toBeVisible()
  await page.waitForTimeout(800)
  await check(page)
})

test('home, after a failure', async ({ page }) => {
  await fakeReviews(page, { chunks: failedAnswer })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-error')
  await page.waitForTimeout(500)
  await check(page)
})

test('tool lab, all four states', async ({ page }) => {
  await page.goto('/tool')
  await expect(lookPanel(page)).toHaveCount(4)
  await check(page)
})

test('lab, at rest', async ({ page }) => {
  await page.goto('/lab')
  await check(page)
})

test('lab, after a failure', async ({ page }) => {
  await page.goto('/lab')
  await page.getByRole('button', { name: 'Make it fail' }).click()
  await expect(stageButton(page)).toHaveAttribute('data-mood', 'error')
  await page.waitForTimeout(500)
  await check(page)
})

test('lab, disabled', async ({ page }) => {
  await page.goto('/lab')
  await page.getByRole('switch', { name: 'Disabled' }).click()
  await page.waitForTimeout(500)
  await check(page)
})

test.describe('small screens', () => {
  test.use({ expectedError: '404' })
test('nothing overflows on a 320 px screen, and targets are big enough', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of ['/?page=example.com', '/', '/lab', '/tool', '/nowhere']) {
    await page.goto(path)
    const report = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      // `clip` hides overflow from scrollWidth, so look at the elements as well.
      wide: [...document.querySelectorAll('main p, main h1, main h2, main h3, main button, main input, main li')]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
        .map((el) => el.textContent),
      small: [...document.querySelectorAll('button, header a')]
        .filter((el) => el.getBoundingClientRect().height < 44)
        .map((el) => el.textContent),
    }))
    expect(report, path).toEqual({ overflow: 0, wide: [], small: [] })
  }
})
})
