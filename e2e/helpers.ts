import { test as base, expect, type Page } from '@playwright/test'

/** Fails any test during which the page logs an error. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      page.on('pageerror', (error) => errors.push(error.message))
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** Fixes the demo's dice: 0.9 succeeds after 2.4 s, 0.1 fails after 1.1 s. */
export const rollDice = (page: Page, roll: number) =>
  page.addInitScript((value) => {
    Math.random = () => value
  }, roll)

export const lookButton = (page: Page) => page.locator('form [data-mood]')
export const stageButton = (page: Page) => page.getByTestId('stage-button').locator('[data-mood]')
