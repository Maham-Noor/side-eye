import { expect, lookButton, rollDice, test } from './helpers'

test('a link goes in, the button runs its full cycle, and the page can be saved', async ({ page }) => {
  await rollDice(page, 0.9)
  await page.goto('/')
  const button = lookButton(page)
  await expect(button).toHaveAccessibleName('Paste a link first')

  await page.getByLabel('Link to a web page').fill('example.com')
  await expect(button).toHaveAccessibleName('Give it the side-eye')
  await page.keyboard.press('Enter')
  await expect(button).toHaveAccessibleName('Looking…')
  await expect(button).toHaveAccessibleName('Seen it')
  await expect(page.getByText('Finished a simulated look at example.com')).toBeVisible()
  await expect(button).toHaveAccessibleName('Give it the side-eye')

  await page.getByRole('button', { name: 'Save page' }).click()
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'example.com' }).click()
  await expect(page.getByLabel('Link to a web page')).toHaveValue('example.com')
})

test('a failure explains itself and can be retried', async ({ page }) => {
  await rollDice(page, 0.1)
  await page.goto('/?page=example.com')
  const button = lookButton(page)
  await button.click()
  await expect(button).toHaveAccessibleName('Try again')
  await expect(page.getByText('Nothing was lost, so try again.')).toBeVisible()

  await page.evaluate(() => {
    Math.random = () => 0.9
  })
  await button.click()
  await expect(button).toHaveAccessibleName('Seen it')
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
  await rollDice(page, 0.9)
  await page.goto('/?page=example.com')
  await lookButton(page).click()
  await page.getByRole('button', { name: 'Copy link' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  await page.goto(link)
  await expect(page.getByLabel('Link to a web page')).toHaveValue('example.com')
})
