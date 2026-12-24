'use client'

import { animate, m, useReducedMotionConfig, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { useEffect } from 'react'
import { gazeSpring, springs, wash } from '@/lib/motion'

export type Mood = 'disabled' | 'idle' | 'alert' | 'loading' | 'success' | 'error'

/** Where the eye is looking. Both run from -1 to 1. */
export type Gaze = { x: MotionValue<number>; y: MotionValue<number> }

type Pose = {
  /** How much of the eye the lid covers, from 0 to 1. */
  lid: number
  /** Tilt of the lid in degrees. Negative is suspicious, positive is sad. */
  tilt: number
  x: number
  y: number
}

const poses: Record<Mood, Pose> = {
  disabled: { lid: 1.04, tilt: 0, x: 0, y: 0 },
  idle: { lid: 0.43, tilt: -9, x: 0.9, y: 0.15 },
  alert: { lid: 0.04, tilt: 0, x: 0.8, y: 0 },
  loading: { lid: 0.2, tilt: 0, x: 0, y: 0.15 },
  success: { lid: 1.04, tilt: 0, x: 0, y: 0 },
  error: { lid: 0.52, tilt: 15, x: -0.2, y: 0.85 },
}

/** How far the iris can move, as a share of the eye's width. */
const REACH = 21
const LID_HEIGHT = 1.5

type Props = {
  mood: Mood
  /** Followed while the eye is idle or alert. Without it, the eye holds its pose. */
  gaze?: Gaze
  /** For the left eye of a pair, so the lids tilt towards each other. */
  mirrored?: boolean
  /** Draws the loading ring and the success check. */
  withSignals?: boolean
}

/**
 * One cartoon eye that fills its parent. It is only decoration: the words next
 * to it always say the same thing. Everything that moves is a transform or an
 * opacity, so moving it never changes the page layout.
 */
export function Eye({ mood, gaze, mirrored = false, withSignals = true }: Props) {
  const still = useReducedMotionConfig() ?? false
  const pose = poses[mood]
  const x = useSpring(pose.x, gazeSpring)
  const y = useSpring(pose.y, gazeSpring)
  const irisX = useTransform(x, (value) => `${value * REACH}%`)
  const irisY = useTransform(y, (value) => `${value * REACH}%`)

  useEffect(() => {
    if (still) {
      x.jump(pose.x)
      y.jump(pose.y)
      return
    }

    y.set(pose.y)

    if (mood === 'loading') {
      // Reading: a slow sweep along the line, then a quick jump to the next one.
      const reading = animate(-0.95, 0.95, {
        duration: 0.85,
        ease: 'linear',
        repeat: Infinity,
        repeatDelay: 0.08,
        onUpdate: (value) => x.set(value),
      })
      return () => reading.stop()
    }

    x.set(pose.x)

    if (gaze && (mood === 'alert' || mood === 'idle')) {
      const stopX = gaze.x.on('change', (value) => x.set(value))
      const stopY = gaze.y.on('change', (value) => y.set(value))
      return () => {
        stopX()
        stopY()
      }
    }
  }, [gaze, mood, pose, still, x, y])

  const tilt = mirrored ? -pose.tilt : pose.tilt

  return (
    <span aria-hidden="true" className="relative block size-full">
      {withSignals && (
        <m.span
          className="absolute -inset-[11%]"
          initial={false}
          animate={{ opacity: mood === 'loading' ? 1 : 0 }}
          transition={wash}
        >
          {/* A CSS animation, so it keeps turning even while the page is busy. */}
          <svg
            viewBox="0 0 100 100"
            className={`size-full ${mood !== 'loading' ? '' : still ? 'animate-breathe' : 'animate-orbit'}`}
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="96 193"
            />
          </svg>
        </m.span>
      )}

      <span className="absolute inset-0 overflow-hidden rounded-full bg-white">
        <m.span className="absolute inset-0" style={{ x: irisX, y: irisY }}>
          <span className="absolute inset-[21%] rounded-full bg-[radial-gradient(circle_at_50%_60%,var(--color-butter)_20%,var(--color-persimmon)_72%)]" />
          <span className="absolute inset-[33%] rounded-full bg-ink" />
          <span className="absolute top-[33%] left-[52%] size-[13%] rounded-full bg-white" />
        </m.span>

        <m.span
          className="absolute bottom-full -left-1/4 w-[150%] border-b-[length:max(2px,0.06em)] border-ink bg-orchid"
          style={{ height: `${LID_HEIGHT * 100}%` }}
          initial={false}
          animate={{ y: `${(pose.lid / LID_HEIGHT) * 100}%`, rotate: tilt }}
          transition={springs.settle}
        />

        {withSignals ? (
          <>
            <m.svg
              viewBox="0 0 100 100"
              className="absolute inset-0 size-full"
              initial={false}
              animate={
                mood === 'success'
                  ? { opacity: 1, scale: 1, rotate: 0 }
                  : { opacity: 0, scale: 0.4, rotate: -24 }
              }
              transition={
                mood === 'success'
                  ? { default: { ...springs.cheer, delay: 0.1 }, opacity: { ...wash, delay: 0.1 } }
                  : wash
              }
            >
              <path
                d="M27 52 L44 69 L74 34"
                fill="none"
                stroke="var(--color-ink)"
                strokeWidth="13"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </m.svg>
            <m.svg
              viewBox="0 0 100 100"
              className="absolute inset-0 size-full"
              initial={false}
              animate={{ opacity: mood === 'disabled' ? 1 : 0 }}
              transition={wash}
            >
              <path
                d="M20 52 Q50 78 80 52 M33 63 L27 74 M50 67 V80 M67 63 L73 74"
                fill="none"
                stroke="var(--color-ink)"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </m.svg>
          </>
        ) : (
          // Without a check to show, success is a pair of happy closed eyes.
          <m.svg
            viewBox="0 0 100 100"
            className="absolute inset-0 size-full"
            initial={false}
            animate={{ opacity: mood === 'success' ? 1 : 0, scale: mood === 'success' ? 1 : 0.7 }}
            transition={{ default: springs.cheer, opacity: wash }}
          >
            <path
              d="M22 62 Q50 24 78 62"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="9"
              strokeLinecap="round"
            />
          </m.svg>
        )}
      </span>
      <span className="absolute inset-0 rounded-full border-[length:max(2px,0.05em)] border-ink" />
    </span>
  )
}
