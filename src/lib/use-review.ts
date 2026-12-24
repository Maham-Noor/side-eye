'use client'

import { Chat, useChat } from '@ai-sdk/react'
import { APICallError } from 'ai'
import { useCallback, useState } from 'react'
import type { ReviewMessage } from '@/ai/review'
import { PacedTransport } from './paced-transport'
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
  /** Why there is no report, in words for the person using the app. */
  failure?: string
}

const lostTrack = 'The critic lost its train of thought.'

const transport = new PacedTransport<ReviewMessage>({
  api: '/api/review',
  prepareSendMessagesRequest: ({ body }) => ({ body: body ?? {} }),
})

const newChat = () => new Chat<ReviewMessage>({ transport })

function read(messages: ReviewMessage[]) {
  const parts = messages.findLast(({ role }) => role === 'assistant')?.parts ?? []
  return {
    part: parts.find((part) => part.type === 'tool-inspectPage'),
    verdict: parts.map((part) => (part.type === 'text' ? part.text : '')).join('').trim(),
  }
}

/** Never shows a raw error: a proxy in between can answer with anything. */
function explain(error: Error | undefined) {
  if (!error) return lostTrack
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 400) return 'That is not a web address we can open.'
    if (error.statusCode === 503) return 'The critic is not connected yet.'
    return lostTrack
  }
  if (error.name === 'TypeError') return 'We could not reach the critic. Check your connection.'
  // Sent by our own route, which only passes on sentences written for people.
  return error.name === 'Error' ? error.message : lostTrack
}

/** Runs looks through the action machine, so the button and the panel agree. */
export function useReview() {
  // Every look gets a chat of its own, so a late answer cannot land in a newer look.
  const [current, setCurrent] = useState(() => ({ url: '', chat: newChat() }))
  const { messages } = useChat({ chat: current.chat })

  const job = useCallback(async (url: string, signal: AbortSignal) => {
    const chat = newChat()
    setCurrent({ url, chat })
    signal.addEventListener('abort', () => void chat.stop())
    await chat.sendMessage({ text: url }, { body: { url } })

    const { part } = read(chat.messages)
    // With a report in hand, a missing verdict is a pity and not a failure.
    if (part?.state === 'output-available') return
    throw new Error(part?.state === 'output-error' ? part.errorText : explain(chat.error))
  }, [])

  const action = useAction(job)
  const { phase, errorMessage, reset } = action

  /** Forgets the look and goes back to rest. */
  const clear = useCallback(() => {
    reset()
    setCurrent((last) => (last.url ? { url: '', chat: newChat() } : last))
  }, [reset])

  const { part, verdict } = read(messages)
  const look: Look | null = current.url
    ? {
        url: current.url,
        part,
        verdict,
        isFinished: phase !== 'loading',
        failure: part?.state === 'output-error' ? part.errorText : phase === 'error' ? (errorMessage ?? lostTrack) : undefined,
      }
    : null

  return { ...action, clear, look }
}
