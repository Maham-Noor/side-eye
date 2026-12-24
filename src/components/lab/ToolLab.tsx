import type { ReactNode } from 'react'
import { inspectPageInput, pageReport } from '@/ai/inspect-page'
import { judgePage } from '@/ai/judge-page'
import { readPage } from '@/ai/read-page'
import { LookPanel, type LookView } from '@/components/look/LookPanel'
import type { Look } from '@/lib/use-review'

// Made up for this page, then measured by the same code as a real one.
const html = `<html lang="en"><head><title>Pretend Teapots | Home of the seamless teapot</title>
  <meta name="viewport" content="width=device-width, maximum-scale=1"></head><body>
  <h1>Unlock seamless tea</h1><h3>Our teapots</h3>
  <p>We empower tea lovers with next-gen spouts and world-class lids.</p>
  <img src="blue.jpg"><img src="red.jpg"><img src="lid.jpg" alt="A lid, balanced on a cat">
  <a href="/teapots">Read more</a> <a href="/about">About the teapots</a></body></html>`
const url = 'https://teapots.example/'
const facts = readPage(html)
const input = inspectPageInput.parse({ url, hunch: 'Too many teapots, not one price.' })
const report = pageReport.parse({
  url,
  title: facts.title,
  headline: facts.headings[0]?.text,
  words: facts.words,
  seconds: 0.4,
  ...judgePage(facts),
})

const call = { type: 'tool-inspectPage', toolCallId: 'example' } as const

const states: { view: LookView; question: string; says: ReactNode; look: Look }[] = [
  {
    view: 'input-streaming',
    question: 'What is happening?',
    says: 'The AI has chosen its tool and is still writing the input. Half-written input is never shown.',
    look: { url, part: { ...call, state: 'input-streaming', input: undefined }, verdict: '', isFinished: false },
  },
  {
    view: 'input-available',
    question: 'What is it using?',
    says: 'The input is complete and valid. The server is opening the page.',
    look: { url, part: { ...call, state: 'input-available', input }, verdict: '', isFinished: false },
  },
  {
    view: 'output-available',
    question: 'What came back?',
    says: 'The measured report, drawn as a component. The verdict is the only part the AI writes.',
    look: {
      url,
      part: { ...call, state: 'output-available', input, output: report },
      verdict:
        'You unlocked seamless tea before telling me what a teapot costs. The cat holding the lid is the only honest thing here. Describe your other two teapots, because right now some people cannot see them at all.',
      isFinished: true,
    },
  },
  {
    view: 'output-error',
    question: 'What went wrong?',
    says: 'One sentence written for people. On the home page, buttons to retry or change the address sit under it.',
    look: {
      url,
      part: { ...call, state: 'output-error', input, errorText: 'The page took too long to answer.' },
      verdict: '',
      isFinished: true,
      failure: { kind: 'other', message: 'The page took too long to answer.' },
    },
  },
]

export function ToolLab() {
  return (
    <main className="px-5 pt-10 pb-20 sm:px-10">
      <h1 className="display text-[min(8.4vw,9.5rem)]">
        One tool,
        <br />
        four moods
      </h1>
      <p className="mt-6 max-w-[60ch] text-lg">
        On the home page, an AI calls a tool called inspectPage to open a real page and measure it. Here
        are the four states of that call, held still. The teapot shop is made up.
      </p>

      {states.map(({ view, question, says, look }) => (
        <section key={view} aria-labelledby={view} className="mt-16">
          <div className="grid gap-x-12 gap-y-3 md:grid-cols-2 md:items-end">
            <h2 id={view} className="display-narrow text-5xl sm:text-6xl">
              {question}
            </h2>
            <p className="max-w-[48ch]">
              <code className="block font-body font-bold">{view}</code>
              {says}
            </p>
          </div>
          <div className="mt-6">
            <LookPanel look={look} />
          </div>
        </section>
      ))}
    </main>
  )
}
