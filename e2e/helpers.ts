import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { test as base, expect, type Page } from '@playwright/test'
import type { UIMessageChunk } from 'ai'

/** Fails any test during which the page logs an error, except one it says it expects. */
export const test = base.extend<{ expectedError: string | undefined; noErrors: void }>({
  expectedError: [undefined, { option: true }],
  noErrors: [
    async ({ page, expectedError }, use) => {
      const errors: string[] = []
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      page.on('pageerror', (error) => errors.push(error.message))
      await use()
      expect(errors.filter((error) => !expectedError || !error.includes(expectedError))).toEqual([])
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

type FakeAnswer = { chunks?: UIMessageChunk[]; status?: number; headers?: Record<string, string>; delay?: number }

const call = { toolCallId: '1', toolName: 'inspectPage' }
const opening: UIMessageChunk[] = [
  { type: 'start' },
  { type: 'start-step' },
  { type: 'tool-input-start', ...call },
  {
    type: 'tool-input-available',
    ...call,
    input: { url: 'https://example.com/', hunch: 'Twenty-five words and a shrug.' },
  },
]

export { opening }
export const reportAnswer: UIMessageChunk[] = [
  ...opening,
  {
    type: 'tool-output-available',
    toolCallId: '1',
    output: {
      url: 'https://example.com/',
      title: 'Example Domain',
      words: 25,
      seconds: 0.4,
      score: 57,
      findings: [
        { check: 'Headline', judgement: 'ouch', found: 'No main heading.', fix: 'Give the page one h1.' },
        { check: 'Share picture', judgement: 'meh', found: 'Shared links will look empty.', fix: 'Add an og:image.' },
        { check: 'Language', judgement: 'fine', found: 'Declared as “en”.' },
      ],
    },
  },
  { type: 'text-start', id: 'a' },
  { type: 'text-delta', id: 'a', delta: 'A page that apologises ' },
  { type: 'text-delta', id: 'a', delta: 'for being an example.' },
  { type: 'text-end', id: 'a' },
  { type: 'finish' },
]

export const failedAnswer: UIMessageChunk[] = [
  ...opening,
  { type: 'tool-output-error', toolCallId: '1', errorText: 'The page took too long to answer.' },
  { type: 'finish' },
]

/**
 * Stands in for the review route, so browser tests need no key and no internet.
 * Answers in turn, and repeats the last one. Returns the addresses it was sent.
 */
export async function fakeReviews(page: Page, ...answers: FakeAnswer[]) {
  const asked: string[] = []
  await page.route('**/api/review', async (route) => {
    const { chunks = [], status = 200, headers, delay = 0 } = answers[Math.min(asked.length, answers.length - 1)] ?? {}
    asked.push((route.request().postDataJSON() as { url: string }).url)
    await new Promise((resolve) => setTimeout(resolve, delay))
    // The look may have been stopped while waiting.
    if (page.isClosed()) return
    await route.fulfill({
      status,
      contentType: 'text/event-stream',
      headers: { 'x-vercel-ai-ui-message-stream': 'v1', ...headers },
      body: status === 200 ? chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join('') + 'data: [DONE]\n\n' : '<html>Oops</html>',
    })
  })
  return asked
}

/**
 * A real connection that really breaks: sends some of an answer, then destroys
 * the socket. The first look breaks and later ones finish.
 */
export async function breakConnection(page: Page, sent: UIMessageChunk[]) {
  let looks = 0
  const server = createServer((_request, response) => {
    const isBroken = looks++ === 0
    response.writeHead(200, { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' })
    for (const chunk of isBroken ? sent : reportAnswer) response.write(`data: ${JSON.stringify(chunk)}\n\n`)
    if (isBroken) setTimeout(() => response.destroy(), 2500)
    else response.end('data: [DONE]\n\n')
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  await page.route('**/api/review', (route) => route.continue({ url: `http://127.0.0.1:${port}/` }))
  page.on('close', () => server.close())
}

export const lookPanel = (page: Page) => page.locator('[data-view]')
export const lookButton = (page: Page) => page.locator('form [data-mood]')
export const stageButton = (page: Page) => page.getByTestId('stage-button').locator('[data-mood]')
