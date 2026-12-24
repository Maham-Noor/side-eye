/**
 * DEMO ONLY. This stands in for a real review until the AI is connected: it
 * waits a random time and sometimes fails. It never opens the page.
 */
export type Outcome = 'chance' | 'success' | 'failure'

export type SimulatedReview = { url: string; seconds: number }

export const demoDelay = { min: 900, max: 2600 }
export const demoFailureRate = 0.2

const failures = [
  'The page took too long to answer.',
  'The page closed the door on us.',
  'We lost the connection halfway through.',
]

export function simulateReview(
  url: string,
  { outcome = 'chance', signal }: { outcome?: Outcome; signal?: AbortSignal } = {},
): Promise<SimulatedReview> {
  const delay = demoDelay.min + Math.random() * (demoDelay.max - demoDelay.min)
  const fails = outcome === 'failure' || (outcome === 'chance' && Math.random() < demoFailureRate)

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (fails) {
        reject(new Error(failures[Math.floor(Math.random() * failures.length)]))
      } else {
        resolve({ url, seconds: delay / 1000 })
      }
    }, delay)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Stopped', 'AbortError'))
    })
  })
}
