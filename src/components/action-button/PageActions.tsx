'use client'

import { useCallback } from 'react'
import { savePage } from '@/lib/saved-pages'
import { useAction } from '@/lib/use-action'
import { ActionButton } from './ActionButton'
import { SignalIcon } from './SignalIcon'

type Props = { url: string }

/** Keeps the page in this browser. */
export function SavePageButton({ url }: Props) {
  const job = useCallback(async () => savePage(url), [url])
  const { phase, errorMessage, run } = useAction<void>(job)

  return (
    <ActionButton
      phase={phase}
      size="small"
      tone="quiet"
      labels={{ idle: 'Save page', loading: 'Saving…', success: 'Saved', error: 'Try again' }}
      announcements={{ success: 'Page saved', error: `${errorMessage} You can try again.` }}
      onPress={run}
      renderIcon={(mood) => (
        <SignalIcon mood={mood}>
          <path d="M7 4.5h10v15l-5-4-5 4z" />
        </SignalIcon>
      )}
    />
  )
}

/** Copies a link that opens side-eye with this page already filled in. */
export function CopyLinkButton({ url }: Props) {
  const job = useCallback(async () => {
    const link = new URL('/', window.location.origin)
    link.searchParams.set('page', url)
    try {
      await navigator.clipboard.writeText(link.href)
    } catch {
      throw new Error('This browser is not letting us copy.')
    }
  }, [url])
  const { phase, errorMessage, run } = useAction<void>(job)

  return (
    <ActionButton
      phase={phase}
      size="small"
      tone="quiet"
      labels={{ idle: 'Copy link', loading: 'Copying…', success: 'Copied', error: 'Try again' }}
      announcements={{ success: 'Link copied', error: `${errorMessage} You can try again.` }}
      onPress={run}
      renderIcon={(mood) => (
        <SignalIcon mood={mood}>
          <path d="M10 14a4 4 0 0 0 6 .4l3-3A4 4 0 0 0 13.4 5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.6 5.7L12 17" />
        </SignalIcon>
      )}
    />
  )
}
