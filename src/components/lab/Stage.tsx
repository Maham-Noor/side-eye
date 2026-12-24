'use client'

import { MotionConfig } from 'motion/react'
import { useCallback, useState } from 'react'
import { ActionButton } from '@/components/action-button/ActionButton'
import { simulateReview, type Outcome } from '@/lib/simulated-review'
import { useAction } from '@/lib/use-action'
import { Switch } from './Switch'

const triggers: { outcome: Outcome; label: string }[] = [
  { outcome: 'success', label: 'Make it succeed' },
  { outcome: 'failure', label: 'Make it fail' },
  { outcome: 'chance', label: 'Leave it to chance' },
]

const track = ['idle', 'loading', 'success', 'error'] as const

export function Stage() {
  const [isDisabled, setIsDisabled] = useState(false)
  const [isReduced, setIsReduced] = useState(false)
  const [clicks, setClicks] = useState(0)
  const [runs, setRuns] = useState(0)

  const job = useCallback(
    (outcome: Outcome, signal: AbortSignal) =>
      simulateReview('https://example.com/', { outcome, signal }),
    [],
  )
  const { phase, errorMessage, run, reset } = useAction(job)

  return (
    <section
      aria-labelledby="stage"
      className="mt-10 rounded-l-[2.5rem] bg-ink [--button-edge:var(--color-pistachio)] px-5 py-10 text-pistachio max-sm:rounded-r-none sm:ml-10 sm:px-12 sm:py-14 [&_:focus-visible]:outline-butter"
    >
      <h2 id="stage" className="display-narrow text-4xl sm:text-5xl">
        Poke it
      </h2>
      <p className="mt-3 max-w-[56ch]">
        The work behind this button is simulated. It takes between 0.9 and 2.6 seconds, and pressing
        the button itself fails about 1 time in 5.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[20rem_1fr] lg:items-center lg:gap-16">
        <div>
          <MotionConfig key={String(isReduced)} reducedMotion={isReduced ? 'always' : 'user'}>
            <div
              data-testid="stage-button"
              className="inline-block"
              onClickCapture={() => setClicks((count) => count + 1)}
            >
              <ActionButton
                phase={phase}
                disabled={isDisabled}
                onPress={() => {
                  if (run('chance')) setRuns((count) => count + 1)
                }}
                labels={{
                  idle: 'Give it the side-eye',
                  loading: 'Looking…',
                  success: 'Seen it',
                  error: 'Try again',
                  disabled: 'Paste a link first',
                }}
                announcements={{ error: `${errorMessage} You can try again.` }}
              />
            </div>
          </MotionConfig>
          <p className="mt-4 min-h-14 lg:min-h-7">{errorMessage}</p>
        </div>

        <ol aria-label="Current state" className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
          {track.map((step) => (
            <li
              key={step}
              aria-current={step === phase ? 'step' : undefined}
              className={`display-narrow text-3xl transition-[color,opacity] duration-300 sm:text-5xl ${
                step === phase ? 'text-butter' : 'opacity-60'
              }`}
            >
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {triggers.map(({ outcome, label }) => (
          <button
            key={outcome}
            type="button"
            aria-disabled={phase === 'loading' || phase === 'success'}
            onClick={() => {
              setIsDisabled(false)
              run(outcome)
            }}
            className="min-h-11 rounded-full border-2 border-pistachio px-5 font-semibold transition-[color,background-color,scale,opacity] duration-200 hover:bg-pistachio hover:text-ink active:scale-[0.965] aria-disabled:cursor-default aria-disabled:opacity-60"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4">
        <Switch
          label="Disabled"
          isOn={isDisabled}
          onChange={(isOn) => {
            if (isOn) reset()
            setIsDisabled(isOn)
          }}
        />
        <Switch label="Reduced motion" isOn={isReduced} onChange={setIsReduced} />
        <p>
          <strong data-testid="clicks">{clicks}</strong> {clicks === 1 ? 'click' : 'clicks'} on the
          button, <strong data-testid="runs">{runs}</strong> {runs === 1 ? 'job' : 'jobs'} started.
          Try clicking fast.
        </p>
      </div>
    </section>
  )
}
