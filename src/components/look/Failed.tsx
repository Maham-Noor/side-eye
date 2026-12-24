'use client'

import type { ReactNode } from 'react'
import type { Failure, FailureKind } from '@/lib/review-failure'
import { useIsOnline } from '@/lib/use-waiting'

const headlines: Record<FailureKind, string> = {
  offline: 'No signal.',
  unreachable: 'No answer.',
  cut: 'Cut off.',
  late: 'Too slow.',
  wait: 'Easy, tiger.',
  away: 'Not in.',
  scrambled: 'Gibberish.',
  blank: 'Blank.',
  other: 'No luck.',
}

/** What went wrong, and what now? */
export function Failed({ failure: { kind, message }, children }: { failure: Failure; children?: ReactNode }) {
  const isOnline = useIsOnline()
  const isBack = kind === 'offline' && isOnline
  return (
    <>
      <h3 className="display -ml-[0.04em] text-[min(11.5vw,5.5rem)]">{isBack ? 'We’re back.' : headlines[kind]}</h3>
      <p className="mt-4 max-w-[60ch] text-xl font-medium text-pretty">
        {isBack ? 'Your connection has returned, so have another go.' : message}
      </p>
      {children && <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>}
    </>
  )
}
