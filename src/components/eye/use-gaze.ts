'use client'

import { cancelFrame, frame, useMotionValue } from 'motion/react'
import { useEffect, useMemo } from 'react'
import type { RefObject } from 'react'
import type { Gaze } from './Eye'

const clamp = (value: number) => Math.max(-1, Math.min(1, value))

/**
 * Points a gaze from the middle of an element to the mouse, wherever it is on
 * the page. The values change outside React, so following the mouse never
 * re-renders anything. Touches are ignored: a finger does not hover.
 */
export function useGaze(ref: RefObject<HTMLElement | null>, enabled = true): Gaze {
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  useEffect(() => {
    if (!enabled) return
    let pointerX = 0
    let pointerY = 0

    // Measured in Motion's read step, at most once per frame, before any writes.
    const look = () => {
      const box = ref.current?.getBoundingClientRect()
      if (!box || box.width === 0) return
      const reach = Math.max(box.width * 1.5, 140)
      x.set(clamp((pointerX - box.left - box.width / 2) / reach))
      y.set(clamp((pointerY - box.top - box.height / 2) / reach))
    }

    const follow = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      pointerX = event.clientX
      pointerY = event.clientY
      frame.read(look)
    }

    window.addEventListener('pointermove', follow, { passive: true })
    return () => {
      window.removeEventListener('pointermove', follow)
      cancelFrame(look)
    }
  }, [enabled, ref, x, y])

  return useMemo(() => ({ x, y }), [x, y])
}
