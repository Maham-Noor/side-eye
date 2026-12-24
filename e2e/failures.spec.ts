import {
  breakConnection, expect, failedAnswer, fakeReviews, lookButton, lookPanel, opening, reportAnswer, test,
} from './helpers'

// Every way a look can go wrong, caused on purpose. Only the tests know how to
// break things: the app has no switch for it.

test.describe('sabotage', () => {
  // The browser itself logs each failed request.
  test.use({ expectedError: 'Failed to load resource' })

  test('1. offline before sending, then back online', async ({ page, context }) => {
    await page.goto('/?page=example.com')
    await context.setOffline(true)
    await lookButton(page).click()
    await expect(lookPanel(page)).toContainText('No signal.')
    await expect(page.getByLabel('Link to a web page')).toHaveValue('example.com')

    await context.setOffline(false)
    await expect(lookPanel(page)).toContainText('We’re back.')
    await fakeReviews(page, { chunks: reportAnswer })
    await page.getByRole('button', { name: 'Look again' }).click()
    await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-available')
  })

  test('2a. the connection drops before the report', async ({ page }) => {
    await breakConnection(page, opening)
    await page.goto('/?page=example.com')
    await lookButton(page).click()
    await expect(lookPanel(page)).toHaveAttribute('data-view', 'input-available')
    await expect(lookPanel(page)).toContainText('Cut off.')
    await page.getByRole('button', { name: 'Look again' }).click()
    await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-available')
  })

  test('2b. the connection drops during the verdict, and the report stays', async ({ page }) => {
    await breakConnection(page, reportAnswer.slice(0, -3))
    await page.goto('/?page=example.com')
    await lookButton(page).click()
    await expect(lookPanel(page)).toContainText('The critic was cut off there.')
    await expect(lookPanel(page)).toContainText('A page that apologises')
    await expect(lookPanel(page).getByRole('list', { name: 'To fix' }).getByRole('listitem')).toHaveCount(2)
  })

  test('3. too many looks: counts down, holds the button, then lets you retry', async ({ page }) => {
    const asked = await fakeReviews(page, { status: 429, headers: { 'retry-after': '4' } }, { chunks: reportAnswer })
    await page.goto('/?page=example.com')
    await lookButton(page).click()
    await expect(lookPanel(page)).toContainText('Easy, tiger.')
    await expect(lookButton(page)).toHaveAccessibleName(/^Wait \d s$/)
    await lookButton(page).click()
    expect(asked).toHaveLength(1)

    await page.getByRole('button', { name: 'Look again' }).click()
    await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-available')
    expect(asked).toHaveLength(2)
  })
})

test('4. a scrambled report is thrown away, and the page survives', async ({ page }) => {
  const scrambled = [...opening, { type: 'tool-output-available' as const, toolCallId: '1', output: { score: 'NaN', findings: 'oops' } }]
  await fakeReviews(page, { chunks: [...scrambled, { type: 'finish' }] }, { chunks: reportAnswer })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await expect(lookPanel(page)).toContainText('Gibberish.')
  await page.getByRole('button', { name: 'Look again' }).click()
  await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-available')
})

test('5. the first visit offers something to press', async ({ page }) => {
  const asked = await fakeReviews(page, { chunks: reportAnswer })
  await page.goto('/')
  await page.getByRole('region', { name: 'Nothing in mind?' }).getByRole('button', { name: /^example\.com/ }).click()
  await expect(page.getByLabel('Link to a web page')).toHaveValue('example.com')
  await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-available')
  expect(asked).toEqual(['https://example.com/'])
})

test('6. a page with no words gets a blank state and not a score', async ({ page }) => {
  const blank = { url: 'https://example.com/', words: 0, seconds: 0.2, score: 20, findings: [] }
  await fakeReviews(page, { chunks: [...opening, { type: 'tool-output-available', toolCallId: '1', output: blank }, { type: 'finish' }] })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await expect(lookPanel(page)).toHaveAttribute('data-view', 'blank')
  await expect(lookPanel(page)).toContainText('found no words on it')
  await expect(page.getByRole('button', { name: 'Change the address' })).toBeVisible()
})

test('7. a slow look says so, and can be stopped', async ({ page }) => {
  await fakeReviews(page, { chunks: reportAnswer, delay: 60_000 })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await expect(lookPanel(page)).toContainText('Still going.', { timeout: 9000 })
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(lookPanel(page)).toHaveCount(0)
  await expect(page.getByLabel('Link to a web page')).toBeFocused()
  await expect(lookButton(page)).toHaveAccessibleName('Give it the side-eye')
})

test('8. hammering retry sends one look', async ({ page }) => {
  const asked = await fakeReviews(page, { chunks: failedAnswer }, { chunks: reportAnswer })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-error')
  await page.evaluate(() => {
    const again = [...document.querySelectorAll('button')].find((button) => button.textContent.includes('Look again'))
    const main = document.querySelector<HTMLElement>('form [data-mood]')
    for (let i = 0; i < 10; i++) {
      again?.click()
      main?.click()
    }
  })
  await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-available')
  expect(asked).toHaveLength(2)
})

test.describe('when drawing crashes', () => {
  test.use({ expectedError: 'sabotage' })

  test('9. the error page appears, and drawing again recovers', async ({ page }) => {
    await fakeReviews(page, { chunks: reportAnswer })
    await page.goto('/?page=example.com')
    await page.evaluate(() => {
      const real = Number.prototype.toLocaleString
      Object.assign(window, { repair: () => (Number.prototype.toLocaleString = real) })
      Number.prototype.toLocaleString = () => {
        throw new Error('sabotage')
      }
    })
    await lookButton(page).click()
    await expect(page.getByRole('heading', { name: 'We tripped.' })).toBeVisible()
    await page.evaluate(() => void (window as unknown as { repair: () => void }).repair())
    await page.getByRole('button', { name: 'Draw it again' }).click()
    await expect(page.getByLabel('Link to a web page')).toHaveValue('example.com')
  })
})

test.describe('a wrong address', () => {
  test.use({ expectedError: '404' })
  test('10. leads back home', async ({ page }) => {
    await page.goto('/nowhere')
    await page.getByRole('link', { name: 'Look at a real page' }).click()
    await expect(page.getByLabel('Link to a web page')).toBeVisible()
  })
})
