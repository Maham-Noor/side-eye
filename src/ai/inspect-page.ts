import { tool } from 'ai'
import { z } from 'zod'
import { fetchPage } from './fetch-page'
import { judgePage } from './judge-page'
import { readPage } from './read-page'

/** What the AI must send. */
export const inspectPageInput = z.object({
  url: z.url({ protocol: /^https?$/ }).describe('The full address of the page, exactly as given.'),
  hunch: z
    .string()
    .optional()
    .describe(
      'One playful guess, under 15 words, about what this page gets wrong, judging only by its address. The person reads it while the page opens.',
    ),
})

/** What comes back. Optional fields are missing when the page does not have them. */
export const pageReport = z.object({
  url: z.url().describe('Where we ended up, after any redirects.'),
  title: z.string().optional(),
  description: z.string().optional(),
  headline: z.string().optional(),
  opening: z.string().optional().describe('The first words on the page.'),
  words: z.int().nonnegative(),
  seconds: z.number().nonnegative(),
  score: z.int().min(0).max(100),
  findings: z
    .array(
      z.object({
        check: z.string(),
        judgement: z.enum(['fine', 'meh', 'ouch']),
        found: z.string(),
        fix: z.string().optional(),
      }),
    )
    .min(1),
})

export type InspectPageInput = z.infer<typeof inspectPageInput>
export type PageReport = z.infer<typeof pageReport>

/**
 * The critic's only tool: open one public page and measure it. It reads and
 * never changes anything, so it runs without asking for confirmation.
 *
 * It throws a PageError, written for people, when the page cannot be read.
 */
export const inspectPage = tool({
  description:
    'Opens a public web page and measures its title, summary, headings, pictures, links, phone setup, language, share picture and buzzwords.',
  inputSchema: inspectPageInput,
  outputSchema: pageReport,
  execute: async ({ url }, { abortSignal }): Promise<PageReport> => {
    const page = await fetchPage(url, abortSignal)
    const facts = readPage(page.html)
    return pageReport.parse({
      url: page.url,
      title: facts.title?.slice(0, 200),
      description: facts.description?.slice(0, 300),
      headline: facts.headings.find(({ level }) => level === 1)?.text.slice(0, 200),
      opening: facts.opening,
      words: facts.words,
      seconds: page.seconds,
      ...judgePage(facts),
    })
  },
})
