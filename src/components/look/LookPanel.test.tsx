import { act, render, screen, within } from '@testing-library/react'
import type { PageReport } from '@/ai/inspect-page'
import { MotionProvider } from '@/components/MotionProvider'
import type { Look } from '@/lib/use-review'
import { LookPanel } from './LookPanel'

const url = 'https://example.com/shop'
const call = { type: 'tool-inspectPage', toolCallId: '1' } as const
const input = { url, hunch: 'All shop, no window.' }
const base: Look = { url, verdict: '', isFinished: false }

const smallest: PageReport = {
  url,
  words: 0,
  seconds: 0.2,
  score: 0,
  findings: [{ check: 'Title', judgement: 'ouch', found: 'There is none.' }],
}

const draw = (look: Partial<Look>, props = {}) =>
  render(
    <MotionProvider>
      <LookPanel look={{ ...base, ...look }} {...props} />
    </MotionProvider>,
  )
const panel = () => screen.getByRole('article', { name: 'Look at example.com/shop' })
const withReport = (report: Partial<PageReport>, look: Partial<Look> = {}) =>
  draw({
    part: { ...call, state: 'output-available', input, output: { ...smallest, ...report } },
    isFinished: true,
    ...look,
  })

test('before the AI answers, and while it writes the input, it says it is preparing', () => {
  const { unmount } = draw({})
  expect(panel()).toHaveAttribute('data-view', 'input-streaming')
  expect(panel()).toHaveAttribute('aria-busy', 'true')
  unmount()

  draw({ part: { ...call, state: 'input-streaming', input: { url: 'https://exam', hunch: 'All sh' } } })
  expect(panel()).toHaveTextContent('Working out where to look')
  expect(panel()).not.toHaveTextContent('All sh')
})

test('shows the complete input in words, with or without a hunch', () => {
  const { unmount } = draw({ part: { ...call, state: 'input-available', input } })
  expect(panel()).toHaveAttribute('data-view', 'input-available')
  expect(panel()).toHaveTextContent('https://example.com/shop')
  expect(panel()).toHaveTextContent('All shop, no window.')
  unmount()

  draw({ part: { ...call, state: 'input-available', input: { url } } })
  expect(panel()).not.toHaveTextContent('First hunch')
})

test('draws a report, worst findings apart from the good ones', () => {
  withReport(
    {
      title: 'Shop',
      headline: 'Buy things',
      words: 1200,
      score: 72,
      findings: [
        { check: 'Pictures', judgement: 'ouch', found: '3 of 4 have no description.', fix: 'Add alt text.' },
        { check: 'Phones', judgement: 'fine', found: 'Set up for small screens.' },
      ],
    },
    { verdict: 'Nice shop.' },
  )
  expect(panel()).toHaveTextContent('72 out of 100')
  expect(panel()).toHaveTextContent('Nice shop.')
  expect(panel()).toHaveTextContent('It calls itself “Shop” and opens with “Buy things”. Read 1,200 words')
  expect(within(screen.getByRole('list', { name: 'To fix' })).getByRole('listitem')).toHaveTextContent('Add alt text.')
  expect(within(screen.getByRole('list', { name: 'Fine already' })).getByRole('listitem')).toHaveTextContent('Phones.')
})

test('missing optional fields are left out and nothing reads "undefined"', () => {
  withReport({})
  expect(panel()).toHaveTextContent('It has no title. Read 0 words in 0.2 seconds.')
  expect(panel()).toHaveTextContent('The critic is lost for words, but the findings stand.')
  expect(panel()).not.toHaveTextContent(/undefined|null|NaN/)
})

test('a very fast page does not claim to take no time', () => {
  withReport({ seconds: 0.046 })
  expect(panel()).toHaveTextContent('in under 0.1 seconds.')
})

test('a report can have nothing to fix, or nothing at all', () => {
  const { unmount } = withReport({ findings: [{ check: 'Title', judgement: 'fine', found: 'Good.' }] })
  expect(panel()).toHaveTextContent('Nothing to complain about.')
  unmount()
  withReport({ findings: [] })
  expect(panel()).toHaveTextContent('There was nothing on this page to measure.')
})

test('a failure gives the reason and a way out, whether or not the tool ever ran', () => {
  const failure = { kind: 'other', message: 'The page took too long to answer.' } as const
  const { unmount } = draw(
    { part: { ...call, state: 'output-error', input, errorText: failure.message }, failure, isFinished: true },
    { recovery: <button>Look again</button> },
  )
  expect(panel()).toHaveAttribute('data-view', 'output-error')
  expect(panel()).toHaveTextContent(failure.message)
  expect(screen.getByRole('button', { name: 'Look again' })).toBeVisible()
  unmount()

  draw({ failure: { kind: 'away', message: 'The critic is not connected yet.' }, isFinished: true })
  expect(panel()).toHaveTextContent('The critic is not connected yet.')
})

test('a verdict that was cut off says so, and keeps the report', () => {
  withReport({}, { verdict: 'Nice page, but', isCutShort: true })
  expect(panel()).toHaveTextContent(/Nice page, but…\s*The critic was cut off there\./)
  expect(screen.getByRole('list', { name: 'To fix' })).toBeVisible()
})

test('a slow look says so, and can be stopped only while it runs', () => {
  vi.useFakeTimers()
  const onStop = vi.fn()
  const { unmount } = draw({}, { onStop })
  expect(panel()).not.toHaveTextContent('Still going.')
  act(() => vi.advanceTimersByTime(7100))
  expect(panel()).toHaveTextContent('Still going.')
  screen.getByRole('button', { name: 'Stop' }).click()
  expect(onStop).toHaveBeenCalledOnce()
  unmount()
  vi.useRealTimers()

  draw({ part: { ...call, state: 'output-available', input, output: smallest }, isFinished: true }, { onStop })
  expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull()
})
