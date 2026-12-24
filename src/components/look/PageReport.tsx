'use client'

import { m } from 'motion/react'
import type { ReactNode } from 'react'
import type { PageReport as Report } from '@/ai/inspect-page'
import { Eye, type Mood } from '@/components/eye/Eye'
import { easeOut, springs } from '@/lib/motion'

type Finding = Report['findings'][number]

const looks: Record<Finding['judgement'], { mood: Mood; word: string; colour: string }> = {
  ouch: { mood: 'error', word: 'Ouch.', colour: 'text-persimmon' },
  meh: { mood: 'idle', word: 'Meh.', colour: 'text-butter' },
  fine: { mood: 'success', word: 'Fine.', colour: 'text-mint' },
}

function sumUp(score: number) {
  if (score >= 90) return 'Annoyingly good'
  if (score >= 70) return 'Nearly there'
  if (score >= 45) return 'We need to talk'
  return 'Oh no'
}

type Props = {
  report: Report
  verdict: string
  isFinished: boolean
  isCutShort?: boolean
  actions?: ReactNode
}

/** Draws any inspectPage result. Whatever the page did not have is left out. */
export function PageReport({ report, verdict, isFinished, isCutShort = false, actions }: Props) {
  const { score, findings, title, headline, words, seconds } = report
  const problems = findings.filter(({ judgement }) => judgement !== 'fine')
  const strengths = findings.filter(({ judgement }) => judgement === 'fine')

  return (
    <>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[auto_1fr] lg:items-end">
        <div>
          <m.p
            className="display origin-bottom-left pt-2 text-[min(34vw,13rem)] leading-[0.8] text-butter"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={springs.cheer}
          >
            {score}
            <span className="sr-only"> out of 100</span>
          </m.p>
          <h3 className="display-narrow mt-4 text-3xl sm:text-4xl">{sumUp(score)}</h3>
        </div>

        <div className="max-w-[40rem]">
          {/* Holds the room a verdict needs, so nothing below moves when it arrives. */}
          <div className="min-h-[6lh] text-xl leading-snug font-medium sm:min-h-[3lh] sm:text-[1.75rem]">
            {verdict ? (
              <p className="text-pretty [overflow-wrap:anywhere]">
                {verdict}
                {isCutShort && '…'}
              </p>
            ) : isFinished ? (
              <p>The critic is lost for words, but the findings stand.</p>
            ) : (
              <VerdictSkeleton />
            )}
          </div>
          {verdict && isCutShort && (
            <p className="mt-3 font-semibold text-butter">
              The critic was cut off there. The findings below are complete.
            </p>
          )}
          <p className="mt-4 [overflow-wrap:anywhere]">
            {title ? `It calls itself “${title}”` : 'It has no title'}
            {headline && headline !== title && ` and opens with “${headline}”`}. Read{' '}
            {words.toLocaleString('en')} {words === 1 ? 'word' : 'words'} in{' '}
            {seconds < 0.1 ? 'under 0.1' : seconds.toFixed(1)} seconds.
          </p>
        </div>
      </div>

      {findings.length === 0 ? (
        <p className="mt-10 text-xl font-medium">There was nothing on this page to measure.</p>
      ) : problems.length === 0 ? (
        <p className="mt-10 text-xl font-medium">Nothing to complain about. Suspicious.</p>
      ) : (
        <ul aria-label="To fix" className="mt-10">
          {problems.map((finding, i) => (
            <Problem key={finding.check} finding={finding} order={i} />
          ))}
        </ul>
      )}

      {strengths.length > 0 && (
        <ul aria-label="Fine already" className="grid gap-x-10 gap-y-4 border-t-2 border-pistachio/40 pt-6 sm:grid-cols-2">
          {strengths.map(({ check, found }) => (
            <li key={check} className="flex items-center gap-3">
              <span className="size-8 shrink-0 text-[2rem]">
                <Eye mood="success" withSignals={false} />
              </span>
              <span>
                <strong className="text-mint">{check}.</strong> {found}
              </span>
            </li>
          ))}
        </ul>
      )}

      {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
    </>
  )
}

/** Bars where the lines of the verdict will be. */
function VerdictSkeleton() {
  return (
    <>
      <p className="sr-only">Choosing the words</p>
      {['w-full', 'w-11/12', 'w-3/5'].map((width) => (
        <span key={width} aria-hidden="true" className="flex h-[1lh] items-center">
          <span className={`h-[0.7em] animate-breathe rounded-full bg-pistachio/50 ${width}`} />
        </span>
      ))}
    </>
  )
}

function Problem({ finding: { check, judgement, found, fix }, order }: { finding: Finding; order: number }) {
  const { mood, word, colour } = looks[judgement]
  return (
    <m.li
      className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 border-t-2 border-pistachio/40 py-5 md:grid-cols-[auto_minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-x-6"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: easeOut, delay: 0.16 + order * 0.06 }}
    >
      <span className="size-12 text-[3rem]">
        <Eye mood={mood} withSignals={false} />
      </span>
      <h4 className="display-narrow text-3xl sm:text-4xl">{check}</h4>
      <p className="col-start-2 md:col-start-3">
        <strong className={colour}>{word}</strong> {found}
        {fix && <span className="block font-semibold">{fix}</span>}
      </p>
    </m.li>
  )
}
