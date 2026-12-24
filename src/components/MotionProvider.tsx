'use client'

import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** "user" follows the operating system. "always" is only for the lab's preview. */
  reducedMotion?: 'user' | 'always'
}

export function MotionProvider({ children, reducedMotion = 'user' }: Props) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={reducedMotion}>{children}</MotionConfig>
    </LazyMotion>
  )
}
