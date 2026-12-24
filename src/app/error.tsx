'use client'

import { useEffect } from 'react'
import { Stumble, stumbleAction } from '@/components/ui/Stumble'

/** Catches a crash while drawing any page. */
export default function PageCrashed({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error])
  return (
    <Stumble mood="error" headline="We tripped.">
      <p>Something broke on our side while drawing this page. Your saved pages are still here.</p>
      <button type="button" onClick={() => retry()} className={stumbleAction}>
        Draw it again
      </button>
    </Stumble>
  )
}
