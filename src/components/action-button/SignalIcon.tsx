'use client'

import { m, useReducedMotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import type { Mood } from '@/components/eye/Eye'
import { springs, wash } from '@/lib/motion'

type Props = {
  mood: Mood
  /** Paths for the resting icon, drawn in a 24 by 24 box. */
  children: ReactNode
}

const layers = {
  loading: <circle cx="12" cy="12" r="8" strokeDasharray="17 34" />,
  success: <path d="M5.5 12.5 10 17l8.5-10" />,
  error: <path d="M12 5.5v8M12 18v.01" />,
}

/** An ordinary icon that speaks the same language as the eye: ring, check, mark. */
export function SignalIcon({ mood, children }: Props) {
  const still = useReducedMotionConfig() ?? false
  const current = mood === 'alert' || mood === 'disabled' ? 'idle' : mood

  return (
    <span aria-hidden="true" className="relative block size-full">
      {Object.entries({ idle: children, ...layers }).map(([key, drawing]) => {
        const isCurrent = key === current
        const turns = key === 'loading' && isCurrent
        return (
          <m.span
            key={key}
            className="absolute inset-0"
            initial={false}
            animate={{
              opacity: isCurrent ? 1 : 0,
              scale: isCurrent ? 1 : 0.5,
              rotate: key === 'idle' && mood === 'alert' ? -10 : 0,
            }}
            transition={{ default: isCurrent ? springs.cheer : springs.settle, opacity: wash }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`size-full ${turns ? (still ? 'animate-breathe' : 'animate-orbit') : ''}`}
            >
              {drawing}
            </svg>
          </m.span>
        )
      })}
    </span>
  )
}
