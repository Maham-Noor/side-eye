'use client'

import { useCallback, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ActionButton } from '@/components/action-button/ActionButton'
import { CopyLinkButton, SavePageButton } from '@/components/action-button/PageActions'
import { pageName, toPageUrl } from '@/lib/page-url'
import { useSavedPages } from '@/lib/saved-pages'
import { simulateReview, type SimulatedReview } from '@/lib/simulated-review'
import { useAction } from '@/lib/use-action'
import { LookTitle } from './LookTitle'

/** The main flow: a link goes in, the critic looks at it. */
export function LookDesk({ initialPage = '' }: { initialPage?: string }) {
  const [typed, setTyped] = useState(initialPage)
  const [review, setReview] = useState<SimulatedReview | null>(null)
  const [isRefused, setIsRefused] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const savedPages = useSavedPages()
  const fieldId = useId()
  const noteId = useId()

  const job = useCallback(async (url: string, signal: AbortSignal) => {
    setReview(null)
    setReview(await simulateReview(url, { signal }))
  }, [])
  const { phase, errorMessage, run, reset } = useAction(job)
  const isEmpty = typed.trim() === ''

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const url = toPageUrl(typed)
    setIsRefused(!url)
    if (url) run(url)
    else field.current?.focus()
  }

  const change = (value: string) => {
    setTyped(value)
    setIsRefused(false)
    setReview(null)
    reset()
  }

  return (
    <main className="px-5 pt-8 pb-16 sm:px-10 sm:pt-6">
      <LookTitle mood={isEmpty && phase === 'idle' ? 'idle' : phase === 'idle' ? 'alert' : phase} />

      <form
        onSubmit={submit}
        noValidate
        className="relative mt-6 max-w-4xl rounded-[3.25rem] border-2 border-ink bg-pistachio-pale p-3.5 outline-ink has-[input:focus-visible]:outline-3 sm:-mt-2 sm:ml-[8vw] sm:flex sm:items-center sm:gap-4"
      >
        <label htmlFor={fieldId} className="sr-only">
          Link to a web page
        </label>
        <input
          ref={field}
          id={fieldId}
          type="url"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yourpage.com"
          value={typed}
          readOnly={phase === 'loading'}
          aria-invalid={isRefused}
          aria-describedby={noteId}
          onChange={(event) => change(event.target.value)}
          className="h-[4.5rem] w-full min-w-0 flex-1 rounded-full bg-transparent px-6 text-xl font-medium outline-none placeholder:text-ink-soft"
        />
        <ActionButton
          type="submit"
          phase={phase}
          disabled={isEmpty}
          onDisabledPress={() => field.current?.focus()}
          className="w-full sm:w-auto"
          labels={{
            idle: 'Give it the side-eye',
            loading: 'Looking…',
            success: 'Seen it',
            error: 'Try again',
            disabled: 'Paste a link first',
          }}
          announcements={{
            loading: 'Looking at the page',
            success: 'Finished looking at the page',
            error: `${errorMessage} You can try again.`,
          }}
        />
      </form>

      <div className="mt-5 min-h-28 max-w-4xl sm:ml-[8vw] sm:px-8">
        <p id={noteId} className="max-w-[72ch] text-pretty">
          {isRefused ? (
            <strong className="text-cherry">
              That is not a web address we can open. Try something like example.com.
            </strong>
          ) : phase === 'error' ? (
            <strong className="text-cherry">{errorMessage} Nothing was lost, so try again.</strong>
          ) : review ? (
            <>
              Finished a simulated look at <strong>{pageName(review.url)}</strong> in{' '}
              {review.seconds.toFixed(1)} seconds.
            </>
          ) : (
            'Demo: the look is simulated and no page is opened. About 1 in 5 fails on purpose.'
          )}
        </p>
        {review && phase !== 'error' && (
          <div className="mt-4 flex flex-wrap gap-3">
            <SavePageButton url={review.url} />
            <CopyLinkButton url={review.url} />
          </div>
        )}
      </div>

      {savedPages.length > 0 && (
        <section aria-labelledby="saved" className="mt-10 sm:ml-[8vw] sm:px-8">
          <h2 id="saved" className="font-semibold">
            Saved for later
          </h2>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
            {savedPages.map((url) => (
              <li key={url}>
                <button
                  type="button"
                  onClick={() => {
                    change(pageName(url))
                    field.current?.focus()
                  }}
                  className="display-narrow min-h-11 max-w-[80vw] truncate text-2xl underline decoration-persimmon decoration-4 underline-offset-4 transition-colors duration-200 hover:decoration-ink"
                >
                  {pageName(url)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
