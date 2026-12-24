import { createGoogle } from '@ai-sdk/google'
import { z } from 'zod'
import { streamReview } from '@/ai/review'
import { toPageUrl } from '@/lib/page-url'

/** Long enough for a slow page and two answers from the AI. */
export const maxDuration = 30

const MODEL = 'gemini-3.5-flash-lite'

const requestBody = z.object({ url: z.string().max(2000) })

/** Takes one address and nothing else, so nobody can use this as a free chatbot. */
export async function POST(request: Request) {
  const body = requestBody.safeParse(await request.json().catch(() => null))
  const url = body.success ? toPageUrl(body.data.url) : null
  if (!url) return new Response('That is not a web address we can open.', { status: 400 })

  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    console.error('GEMINI_API_KEY is missing')
    return new Response('The critic is not connected yet.', { status: 503 })
  }

  return streamReview({ url, model: createGoogle({ apiKey })(MODEL), signal: request.signal })
}
