'use client'

import { useSyncExternalStore } from 'react'

/** Pages kept for later, newest first, in this browser only. */
const KEY = 'side-eye:saved-pages'
const LIMIT = 6
const none: string[] = []

const listeners = new Set<() => void>()
let lastText: string | null = null
let lastPages = none

function read(): string[] {
  let text: string | null = null
  try {
    text = localStorage.getItem(KEY)
  } catch {
    // Storage is blocked, so nothing is saved.
  }
  if (text !== lastText) {
    lastText = text
    lastPages = parse(text)
  }
  return lastPages
}

function parse(text: string | null): string[] {
  try {
    const value: unknown = JSON.parse(text ?? '[]')
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : none
  } catch {
    return none
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function savePage(url: string) {
  const pages = [url, ...read().filter((page) => page !== url)].slice(0, LIMIT)
  try {
    localStorage.setItem(KEY, JSON.stringify(pages))
  } catch {
    throw new Error('This browser is not letting us save.')
  }
  listeners.forEach((listener) => listener())
}

export function useSavedPages() {
  return useSyncExternalStore(subscribe, read, () => none)
}
