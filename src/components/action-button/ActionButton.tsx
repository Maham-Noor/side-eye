'use client'

import { m, useReducedMotionConfig } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Eye, type Mood } from '@/components/eye/Eye'
import { useGaze } from '@/components/eye/use-gaze'
import { canStart, type ActionPhase } from '@/lib/action-machine'
import { throwConfetti } from '@/lib/confetti'
import { springs } from '@/lib/motion'
import { ButtonFace, type ActionLabels, type ButtonSize, type ButtonTone } from './ButtonFace'

type Props = {
  phase: ActionPhase
  labels: ActionLabels
  /** Read out by screen readers when it changes. Defaults to the label. */
  announcements?: Partial<Record<'loading' | 'success' | 'error', string>>
  disabled?: boolean
  /** Use "submit" inside a form, and let the form's submit handler do the work. */
  type?: 'button' | 'submit'
  onPress?: () => void
  /** Pressed while disabled, for example to move focus to what is missing. */
  onDisabledPress?: () => void
  /** Replaces the eye. Receives the mood, so it can change with the button. */
  renderIcon?: (mood: Mood) => ReactNode
  size?: ButtonSize
  tone?: ButtonTone
  className?: string
}

/**
 * A button that shows what its action is doing. It draws the phase it is given
 * and never starts anything itself; pair it with `useAction`.
 *
 * It uses aria-disabled and not the disabled attribute, because a disabled
 * element loses keyboard focus, and the person would be thrown out of place
 * every time something loads.
 */
export function ActionButton({
  phase,
  labels,
  announcements,
  disabled = false,
  type = 'button',
  onPress,
  onDisabledPress,
  renderIcon,
  size = 'large',
  tone = 'loud',
  className = '',
}: Props) {
  const button = useRef<HTMLButtonElement>(null)
  const eye = useRef<HTMLSpanElement>(null)
  const still = useReducedMotionConfig() ?? false
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  const isDisabled = disabled && phase === 'idle'
  const isReady = canStart(phase) && !isDisabled
  const isEngaged = isHovered || isFocused
  const mood: Mood = isDisabled ? 'disabled' : phase === 'idle' && isEngaged ? 'alert' : phase
  const gaze = useGaze(eye, isHovered && mood === 'alert')

  useEffect(() => {
    if (phase === 'success' && !still && button.current) throwConfetti(button.current, size)
  }, [phase, size, still])

  const handleClick = (event: MouseEvent) => {
    if (isReady) {
      onPress?.()
      return
    }
    // Also stops a submit button from submitting its form.
    event.preventDefault()
    if (isDisabled) onDisabledPress?.()
  }

  const announcement = phase === 'idle' ? '' : (announcements?.[phase] ?? labels[phase])

  return (
    <>
      <m.button
        ref={button}
        type={type}
        data-mood={mood}
        aria-disabled={!isReady}
        aria-busy={phase === 'loading'}
        className={`relative inline-flex rounded-full select-none ${isReady ? '' : phase === 'loading' ? 'cursor-progress' : 'cursor-default'} ${className}`}
        initial={false}
        animate={{ y: isReady && isEngaged ? -3 : 0 }}
        whileTap={isReady ? { scale: 0.965, y: 0 } : undefined}
        transition={springs.press}
        onClick={handleClick}
        onPointerEnter={(event) => setIsHovered(event.pointerType !== 'touch')}
        onPointerLeave={() => setIsHovered(false)}
        onFocus={(event) => setIsFocused(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setIsFocused(false)}
      >
        <ButtonFace
          className="w-full"
          mood={mood}
          labels={labels}
          size={size}
          tone={tone}
          icon={
            <span ref={eye} className="block size-full">
              {renderIcon ? (
                renderIcon(mood)
              ) : (
                <Eye mood={mood} gaze={isHovered ? gaze : undefined} />
              )}
            </span>
          }
        />
      </m.button>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </>
  )
}
