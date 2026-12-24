'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

/** Whole seconds left until a moment, counting down to 0. */
export function useSecondsUntil(moment: number | undefined) {
  const [now, setNow] = useState(() => Date.now())
  const seconds = moment ? Math.max(0, Math.ceil((moment - now) / 1000)) : 0

  useEffect(() => {
    if (!moment) return
    const tick = () => {
      setNow(Date.now())
      if (Date.now() >= moment) clearInterval(timer)
    }
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [moment])

  return seconds
}

/** True once something has been going on for a while. */
export function useIsSlow(isWaiting: boolean, afterMs: number) {
  const [isSlow, setIsSlow] = useState(false)
  useEffect(() => {
    if (!isWaiting) return
    const timer = setTimeout(() => setIsSlow(true), afterMs)
    return () => {
      clearTimeout(timer)
      setIsSlow(false)
    }
  }, [afterMs, isWaiting])
  return isSlow
}

function subscribe(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

export const useIsOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
