'use client'

import { useCallback, useSyncExternalStore } from 'react'

// Saved homes and recently viewed homes live in this browser only (no account needed).
// The saved key predates the rebrand; keeping it preserves existing shortlists.
const SAVED_KEY = 'turaneza-shortlist-v1'
const RECENT_KEY = 'turakgl-recent-v1'
export const SAVED_LIMIT = 20
const RECENT_LIMIT = 6
const EVENT = 'turakgl-storage'
const EMPTY: string[] = []

const cache = new Map<string, { raw: string | null; ids: string[] }>()

function read(key: string): string[] {
  let raw: string | null = null
  try { raw = localStorage.getItem(key) } catch { return EMPTY }
  const hit = cache.get(key)
  if (hit && hit.raw === raw) return hit.ids
  let ids = EMPTY
  try {
    const parsed = JSON.parse(raw || '[]')
    if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === 'string')
  } catch { /* corrupt value: treat as empty */ }
  cache.set(key, { raw, ids })
  return ids
}

function write(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
    window.dispatchEvent(new Event(EVENT))
    return true
  } catch { return false }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

function useIds(key: string) {
  return useSyncExternalStore(subscribe, () => read(key), () => EMPTY)
}

export function useSavedHomes() {
  const saved = useIds(SAVED_KEY)
  // Returns 'saved' | 'removed' | 'full' | 'unavailable' so callers can tell the user what happened.
  const toggle = useCallback((id: string) => {
    const current = read(SAVED_KEY)
    if (current.includes(id)) return write(SAVED_KEY, current.filter((x) => x !== id)) ? 'removed' : 'unavailable'
    if (current.length >= SAVED_LIMIT) return 'full'
    return write(SAVED_KEY, [id, ...current]) ? 'saved' : 'unavailable'
  }, [])
  return { saved, toggle }
}

export function useRecentHomes() {
  return useIds(RECENT_KEY)
}

export function recordView(id: string) {
  write(RECENT_KEY, [id, ...read(RECENT_KEY).filter((x) => x !== id)].slice(0, RECENT_LIMIT))
}
