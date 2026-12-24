import { expect, failedAnswer, fakeReviews, lookButton, lookPanel, reportAnswer, test } from './helpers'

test('a link goes in, the tool call shows each state, and the page can be saved', async ({ page }) => {
  const asked = await fakeReviews(page, { chunks: reportAnswer })
  await page.goto('/')
  const button = lookButton(page)
  await expect(button).toHaveAccessibleName('Paste a link first')

  await page.getByLabel('Link to a web page').fill('example.com')
  await expect(button).toHaveAccessibleName('Give it the side-eye')
  await page.keyboard.press('Enter')
  await expect(button).toHaveAccessibleName('Looking…')

  const panel = lookPanel(page)
  await expect(panel).toHaveAttribute('data-view', 'input-streaming')
  await expect(panel).toContainText('Working out where to look')
  await expect(panel).toHaveAttribute('data-view', 'input-available')
  await expect(panel).toContainText('Twenty-five words and a shrug.')
  await expect(panel).toHaveAttribute('data-view', 'output-available')
  await expect(panel).toContainText('A page that apologises for being an example.')
  await expect(panel.getByRole('list', { name: 'To fix' }).getByRole('listitem')).toHaveCount(2)
  await expect(panel).not.toContainText(/undefined|null|NaN|[{}]/)
  expect(asked).toEqual(['https://example.com/'])

  await expect(button).toHaveAccessibleName('Seen it')
  await expect(button).toHaveAccessibleName('Give it the side-eye')

  await page.getByRole('button', { name: 'Save page' }).click()
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible()
  await page.reload()
  await page.getByRole('region', { name: 'Saved for later' }).getByRole('button', { name: 'example.com' }).click()
  await expect(page.getByLabel('Link to a web page')).toHaveValue('example.com')
})

test('a failure explains itself and can be retried from the panel', async ({ page }) => {
  const asked = await fakeReviews(page, { chunks: failedAnswer }, { chunks: reportAnswer })
  await page.goto('/?page=example.com')
  const button = lookButton(page)
  await button.click()
  await expect(button).toHaveAccessibleName('Try again')
  const panel = lookPanel(page)
  await expect(panel).toHaveAttribute('data-view', 'output-error')
  await expect(panel).toContainText('The page took too long to answer.')

  await page.getByRole('button', { name: 'Change the address' }).click()
  await expect(page.getByLabel('Link to a web page')).toBeFocused()

  await page.getByRole('button', { name: 'Look again' }).click()
  await expect(panel).toHaveAttribute('data-view', 'output-available')
  await expect(button).toHaveAccessibleName('Seen it')
  expect(asked).toHaveLength(2)
})

test.describe('when the route itself fails', () => {
  test.use({ expectedError: 'Failed to load resource' })

  for (const [status, message] of [
    [503, 'The critic is not connected yet.'],
    [504, 'The critic lost its train of thought.'],
  ] as const) {
    test(`${status} is explained without showing the raw answer`, async ({ page }) => {
      await fakeReviews(page, { status })
      await page.goto('/?page=example.com')
      await lookButton(page).click()
      await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-error')
      await expect(lookPanel(page)).toContainText(message)
      await expect(page.locator('body')).not.toContainText('Oops')
    })
  }
})

test('typing a new address drops the look that is running', async ({ page }) => {
  await fakeReviews(page, { chunks: reportAnswer })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await expect(lookPanel(page)).toHaveAttribute('data-view', 'output-available')
  await page.getByLabel('Link to a web page').fill('example.org')
  await expect(lookPanel(page)).toHaveCount(0)
  await expect(lookButton(page)).toHaveAccessibleName('Give it the side-eye')
})

test('an address that cannot work is refused before anything runs', async ({ page }) => {
  await page.goto('/')
  const field = page.getByLabel('Link to a web page')

  // Forced, because Playwright will not click something marked as disabled.
  await lookButton(page).click({ force: true })
  await expect(field).toBeFocused()

  await field.fill('not a link')
  await page.keyboard.press('Enter')
  await expect(page.getByText('That is not a web address we can open.')).toBeVisible()
  await expect(lookButton(page)).toHaveAttribute('data-mood', /idle|alert/)
})

test('the button never touches the border of the link box', async ({ page }) => {
  await page.goto('/?page=example.com')
  const gaps = () =>
    page.evaluate(() => {
      const box = document.querySelector('form')!.getBoundingClientRect()
      const button = document.querySelector('form [data-mood]')!.getBoundingClientRect()
      return Math.min(button.top - box.top, box.bottom - button.bottom, box.right - button.right)
    })
  expect(await gaps()).toBeGreaterThanOrEqual(12)
  await lookButton(page).hover()
  await page.waitForTimeout(500)
  expect(await gaps()).toBeGreaterThanOrEqual(12)
})

test('while typing, the outline goes around the whole box and not up against the button', async ({ page }) => {
  await page.goto('/')
  const field = page.getByLabel('Link to a web page')
  await field.click()
  await expect(field).toHaveCSS('outline-style', 'none')
  await expect(page.locator('form')).toHaveCSS('outline-style', 'solid')
  await expect(page.locator('form')).toHaveCSS('outline-width', '3px')
  const [input, button] = [await field.boundingBox(), await lookButton(page).boundingBox()]
  const isSideBySide = Math.abs(input!.y - button!.y) < 10
  if (isSideBySide) expect(button!.x - (input!.x + input!.width)).toBeGreaterThanOrEqual(16)

  await lookButton(page).focus()
  await expect(page.locator('form')).toHaveCSS('outline-style', 'none')
})

test('copies a link that fills the page in for someone else', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await fakeReviews(page, { chunks: reportAnswer })
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await page.getByRole('button', { name: 'Copy link' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  await page.goto(link)
  await expect(page.getByLabel('Link to a web page')).toHaveValue('example.com')
})
