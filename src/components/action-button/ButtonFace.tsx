'use client'

import { m } from 'motion/react'
import type { ReactNode } from 'react'
import type { Mood } from '@/components/eye/Eye'
import { arrive, leave, springs, wash } from '@/lib/motion'

export type ActionLabels = {
  idle: string
  loading: string
  success: string
  error: string
  /** Say what is missing, for example "Paste a link first". */
  disabled?: string
}

export type ButtonSize = 'large' | 'small'
export type ButtonTone = 'loud' | 'quiet'

type Slot = keyof ActionLabels

/** The slot in the reel. Labels above the current one have left; those below are waiting. */
const reel: Record<Slot, number> = { disabled: 0, idle: 1, loading: 2, success: 3, error: 3 }

const textColour: Record<Slot, string> = {
  disabled: 'text-ink-soft',
  idle: 'text-ink',
  loading: 'text-ink',
  success: 'text-ink',
  error: 'text-blush',
}

const washes: Record<Slot, string> = {
  disabled: 'bg-pistachio-deep',
  idle: '',
  loading: 'bg-[linear-gradient(100deg,var(--color-orchid),var(--color-butter)_85%)]',
  success: 'bg-mint',
  error: 'bg-cherry',
}

const sizes: Record<ButtonSize, { face: string; icon: string }> = {
  large: {
    face: 'h-[4.5rem] gap-4 pr-8 pl-3 text-[1.1875rem]',
    icon: 'size-12 text-[3rem]',
  },
  small: { face: 'h-12 gap-2.5 pr-5 pl-2 text-base', icon: 'size-8 text-[2rem]' },
}

type Props = {
  mood: Mood
  labels: ActionLabels
  /** Drawn at the start of the button. It must fill its box. */
  icon: ReactNode
  size?: ButtonSize
  tone?: ButtonTone
  className?: string
}

/**
 * How the button looks, with no behaviour. Its border is ink; on a dark surface,
 * set --button-edge to a light colour so every state stands out from it. Every label and colour is always
 * there, stacked in one grid cell, and only opacity and position change. That
 * keeps the size fixed by the longest label, and lets any change be interrupted
 * halfway without a jump.
 */
export function ButtonFace({
  mood,
  labels,
  icon,
  size = 'large',
  tone = 'loud',
  className = '',
}: Props) {
  const slot: Slot = mood === 'alert' ? 'idle' : mood
  const isAlert = mood === 'alert'
  const slots = (Object.keys(reel) as Slot[]).filter((key) => labels[key] !== undefined)

  return (
    <span className={`relative inline-flex rounded-full ${className}`}>
      <m.span
        aria-hidden="true"
        className="absolute inset-x-5 -bottom-2 h-3/4 rounded-full bg-[linear-gradient(100deg,var(--color-persimmon),var(--color-orchid))] blur-xl"
        initial={false}
        animate={{ opacity: isAlert ? 0.85 : 0, scale: isAlert ? 1 : 0.9 }}
        transition={wash}
      />

      <span
        className={`relative inline-flex w-full items-center overflow-hidden rounded-full border-2 border-(--button-edge,var(--color-ink)) bg-orchid font-semibold whitespace-nowrap ${sizes[size].face}`}
      >
        <m.span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 w-[200%] ${
            tone === 'loud'
              ? 'bg-[linear-gradient(100deg,var(--color-persimmon)_22%,var(--color-orchid)_62%,var(--color-butter)_88%)]'
              : 'bg-[linear-gradient(100deg,var(--color-pistachio-pale)_45%,var(--color-butter)_60%,var(--color-orchid)_90%)]'
          }`}
          initial={false}
          animate={{ x: isAlert ? '-38%' : '0%' }}
          transition={springs.settle}
        />
        {slots
          .filter((key) => key !== 'idle')
          .map((key) => (
            <m.span
              key={key}
              aria-hidden="true"
              className={`absolute inset-0 ${washes[key]}`}
              initial={false}
              animate={{ opacity: key === slot ? 1 : 0 }}
              transition={wash}
            />
          ))}

        <span
          aria-hidden="true"
          className={`relative shrink-0 transition-colors duration-300 ${textColour[slot]} ${sizes[size].icon}`}
        >
          {icon}
        </span>

        <span className="relative grid flex-1 justify-items-start">
          {slots.map((key) => {
            const isCurrent = key === slot
            const distance = isCurrent ? 0 : reel[key] < reel[slot] ? -60 : 60
            return (
              <m.span
                key={key}
                aria-hidden={!isCurrent}
                className={`col-start-1 row-start-1 ${textColour[key]}`}
                initial={false}
                animate={{ opacity: isCurrent ? 1 : 0, y: `${distance}%` }}
                transition={isCurrent ? arrive : leave}
              >
                {labels[key]}
              </m.span>
            )
          })}
        </span>
      </span>
    </span>
  )
}
