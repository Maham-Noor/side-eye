import type { Transition } from 'motion/react'

/**
 * Every duration, curve and spring in the app lives here, so all controls move
 * alike. Things a person moves (press, hover, gaze) are springs, because a
 * spring can change direction midway. Things that change meaning (labels,
 * colours) are short, timed fades.
 */

/** Fast start, soft landing: for things arriving. */
export const easeOut = [0.22, 1, 0.36, 1] as const
/** Soft start, fast finish: for things leaving. */
export const easeIn = [0.55, 0, 1, 0.45] as const

export const durations = {
  /** Old label leaving. */
  leave: 0.14,
  /** New label arriving. */
  arrive: 0.24,
  /** Colour washing across the button. */
  wash: 0.32,
} as const

export const springs = {
  /** Finger down, finger up. Stiff, so it feels attached to the hand. */
  press: { type: 'spring', stiffness: 700, damping: 32 },
  /** Lift on hover and the eyelid. Settles with almost no bounce. */
  settle: { type: 'spring', stiffness: 380, damping: 28 },
  /** The success check. The only visible overshoot in the system. */
  cheer: { type: 'spring', stiffness: 520, damping: 18 },
} as const satisfies Record<string, Transition>

/** The iris following a pointer or moving to a new pose. */
export const gazeSpring = { stiffness: 260, damping: 24, mass: 0.6 } as const

export const arrive: Transition = { duration: durations.arrive, ease: easeOut, delay: 0.06 }
export const leave: Transition = { duration: durations.leave, ease: easeIn }
export const wash: Transition = { duration: durations.wash, ease: easeOut }

export const timings = {
  /** A very fast answer still shows loading this long, so it never flickers. */
  minimumLoadingMs: 500,
  /** Long enough to read "Seen it" once, short enough not to hold anyone up. */
  successHoldMs: 1600,
} as const
