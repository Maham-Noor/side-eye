/**
 * Counts looks per visitor in this server's memory. Vercel can run several
 * servers at once and each counts on its own, so this slows down a heavy hand
 * but is not a hard guarantee. Nothing is stored.
 */
export const lookLimit = { looks: 6, windowMs: 60_000 } as const

const recent = new Map<string, number[]>()
const MAX_VISITORS = 5000

/** Returns 0 when the visitor may look, or the seconds until they may. */
export function secondsToWait(visitor: string, now = Date.now()) {
  const times = (recent.get(visitor) ?? []).filter((time) => now - time < lookLimit.windowMs)
  const [oldest] = times
  if (oldest !== undefined && times.length >= lookLimit.looks) {
    return Math.max(1, Math.ceil((oldest + lookLimit.windowMs - now) / 1000))
  }
  if (recent.size >= MAX_VISITORS) recent.clear()
  recent.set(visitor, [...times, now])
  return 0
}
