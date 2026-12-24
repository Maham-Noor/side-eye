import { z } from 'zod'
import type { PageReport } from '@/ai/inspect-page'

export type FailureKind = 'offline' | 'unreachable' | 'cut' | 'late' | 'wait' | 'away' | 'scrambled' | 'blank' | 'other'

export type Failure = {
  kind: FailureKind
  /** For the person using the app. */
  message: string
  /** When it makes sense to try again, if we know. */
  retryAt?: number
}

const messages: Record<Exclude<FailureKind, 'other'>, string> = {
  offline: 'You are offline. Your link is safe here until you are back.',
  unreachable: 'We could not reach the critic. Check your connection.',
  cut: 'The answer stopped halfway, before there was a report.',
  late: 'This was taking far too long, so we stopped.',
  wait: 'That is a lot of looks in one minute. The critic needs a breather.',
  away: 'The critic is not connected yet.',
  scrambled: 'The report came back scrambled, so we threw it away.',
  blank: 'We opened the page and found no words on it. It may need JavaScript, which the critic does not run.',
}

export const lostTrack = 'The critic lost its train of thought.'

export class ReviewError extends Error {
  override name = 'ReviewError'
  constructor(readonly failure: Failure) {
    super(failure.message)
  }
}

export function fail(kind: Exclude<FailureKind, 'other'>, retryAt?: number) {
  return new ReviewError({ kind, message: messages[kind], retryAt })
}

export const failWith = (message: string) => new ReviewError({ kind: 'other', message })

/** Reads the status and nothing else: a proxy in between can answer with anything. */
function fromResponse(response: Response) {
  if (response.status === 400) return failWith('That is not a web address we can open.')
  if (response.status === 429) {
    const seconds = Number(response.headers.get('retry-after')) || 30
    return fail('wait', Date.now() + Math.min(seconds, 120) * 1000)
  }
  if (response.status === 503) return fail('away')
  return failWith(lostTrack)
}

/** A fetch that fails in words. */
export const reviewFetch: typeof fetch = async (input, init) => {
  let response: Response
  try {
    response = await fetch(input, init)
  } catch (error) {
    if (init?.signal?.aborted) throw error
    throw fail(navigator.onLine ? 'unreachable' : 'offline')
  }
  if (!response.ok) throw fromResponse(response)
  return response
}

/** Explains whatever ended a chat before it had a report. */
export function explain(error: Error | undefined): ReviewError {
  if (!error) return fail('cut')
  if (error instanceof ReviewError) return error
  // The browser reports a connection lost while reading as a TypeError.
  if (error.name === 'TypeError') return fail(navigator.onLine ? 'cut' : 'offline')
  // Sent by our own route, which only passes on sentences written for people.
  if (error.name === 'Error') return failWith(error.message)
  // What is left are answers that could not be read.
  return fail('scrambled')
}

// The server has checked this already. Checked again because a broken report
// would take the whole page down while drawing. The type keeps the two in step.
const drawable: z.ZodType<PageReport> = z.object({
  url: z.string(),
  title: z.string().optional(),
  description: z.string().optional(),
  headline: z.string().optional(),
  opening: z.string().optional(),
  words: z.number(),
  seconds: z.number(),
  score: z.number(),
  findings: z.array(
    z.object({
      check: z.string(),
      judgement: z.enum(['fine', 'meh', 'ouch']),
      found: z.string(),
      fix: z.string().optional(),
    }),
  ),
})

/** Null when the report can be shown. */
export function reportFailure(output: unknown): ReviewError | null {
  const report = drawable.safeParse(output)
  if (!report.success) return fail('scrambled')
  return report.data.words === 0 ? fail('blank') : null
}
