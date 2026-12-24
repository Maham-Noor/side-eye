'use client'

import { useEffect } from 'react'
import { stumbleAction } from '@/components/ui/Stumble'
import './globals.css'

/** The last resort, for when the layout itself breaks. It relies on nothing that could have caused that. */
export default function SiteCrashed({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error])
  return (
    <html lang="en">
      <body>
        <title>side-eye tripped</title>
        <main className="px-5 pt-16 sm:px-10">
          <h1 className="display text-[min(11vw,10rem)]">We tripped.</h1>
          <p className="mt-6 max-w-[44ch] text-xl">Something broke on our side. Your saved pages are still here.</p>
          <button type="button" onClick={() => retry()} className={stumbleAction}>
            Start again
          </button>
        </main>
      </body>
    </html>
  )
}
