import { demoDelay, simulateReview } from './simulated-review'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const url = 'https://example.com/'

test('success and failure can each be asked for', async () => {
  const good = expect(simulateReview(url, { outcome: 'success' })).resolves.toMatchObject({ url })
  const bad = expect(simulateReview(url, { outcome: 'failure' })).rejects.toThrow(/page|connection/)
  await vi.advanceTimersByTimeAsync(demoDelay.max)
  await Promise.all([good, bad])
})

test.each([
  [0.1, 'rejected'],
  [0.5, 'fulfilled'],
])('left to chance, a roll of %s is %s', async (roll, status) => {
  vi.spyOn(Math, 'random').mockReturnValue(roll)
  const result = Promise.allSettled([simulateReview(url)])
  await vi.advanceTimersByTimeAsync(demoDelay.max)
  expect((await result)[0].status).toBe(status)
})

test('stops when it is aborted', async () => {
  const controller = new AbortController()
  const result = expect(simulateReview(url, { signal: controller.signal })).rejects.toThrow('Stopped')
  controller.abort()
  await result
  expect(vi.getTimerCount()).toBe(0)
})
