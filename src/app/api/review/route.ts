import { z } from 'zod'
import { criticModel } from '@/ai/critic-model'
import { secondsToWait } from '@/ai/rate-limit'
import { streamReview } from '@/ai/review'
import { toPageUrl } from '@/lib/page-url'

/** Long enough for a slow page and two answers from the AI. */
export const maxDuration = 30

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

  // Vercel sets this header itself, so a visitor cannot make one up.
  const wait = secondsToWait(request.headers.get('x-real-ip') ?? 'unknown')
  if (wait > 0) {
    return new Response('Too many looks. Try again soon.', { status: 429, headers: { 'retry-after': String(wait) } })
  }

  return streamReview({ url, model: criticModel(apiKey), signal: request.signal })
}
