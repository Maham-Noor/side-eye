import type { Page } from '@playwright/test'
import { expect, stageButton, test } from './helpers'

test('both outcomes can be asked for, and an error waits for a retry', async ({ page }) => {
  await page.goto('/lab')
  const button = stageButton(page)
  await page.getByRole('button', { name: 'Make it succeed' }).click()
  await expect(button).toHaveAttribute('data-mood', 'loading')
  await expect(button).toHaveAttribute('data-mood', 'success')
  await expect(button).toHaveAttribute('data-mood', 'idle')

  await page.getByRole('button', { name: 'Make it fail' }).click()
  await expect(button).toHaveAttribute('data-mood', 'error')
  await page.waitForTimeout(2000)
  await expect(button).toHaveAttribute('data-mood', 'error')
  await button.click()
  await expect(button).toHaveAttribute('data-mood', 'loading')
})

test('success throws confetti that cleans up after itself, and failure does not', async ({ page }) => {
  await page.goto('/lab')
  const confetti = page.locator('[data-confetti]')
  await page.getByRole('button', { name: 'Make it succeed' }).click()
  await expect(confetti).toHaveCount(1)
  await expect(confetti).toHaveCSS('pointer-events', 'none')
  await expect(confetti).toHaveCount(0)

  await page.getByRole('button', { name: 'Make it fail' }).click()
  await expect(stageButton(page)).toHaveAttribute('data-mood', 'error')
  await expect(confetti).toHaveCount(0)
})

test('twelve fast clicks start one job', async ({ page }) => {
  await page.goto('/lab')
  await stageButton(page).click({ clickCount: 12 })
  await expect(page.getByTestId('clicks')).toHaveText('12')
  await expect(page.getByTestId('runs')).toHaveText('1')
})

test('works from the keyboard and keeps focus the whole way', async ({ page }) => {
  await page.goto('/lab')
  const button = stageButton(page)
  await page.getByRole('link', { name: 'Button lab' }).focus()
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  await expect(button).toHaveAttribute('data-mood', 'alert')
  expect(await button.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe('3px')

  await page.keyboard.press('Enter')
  await expect(button).toHaveAttribute('data-mood', 'loading')
  await expect(button).toBeFocused()
  await expect(button).toHaveAttribute('data-mood', /success|error/)
  await expect(button).toBeFocused()
})

test('keeps its size in every state and never shifts the page', async ({ page }) => {
  await page.goto('/lab')
  await page.evaluate(() => {
    const seen = window as unknown as { shift: number; sizes: Set<string> }
    seen.shift = 0
    seen.sizes = new Set()
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) seen.shift += (entry as unknown as { value: number }).value
    }).observe({ type: 'layout-shift' })
    const button = document.querySelector<HTMLElement>('[data-testid=stage-button] [data-mood]')!
    const measure = () => {
      seen.sizes.add(`${button.offsetWidth}x${button.offsetHeight}`)
      requestAnimationFrame(measure)
    }
    measure()
  })
  await page.getByRole('button', { name: 'Make it succeed' }).click()
  await expect(stageButton(page)).toHaveAttribute('data-mood', 'success')
  await expect(stageButton(page)).toHaveAttribute('data-mood', 'idle')
  await page.getByRole('button', { name: 'Make it fail' }).click()
  await expect(stageButton(page)).toHaveAttribute('data-mood', 'error')
  const seen = await page.evaluate(() => {
    const { shift, sizes } = window as unknown as { shift: number; sizes: Set<string> }
    return { shift, sizes: sizes.size }
  })
  expect(seen).toEqual({ shift: 0, sizes: 1 })
})

test('settles cleanly after the mouse darts in and out', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no hover')
  await page.goto('/lab')
  const button = stageButton(page)
  const box = (await button.boundingBox())!
  const styles = () =>
    button.evaluate((el) =>
      [el, ...el.querySelectorAll('span, svg')].map((part) => {
        const { transform, opacity } = getComputedStyle(part)
        return `${transform} ${opacity}`
      }),
    )
  const before = await styles()
  for (let i = 0; i < 10; i++) {
    await page.mouse.move(box.x + 30 + i * 10, box.y + box.height / 2)
    await page.mouse.move(box.x + 30, box.y - 80)
  }
  await expect(button).toHaveAttribute('data-mood', 'idle')
  await expect.poll(styles).toEqual(before)
})

test('every state stands out from the dark panel behind it', async ({ page }) => {
  await page.goto('/lab')
  const face = stageButton(page).locator('.overflow-hidden').first()
  const panel = page.getByRole('region', { name: 'Poke it' })
  const background = await panel.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(await face.evaluate((el) => getComputedStyle(el).borderColor)).not.toBe(background)

  await page.getByRole('button', { name: 'Make it succeed' }).click()
  await expect(stageButton(page)).toHaveAttribute('data-mood', 'success')
  const current = await face.evaluate((el) =>
    getComputedStyle(el.querySelector('.bg-mint')!).backgroundColor,
  )
  expect(current).not.toBe(background)
})

/** How many parts of the button change position while loading, which lasts 2.4 s here. */
async function movingParts(page: Page) {
  await page.evaluate(() => {
    Math.random = () => 0.9
  })
  await page.getByRole('button', { name: 'Make it succeed' }).click()
  await expect(stageButton(page)).toHaveAttribute('data-mood', 'loading')
  return stageButton(page).evaluate(async (button) => {
    const parts = [...button.querySelectorAll('span, svg')]
    const read = () => parts.map((part) => getComputedStyle(part).transform)
    await new Promise((resolve) => setTimeout(resolve, 100))
    const first = read()
    const moved = new Set<number>()
    for (let i = 0; i < 10; i++) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      read().forEach((value, index) => value !== first[index] && moved.add(index))
    }
    return moved.size
  })
}

test('moves while loading by default', async ({ page }) => {
  await page.goto('/lab')
  expect(await movingParts(page)).toBeGreaterThan(0)
})

test('with the system set to reduced motion nothing moves, but every state still shows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/lab')
  expect(await movingParts(page)).toBe(0)
  await expect(stageButton(page)).toHaveAccessibleName('Seen it')
  await expect(page.locator('[data-confetti]')).toHaveCount(0)
})

test("the lab's reduced motion switch does the same", async ({ page }) => {
  await page.goto('/lab')
  await page.getByRole('switch', { name: 'Reduced motion' }).click()
  expect(await movingParts(page)).toBe(0)
})
