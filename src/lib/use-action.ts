'use client'

import { useCallback, useEffect, useReducer, useRef } from 'react'
import { actionReducer, canStart, initialActionState } from './action-machine'
import { timings } from './motion'

type Options = {
  minimumLoadingMs?: number
  successHoldMs?: number
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Runs an async job through the action machine.
 *
 * `run` answers false when the click was ignored. It checks a ref and not React
 * state, because two clicks can land before React has drawn the first one.
 */
export function useAction<Input>(
  job: (input: Input, signal: AbortSignal) => Promise<unknown>,
  {
    minimumLoadingMs = timings.minimumLoadingMs,
    successHoldMs = timings.successHoldMs,
  }: Options = {},
) {
  const [state, dispatch] = useReducer(actionReducer, initialActionState)
  const phase = useRef(initialActionState.phase)
  const lastRunId = useRef(0)
  const controller = useRef<AbortController | null>(null)
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const stop = useCallback(() => {
    controller.current?.abort()
    controller.current = null
    clearTimeout(settleTimer.current)
    phase.current = 'idle'
  }, [])

  useEffect(() => stop, [stop])

  const run = useCallback(
    (input: Input) => {
      if (!canStart(phase.current)) return false

      const runId = ++lastRunId.current
      const current = new AbortController()
      controller.current = current
      phase.current = 'loading'
      dispatch({ type: 'start', runId })

      const finish = async () => {
        const [result] = await Promise.allSettled([
          // Inside a function, so a job that throws at once also counts as failed.
          (async () => job(input, current.signal))(),
          wait(minimumLoadingMs),
        ])
        if (current.signal.aborted) return

        if (result.status === 'rejected') {
          const { reason } = result
          phase.current = 'error'
          dispatch({
            type: 'fail',
            runId,
            message: reason instanceof Error ? reason.message : 'Something went wrong. Try again.',
          })
          return
        }

        phase.current = 'success'
        dispatch({ type: 'succeed', runId })
        settleTimer.current = setTimeout(() => {
          phase.current = 'idle'
          dispatch({ type: 'settle', runId })
        }, successHoldMs)
      }

      void finish()
      return true
    },
    [job, minimumLoadingMs, successHoldMs],
  )

  /** Drops whatever is happening and goes back to rest. */
  const reset = useCallback(() => {
    stop()
    dispatch({ type: 'reset' })
  }, [stop])

  return { ...state, run, reset }
}
