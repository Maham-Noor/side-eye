import { actionReducer, initialActionState, type ActionEvent } from './action-machine'

const play = (...events: ActionEvent[]) => events.reduce(actionReducer, initialActionState)

test('goes from idle through loading and success back to idle', () => {
  const start: ActionEvent = { type: 'start', runId: 1 }
  const succeed: ActionEvent = { type: 'succeed', runId: 1 }
  expect(play(start).phase).toBe('loading')
  expect(play(start, succeed).phase).toBe('success')
  expect(play(start, succeed, { type: 'settle', runId: 1 }).phase).toBe('idle')
})

test('a failure keeps its message until the next attempt', () => {
  const failed = play({ type: 'start', runId: 1 }, { type: 'fail', runId: 1, message: 'No answer' })
  expect(failed).toEqual({ phase: 'error', runId: 1, errorMessage: 'No answer' })
  expect(actionReducer(failed, { type: 'start', runId: 2 })).toEqual({
    phase: 'loading',
    runId: 2,
    errorMessage: null,
  })
})

test('ignores a second start while loading and during success', () => {
  const loading = play({ type: 'start', runId: 1 })
  expect(actionReducer(loading, { type: 'start', runId: 2 })).toBe(loading)
  const success = actionReducer(loading, { type: 'succeed', runId: 1 })
  expect(actionReducer(success, { type: 'start', runId: 2 })).toBe(success)
})

test('ignores a late answer from an attempt that was reset or replaced', () => {
  const second = play({ type: 'start', runId: 1 }, { type: 'reset' }, { type: 'start', runId: 2 })
  expect(actionReducer(second, { type: 'succeed', runId: 1 })).toBe(second)
  expect(actionReducer(second, { type: 'fail', runId: 1, message: 'Late' })).toBe(second)
})

test('success cannot arrive without a start', () => {
  expect(play({ type: 'succeed', runId: 0 })).toBe(initialActionState)
})
