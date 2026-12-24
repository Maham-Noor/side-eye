import type { ReactNode } from 'react'
import { Eye, type Mood } from '@/components/eye/Eye'
import { SiteHeader } from './SiteHeader'

type Props = { mood: Mood; headline: string; children: ReactNode }

/** A whole page for when there is no page to show. */
export function Stumble({ mood, headline, children }: Props) {
  return (
    <>
      <SiteHeader />
      <main className="px-5 pt-12 pb-16 sm:px-10 sm:pt-16">
        <span className="flex -space-x-2 text-[8rem] sm:text-[12rem]">
          {(['left', 'right'] as const).map((side) => (
            <span key={side} className="size-32 sm:size-48">
              <Eye mood={mood} mirrored={side === 'left'} withSignals={false} />
            </span>
          ))}
        </span>
        <h1 className="display mt-8 text-[min(11vw,10rem)]">{headline}</h1>
        <div className="mt-6 max-w-[44ch] text-xl">{children}</div>
      </main>
    </>
  )
}

/** For links and buttons on these pages. */
export const stumbleAction =
  'mt-8 inline-flex min-h-14 items-center rounded-full border-2 border-ink bg-persimmon px-7 text-lg font-semibold transition-colors duration-200 hover:bg-orchid'
