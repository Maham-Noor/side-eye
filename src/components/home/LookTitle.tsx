'use client'

import { useRef } from 'react'
import { Eye, type Mood } from '@/components/eye/Eye'
import { useGaze } from '@/components/eye/use-gaze'

/** "Let me look." The two o's are eyes that follow the mouse and the button. */
export function LookTitle({ mood }: { mood: Mood }) {
  const pair = useRef<HTMLSpanElement>(null)
  const gaze = useGaze(pair)

  return (
    <h1 className="display">
      <span className="sr-only">Let me look.</span>
      <span
        aria-hidden="true"
        className="-ml-[0.06em] flex items-end text-[min(30.5vw,48svh)] leading-[0.8] whitespace-nowrap"
      >
        <span>l</span>
        <span className="mx-[0.02em]">
          <span className="block pb-[0.16em] pl-[0.12em] text-[0.24em]">Let me</span>
          <span ref={pair} className="flex -space-x-[0.05em]">
            {(['left', 'right'] as const).map((side) => (
              <span key={side} className="size-[0.76em]">
                <Eye mood={mood} gaze={gaze} mirrored={side === 'left'} withSignals={false} />
              </span>
            ))}
          </span>
        </span>
        <span>k</span>
      </span>
    </h1>
  )
}
