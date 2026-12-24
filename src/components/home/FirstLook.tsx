'use client'

import { useState } from 'react'
import { Eye } from '@/components/eye/Eye'

const examples = [
  { page: 'en.wikipedia.org/wiki/Cat', why: 'Thousands of links and one very smug subject' },
  { page: 'example.com', why: 'The least a page can get away with' },
  { page: 'side-eye-seven.vercel.app', why: 'Us. Go on, we can take it' },
]

/** The first visit: something to press for anyone without a link at hand. */
export function FirstLook({ onPick }: { onPick: (page: string) => void }) {
  const [watched, setWatched] = useState<string | null>(null)
  return (
    <section aria-labelledby="first" className="mt-12 max-w-4xl sm:ml-[8vw] sm:px-8">
      <h2 id="first" className="font-semibold">
        Nothing in mind? Start with one of these.
      </h2>
      <ul className="mt-3">
        {examples.map(({ page, why }) => (
          <li key={page} className="border-t-2 border-ink">
            <button
              type="button"
              onClick={() => onPick(page)}
              onPointerEnter={() => setWatched(page)}
              onPointerLeave={() => setWatched(null)}
              onFocus={() => setWatched(page)}
              onBlur={() => setWatched(null)}
              className="grid w-full grid-cols-[auto_1fr] items-center gap-x-4 py-4 text-left sm:gap-x-6"
            >
              <span className="row-span-2 size-12 text-[3rem]">
                <Eye mood={watched === page ? 'alert' : 'idle'} withSignals={false} />
              </span>
              <span className="display-narrow min-w-0 text-2xl [overflow-wrap:anywhere] sm:text-4xl">{page}</span>
              <span className="col-start-2 mt-1">{why}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
