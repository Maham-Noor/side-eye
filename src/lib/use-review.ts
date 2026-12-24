'use client'

import { Chat, useChat } from '@ai-sdk/react'
import { useCallback, useState } from 'react'
import type { ReviewMessage } from '@/ai/review'
import { PacedTransport } from './paced-transport'
import { explain, fail, failWith, reportFailure, reviewFetch, ReviewError, type Failure } from './review-failure'
import { useAction } from './use-action'

export type InspectPart = Extract<ReviewMessage['parts'][number], { type: 'tool-inspectPage' }>

/** One look at one page, from the first request to the last word. */
export type Look = {
  url: string
  /** The tool call. Missing until the AI starts one. */
  part?: InspectPart
  verdict: string
  /** False while anything is still arriving. */
  isFinished: boolean
  /** The report is complete, but the verdict stopped before its end. */
  isCutShort?: boolean
  /** Why there is no report. */
  failure?: Failure
}

/** The server gives up after 25 seconds, so this only catches a connection that went silent. */
export const GIVE_UP_MS = 40_000

const transport = new PacedTransport<ReviewMessage>({
  api: '/api/review',
  fetch: reviewFetch,
  prepareSendMessagesRequest: ({ body }) => ({ body: body ?? {} }),
})

function read(messages: ReviewMessage[]) {
  const parts = messages.findLast(({ role }) => role === 'assistant')?.parts ?? []
  return {
    part: parts.find((part) => part.type === 'tool-inspectPage'),
    verdict: parts.map((part) => (part.type === 'text' ? part.text : '')).join('').trim(),
  }
}

/** What the tool call itself says went wrong, as soon as it says so. */
function partFailure(part: InspectPart | undefined): ReviewError | null {
  if (part?.state === 'output-error') return failWith(part.errorText)
  if (part?.state === 'output-available') return reportFailure(part.output)
  return null
}

type Run = { url: string; chat: Chat<ReviewMessage>; failure?: Failure; isCutShort?: boolean }

const rest = (): Run => ({ url: '', chat: new Chat<ReviewMessage>({ transport }) })

/** Runs looks through the action machine, so the button and the panel agree. */
export function useReview() {
  // Every look gets a chat of its own. A retry sends only that one look again,
  // and a late answer cannot land in a newer look.
  const [current, setCurrent] = useState(rest)
  const { messages } = useChat({ chat: current.chat })

  const job = useCallback(async (url: string, signal: AbortSignal) => {
    let isComplete = false
    let isLate = false
    const chat = new Chat<ReviewMessage>({
      transport,
      onFinish: ({ finishReason }) => {
        isComplete = finishReason === 'stop' || finishReason === 'tool-calls'
      },
    })
    const note = (change: Partial<Run>) => setCurrent((run) => (run.chat === chat ? { ...run, ...change } : run))

    setCurrent({ url, chat })
    signal.addEventListener('abort', () => void chat.stop())
    const timer = setTimeout(() => {
      isLate = true
      void chat.stop()
    }, GIVE_UP_MS)
    await chat.sendMessage({ text: url }, { body: { url } })
    clearTimeout(timer)

    const { part } = read(chat.messages)
    const problem =
      partFailure(part) ??
      (part?.state === 'output-available' ? null : isLate ? fail('late') : explain(chat.error))
    if (problem) {
      note({ failure: problem.failure })
      throw problem
    }
    // With a report in hand, a missing verdict is a pity and not a failure.
    if (!isComplete) note({ isCutShort: true })
  }, [])

  const { phase, errorMessage, run, reset } = useAction(job)

  /** Stops the look that is running, if any, and forgets it. */
  const clear = useCallback(() => {
    reset()
    setCurrent((last) => (last.url ? rest() : last))
  }, [reset])

  const { part, verdict } = read(messages)
  const look: Look | null = current.url
    ? {
        url: current.url,
        part,
        verdict,
        isFinished: phase !== 'loading',
        isCutShort: current.isCutShort,
        failure: current.failure ?? partFailure(part)?.failure,
      }
    : null

  return { phase, errorMessage, run, clear, look }
}
