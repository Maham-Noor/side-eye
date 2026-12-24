/**
 * The rules of a button that does something. No React and no timers, so the
 * rules can be tested on their own.
 *
 *   idle ──start──▶ loading ──succeed──▶ success ──settle──▶ idle
 *                      ▲  └────fail────▶ error ───start───▶ loading
 *
 * Hover, focus and disabled are not phases. They depend on the pointer and the
 * form, and can come and go during any phase.
 */
export type ActionPhase = 'idle' | 'loading' | 'success' | 'error'

export type ActionState = {
  phase: ActionPhase
  /** Which attempt this is about. Answers from older attempts are ignored. */
  runId: number
  /** Why the last attempt failed, in words for the person using it. */
  errorMessage: string | null
}

export type ActionEvent =
  | { type: 'start'; runId: number }
  | { type: 'succeed'; runId: number }
  | { type: 'fail'; runId: number; message: string }
  | { type: 'settle'; runId: number }
  | { type: 'reset' }

export const initialActionState: ActionState = { phase: 'idle', runId: 0, errorMessage: null }

/** A new attempt may begin from rest or after a failure, and at no other time. */
export function canStart(phase: ActionPhase) {
  return phase === 'idle' || phase === 'error'
}

export function actionReducer(state: ActionState, event: ActionEvent): ActionState {
  if (event.type === 'reset') {
    return state.phase === 'idle' ? state : { ...state, phase: 'idle', errorMessage: null }
  }

  if (event.type === 'start') {
    if (!canStart(state.phase)) return state
    return { phase: 'loading', runId: event.runId, errorMessage: null }
  }

  if (event.runId !== state.runId) return state

  switch (event.type) {
    case 'succeed':
      return state.phase === 'loading' ? { ...state, phase: 'success' } : state
    case 'fail':
      return state.phase === 'loading'
        ? { ...state, phase: 'error', errorMessage: event.message }
        : state
    case 'settle':
      return state.phase === 'success' ? { ...state, phase: 'idle' } : state
  }
}
