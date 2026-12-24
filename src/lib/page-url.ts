/**
 * Turns what someone typed into a full web address, or null when it cannot be
 * one. "example.com" is enough; https is added.
 */
export function toPageUrl(typed: string): string | null {
  const text = typed.trim()
  if (!text || /\s/.test(text)) return null
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) && !/^[^/]+:\d/.test(text) ? text : `https://${text}`)
    const isWeb = url.protocol === 'https:' || url.protocol === 'http:'
    return isWeb && /[^.]\.[^.]/.test(url.hostname) ? url.href : null
  } catch {
    return null
  }
}

/** A short name for showing a page: no protocol, no www, no closing slash. */
export function pageName(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}
