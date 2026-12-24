import { Parser } from 'htmlparser2'

/** What is actually written in a page's HTML. Nothing here is an opinion. */
export type PageFacts = {
  title?: string
  description?: string
  language?: string
  viewport?: string
  shareImage?: string
  headings: { level: number; text: string }[]
  pictures: { total: number; undescribed: number }
  links: { total: number; nameless: number; vague: string[] }
  words: number
  buzzwords: Record<string, number>
  /** The first words on the page, for the critic to quote from. */
  opening?: string
}

const unread = new Set(['script', 'style', 'noscript', 'template', 'svg', 'iframe'])
/** Tags that can sit inside a word. Any other tag separates the words around it. */
const inline = new Set(['a', 'abbr', 'b', 'code', 'em', 'font', 'i', 'mark', 'small', 'span', 'strong', 'sub', 'sup', 'u', 'wbr'])
const vagueNames = /^(click here|here|read more|learn more|more|see more|find out more|this|link|details)$/i
const buzz =
  /\b(seamless(?:ly)?|unlock(?:s|ing)?|empower(?:s|ing)?|elevate(?:s|d)?|leverag(?:e|es|ing)|cutting-edge|game-chang(?:er|ing)|revolutioni[sz](?:e|es|ing)|supercharge(?:s|d)?|effortless(?:ly)?|next-gen(?:eration)?|world-class|unleash(?:es|ing)?|synergy|transformative|best-in-class|state-of-the-art)\b/gi

const OPENING_LENGTH = 500
const MAX_TEXT = 400_000
/** Real pages stay under a hundred. Past this, someone is trying to keep the server busy. */
const MAX_NESTING = 1000

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim()

/**
 * Reads the page as a stream of tags, without building a tree. A page nested
 * absurdly deep is only read down to that point.
 */
export function readPage(html: string): PageFacts {
  const facts: PageFacts = {
    headings: [],
    pictures: { total: 0, undescribed: 0 },
    links: { total: 0, nameless: 0, vague: [] },
    words: 0,
    buzzwords: {},
  }
  let nesting = 0
  /** How deep the current script, drawing or hidden part started. */
  let skippedFrom: number | undefined
  let title: string | undefined
  let heading: { level: number; text: string } | undefined
  let link: string | undefined
  let text = ''

  const closeLink = () => {
    if (link === undefined) return
    const name = tidy(link)
    facts.links.total++
    if (!name) facts.links.nameless++
    else if (vagueNames.test(name)) facts.links.vague.push(name.toLowerCase())
    link = undefined
  }

  const parser = new Parser({
    onopentag(name, attributes) {
      if (++nesting > MAX_NESTING) parser.pause()
      const isHidden = attributes['aria-hidden'] === 'true' || attributes.hidden !== undefined
      if (name === 'html') facts.language = tidy(attributes.lang ?? '') || undefined
      if (name === 'title' && skippedFrom === undefined) title ??= ''
      if (name === 'meta') {
        const key = (attributes.name ?? attributes.property ?? '').toLowerCase()
        const content = tidy(attributes.content ?? '') || undefined
        if (key === 'description') facts.description ??= content
        if (key === 'viewport') facts.viewport ??= content
        if (key === 'og:image') facts.shareImage ??= content
      }

      if (skippedFrom !== undefined) return

      if (!inline.has(name)) {
        if (text.length < MAX_TEXT) text += ' '
        if (heading) heading.text += ' '
        if (link !== undefined) link += ' '
      }
      if (name === 'img') {
        const isDecoration = attributes['aria-hidden'] === 'true' || /^(none|presentation)$/.test(attributes.role ?? '')
        facts.pictures.total++
        // An empty description is a fair way to say "just decoration". None at all is not.
        if (attributes.alt === undefined && !attributes['aria-label'] && !isDecoration) facts.pictures.undescribed++
        if (link !== undefined) link += ` ${attributes.alt ?? ''}`
      }
      if (/^h[1-6]$/.test(name)) heading = { level: Number(name[1]), text: '' }
      if (name === 'a' && attributes.href !== undefined && !isHidden) {
        closeLink()
        link = attributes['aria-label'] ?? attributes.title ?? ''
      } else if (link !== undefined && attributes['aria-label']) {
        link += ` ${attributes['aria-label']}`
      }
      if (unread.has(name) || isHidden) skippedFrom = nesting
    },
    ontext(data) {
      if (title !== undefined && facts.title === undefined && skippedFrom === undefined) {
        title += data
        return
      }
      if (skippedFrom !== undefined) return
      if (heading) heading.text += data
      if (link !== undefined) link += data
      if (text.length < MAX_TEXT) text += data
    },
    onclosetag(name) {
      if (nesting === skippedFrom) skippedFrom = undefined
      nesting--
      if (name === 'title' && title !== undefined) facts.title ??= tidy(title)
      if (/^h[1-6]$/.test(name) && heading) {
        const words = tidy(heading.text)
        if (words) facts.headings.push({ level: heading.level, text: words })
        heading = undefined
      }
      if (name === 'a') closeLink()
    },
  })
  parser.write(html)
  parser.end()

  const readable = tidy(text)
  facts.title ||= undefined
  facts.words = readable ? readable.split(' ').length : 0
  facts.opening = readable.slice(0, OPENING_LENGTH) || undefined
  for (const [word] of readable.matchAll(buzz)) {
    const key = word.toLowerCase()
    facts.buzzwords[key] = (facts.buzzwords[key] ?? 0) + 1
  }
  return facts
}
