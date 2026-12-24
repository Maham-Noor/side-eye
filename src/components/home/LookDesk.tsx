'use client'

import { useReducedMotionConfig } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ActionButton } from '@/components/action-button/ActionButton'
import { CopyLinkButton, SavePageButton } from '@/components/action-button/PageActions'
import { LookPanel } from '@/components/look/LookPanel'
import { pageName, toPageUrl } from '@/lib/page-url'
import { useSavedPages } from '@/lib/saved-pages'
import { useReview } from '@/lib/use-review'
import { useSecondsUntil } from '@/lib/use-waiting'
import { FirstLook } from './FirstLook'
import { LookTitle } from './LookTitle'

/** The main flow: a link goes in, the critic looks at it. */
export function LookDesk({ initialPage = '' }: { initialPage?: string }) {
  const [typed, setTyped] = useState(initialPage)
  const [isRefused, setIsRefused] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const still = useReducedMotionConfig() ?? false
  const savedPages = useSavedPages()
  const fieldId = useId()
  const noteId = useId()

  const { phase, errorMessage, run, clear, look } = useReview()
  const wait = useSecondsUntil(look?.failure?.retryAt)
  const isEmpty = typed.trim() === ''
  const lookedAt = look?.url
  const failureKind = look?.failure?.kind
  const report = look?.part?.state === 'output-available' ? look.part.output : null

  // The panel opens below the form, which can be under the edge of a small screen.
  // A failure is brought into view as well, so its way out is never missed.
  useEffect(() => {
    if (lookedAt) panel.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' })
  }, [failureKind, lookedAt, still])

  /** One gate for every way to start a look. The action machine ignores repeats. */
  const start = (url: string) => wait === 0 && run(url)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const url = toPageUrl(typed)
    setIsRefused(!url)
    if (!url) {
      field.current?.focus()
      return
    }
    // On a touch screen the keyboard would cover the panel.
    if (start(url) && window.matchMedia('(pointer: coarse)').matches) field.current?.blur()
  }

  const change = (value: string) => {
    setTyped(value)
    setIsRefused(false)
    clear()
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
          enterKeyHint="go"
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
            error: wait > 0 ? `Wait ${wait} s` : 'Try again',
            disabled: 'Paste a link first',
          }}
          announcements={{
            loading: 'Looking at the page',
            success: 'Finished looking at the page',
            error: `${errorMessage} You can try again.`,
          }}
        />
      </form>

      <p id={noteId} className="mt-5 max-w-[72ch] text-pretty sm:ml-[8vw] sm:px-8">
        {isRefused ? (
          <strong className="text-cherry">
            That is not a web address we can open. Try something like example.com.
          </strong>
        ) : (
          'Any public page will do. An AI critic opens it, measures it and says what everyone else is thinking.'
        )}
      </p>

      {look && (
        <div ref={panel} tabIndex={-1} className="mt-8 scroll-m-6 outline-none">
          <LookPanel
            look={look}
            onStop={() => {
              clear()
              field.current?.focus()
            }}
            recovery={
              <>
                <ActionButton
                  phase="idle"
                  size="small"
                  tone="quiet"
                  disabled={wait > 0}
                  labels={{ idle: 'Look again', loading: '', success: '', error: '', disabled: `Wait ${wait} s` }}
                  onPress={() => {
                    // This button is about to disappear, so keep the keyboard here.
                    if (start(look.url)) panel.current?.focus()
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    field.current?.focus()
                    field.current?.select()
                  }}
                  className="min-h-12 rounded-full px-4 font-semibold underline decoration-2 underline-offset-4"
                >
                  Change the address
                </button>
              </>
            }
            actions={
              report && (
                <>
                  <SavePageButton url={report.url} />
                  <CopyLinkButton url={report.url} />
                </>
              )
            }
          />
        </div>
      )}

      {!look && (
        <FirstLook
          onPick={(page) => {
            const url = toPageUrl(page)
            change(page)
            if (url) start(url)
          }}
        />
      )}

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
