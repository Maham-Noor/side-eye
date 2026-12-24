'use client'

import { AnimatePresence, m, useReducedMotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { Eye, type Mood } from '@/components/eye/Eye'
import { arrive, leave, wash } from '@/lib/motion'
import { pageName } from '@/lib/page-url'
import type { Look } from '@/lib/use-review'
import { PageReport } from './PageReport'

export type LookView = 'input-streaming' | 'input-available' | 'output-available' | 'output-error'

const surfaces: Record<LookView, string> = {
  'input-streaming': 'bg-orchid',
  'input-available': 'bg-butter',
  'output-available': 'bg-ink',
  'output-error': 'bg-cherry',
}

const textColours: Record<LookView, string> = {
  'input-streaming': 'text-ink',
  'input-available': 'text-ink',
  'output-available': 'text-pistachio',
  'output-error': 'text-blush',
}

/** Before the AI has said anything, it is still preparing. */
function viewOf({ part, failure }: Look): LookView {
  if (failure) return 'output-error'
  switch (part?.state) {
    case 'input-available':
    case 'output-available':
    case 'output-error':
      return part.state
    default:
      return 'input-streaming'
  }
}

function moodOf(view: LookView, look: Look): Mood {
  if (view === 'input-streaming') return 'alert'
  if (view === 'input-available') return 'loading'
  if (view === 'output-error') return 'error'
  const isGood = look.part?.state === 'output-available' && look.part.output.score >= 70
  return isGood ? 'success' : 'idle'
}

type Props = {
  look: Look
  /** Buttons shown under a failure. */
  recovery?: ReactNode
  /** Buttons shown under a report. */
  actions?: ReactNode
}

/**
 * The tool call, drawn as one panel that never leaves the screen. The eye and
 * the address stay where they are; the surface changes colour and the contents
 * hand over inside one grid cell, so four states read as one movement.
 */
export function LookPanel({ look, recovery, actions }: Props) {
  const view = viewOf(look)
  const { part } = look
  const address = part?.state === 'output-available' ? part.output.url : look.url

  return (
    <article
      data-view={view}
      aria-label={`Look at ${pageName(address)}`}
      aria-busy={!look.isFinished}
      className={`relative isolate overflow-hidden rounded-[2.5rem] border-2 border-ink px-6 py-7 transition-colors duration-300 sm:px-10 sm:py-9 ${textColours[view]} ${
        view === 'output-available' || view === 'output-error'
          ? '[--button-edge:var(--color-pistachio)] [&_:focus-visible]:outline-butter'
          : ''
      }`}
    >
      {(Object.keys(surfaces) as LookView[]).map((key) => (
        <m.div
          key={key}
          aria-hidden="true"
          className={`absolute inset-0 -z-10 ${surfaces[key]}`}
          initial={false}
          animate={{ opacity: key === view ? 1 : 0 }}
          transition={wash}
        />
      ))}

      <div className="flex items-center gap-4 sm:gap-6">
        <span className="size-16 shrink-0 text-[4rem] sm:size-20 sm:text-[5rem]">
          <Eye mood={moodOf(view, look)} />
        </span>
        <h2 className="display-narrow line-clamp-2 min-w-0 text-3xl [overflow-wrap:anywhere] sm:text-5xl">
          {pageName(address)}
        </h2>
      </div>

      <div className="mt-7 grid min-h-44 sm:mt-8">
        <AnimatePresence initial={false}>
          <m.div
            key={view}
            className="col-start-1 row-start-1 min-w-0"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0, transition: arrive }}
            exit={{ opacity: 0, y: -20, transition: leave }}
          >
            {view === 'input-streaming' && <Preparing />}
            {part?.state === 'input-available' && view === part.state && (
              <Looking hunch={part.input.hunch} url={part.input.url} />
            )}
            {part?.state === 'output-available' && view === part.state && (
              <PageReport report={part.output} verdict={look.verdict} isFinished={look.isFinished} actions={actions} />
            )}
            {view === 'output-error' && <Failed reason={look.failure ?? ''}>{recovery}</Failed>}
          </m.div>
        </AnimatePresence>
      </div>
    </article>
  )
}

/** What is happening? The bars stand for the instructions being written. */
function Preparing() {
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
      <div>
        <h3 className="text-2xl font-bold">Working out where to look</h3>
        <p className="mt-1 max-w-[44ch]">The critic is writing instructions for its page inspector.</p>
      </div>
      <div aria-hidden="true" className="space-y-3">
        {['w-11/12', 'w-3/5', 'w-4/5'].map((width, i) => (
          <span
            key={width}
            className={`block h-4 animate-breathe rounded-full bg-ink ${width}`}
            style={{ animationDelay: `${i * 220}ms` }}
          />
        ))}
      </div>
    </div>
  )
}

/** What information is being used? */
function Looking({ url, hunch }: { url: string; hunch?: string }) {
  const still = useReducedMotionConfig() ?? false
  return (
    <>
      <h3 className="text-2xl font-bold">Opening the page with its page inspector</h3>
      <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-[auto_1fr]">
        <dt className="font-semibold sm:pt-1">Address</dt>
        <dd className="text-xl [overflow-wrap:anywhere]">{url}</dd>
        {hunch && (
          <>
            <dt className="font-semibold sm:pt-1">First hunch</dt>
            <dd className="display-narrow max-w-[26ch] text-3xl text-balance sm:text-4xl">“{hunch}”</dd>
          </>
        )}
      </dl>
      {!still && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-24 left-0 -z-10 w-full animate-sweep bg-[linear-gradient(100deg,transparent_38%,rgb(255_255_255/0.75)_50%,transparent_62%)]"
        />
      )}
    </>
  )
}

/** What went wrong, and what now? */
function Failed({ reason, children }: { reason: string; children?: ReactNode }) {
  return (
    <>
      <h3 className="display -ml-[0.04em] pt-2 text-[min(14vw,9rem)]">No luck.</h3>
      <p className="mt-5 max-w-[36ch] text-xl font-medium text-balance sm:text-2xl">{reason}</p>
      {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
    </>
  )
}
