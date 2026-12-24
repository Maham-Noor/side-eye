import { act, renderHook } from '@testing-library/react'
import { useAction } from './use-action'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

test('shows loading for a minimum time, then success, then rests', async () => {
  const { result } = renderHook(() => useAction(async () => 'done'))
  act(() => void result.current.run(undefined))
  expect(result.current.phase).toBe('loading')
  await pass(499)
  expect(result.current.phase).toBe('loading')
  await pass(1)
  expect(result.current.phase).toBe('success')
  await pass(1600)
  expect(result.current.phase).toBe('idle')
})

test('many clicks in the same moment start one job', async () => {
  const job = vi.fn(async () => {})
  const { result } = renderHook(() => useAction(job))
  let accepted: boolean[] = []
  act(() => {
    accepted = Array.from({ length: 12 }, () => result.current.run(undefined))
  })
  expect(accepted.filter(Boolean)).toHaveLength(1)
  await pass(500)
  expect(job).toHaveBeenCalledTimes(1)
})

test('a failed job can be run again', async () => {
  const job = vi.fn().mockRejectedValueOnce(new Error('No answer')).mockResolvedValueOnce('done')
  const { result } = renderHook(() => useAction(job))
  act(() => void result.current.run(undefined))
  await pass(500)
  expect(result.current).toMatchObject({ phase: 'error', errorMessage: 'No answer' })
  await pass(10_000)
  expect(result.current.phase).toBe('error')
  act(() => void result.current.run(undefined))
  await pass(500)
  expect(result.current.phase).toBe('success')
})

test('a job that throws straight away counts as a failure', async () => {
  const { result } = renderHook(() =>
    useAction(() => {
      throw new Error('Broken')
    }),
  )
  act(() => void result.current.run(undefined))
  await pass(500)
  expect(result.current.errorMessage).toBe('Broken')
})

test('reset aborts the job and ignores its late answer', async () => {
  let signal: AbortSignal | undefined
  const { result } = renderHook(() =>
    useAction(async (_: undefined, s) => {
      signal = s
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }),
  )
  act(() => void result.current.run(undefined))
  act(() => result.current.reset())
  expect(signal?.aborted).toBe(true)
  await pass(5000)
  expect(result.current.phase).toBe('idle')
})
