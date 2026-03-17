/**
 * useRecentPatrons Hook
 *
 * Manages recently viewed patrons with localStorage persistence.
 * Features:
 * - Tracks last 10 viewed patrons
 * - Pin/favorite patrons (starred patrons appear first)
 * - Clear history functionality
 * - Cross-tab synchronization via storage events
 *
 * SECURITY NOTE:
 * This hook intentionally does NOT store sensitive PII (email, phone, address)
 * in localStorage to protect patron privacy on shared workstations.
 * Only minimal identification data is stored:
 * - id: Required to fetch full patron data when needed
 * - first_name, last_name: For display purposes only
 * - library_card: For quick patron identification
 * - is_active: For visual status indication
 *
 * Full patron details should always be fetched from the API when needed,
 * not retrieved from localStorage cache.
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import type { Patron } from '@/api/staff-api'

// ==================== Types ====================

/**
 * Minimal patron data stored in localStorage.
 * SECURITY: Does NOT include email, phone, address, or other sensitive PII.
 */
export interface RecentPatron {
  id: number
  first_name: string
  last_name: string
  library_card: string | null
  // SECURITY: email is intentionally NOT stored in localStorage to protect PII
  // on shared workstations. Fetch from API when needed.
  is_active: boolean
  viewedAt: number // timestamp
  isPinned: boolean
}

interface RecentPatronsState {
  recentPatrons: RecentPatron[]
  pinnedPatrons: RecentPatron[]
}

export interface UseRecentPatronsReturn {
  recentPatrons: RecentPatron[]
  pinnedPatrons: RecentPatron[]
  allPatrons: RecentPatron[] // Combined: pinned first, then recent
  addRecentPatron: (patron: Patron) => void
  removeRecentPatron: (patronId: number) => void
  togglePinPatron: (patronId: number) => void
  clearHistory: () => void
  clearPinned: () => void
  isPinned: (patronId: number) => boolean
  /**
   * SECURITY: Clears ALL patron data from localStorage.
   * Call this on user logout to protect patron privacy on shared workstations.
   */
  clearAllPatronData: () => void
}

// ==================== Constants ====================

const STORAGE_KEY = 'l30-recent-patrons'
const PINNED_STORAGE_KEY = 'l30-pinned-patrons'
const MAX_RECENT = 10
const MAX_PINNED = 20

// ==================== Helpers ====================

function isStorageAvailable(): boolean {
  try {
    const test = '__storage_test__'
    localStorage.setItem(test, test)
    localStorage.removeItem(test)
    return true
  } catch {
    return false
  }
}

function loadFromStorage<T>(key: string, defaultValue: T): T {
  if (!isStorageAvailable()) return defaultValue

  try {
    const stored = localStorage.getItem(key)
    if (!stored) return defaultValue
    return JSON.parse(stored) as T
  } catch {
    return defaultValue
  }
}

function saveToStorage<T>(key: string, value: T): void {
  if (!isStorageAvailable()) return

  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Handle quota exceeded silently
  }
}

// ==================== Hook ====================

export function useRecentPatrons(): UseRecentPatronsReturn {
  const [state, setState] = useState<RecentPatronsState>(() => ({
    recentPatrons: loadFromStorage<RecentPatron[]>(STORAGE_KEY, []),
    pinnedPatrons: loadFromStorage<RecentPatron[]>(PINNED_STORAGE_KEY, []),
  }))

  // Sync with localStorage changes from other tabs
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const newRecent = JSON.parse(event.newValue) as RecentPatron[]
          setState(prev => ({ ...prev, recentPatrons: newRecent }))
        } catch {
          // Ignore parse errors
        }
      }
      if (event.key === PINNED_STORAGE_KEY && event.newValue) {
        try {
          const newPinned = JSON.parse(event.newValue) as RecentPatron[]
          setState(prev => ({ ...prev, pinnedPatrons: newPinned }))
        } catch {
          // Ignore parse errors
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  // Add a patron to recent list
  // SECURITY: Only stores minimal data - no email or sensitive PII
  const addRecentPatron = useCallback((patron: Patron) => {
    setState(prev => {
      // Check if already pinned - don't add to recent if pinned
      const isPinned = prev.pinnedPatrons.some(p => p.id === patron.id)
      if (isPinned) {
        // Just update the pinned patron's viewedAt and non-sensitive fields
        const updatedPinned = prev.pinnedPatrons.map(p =>
          p.id === patron.id
            ? { ...p, viewedAt: Date.now(), first_name: patron.first_name, last_name: patron.last_name, is_active: patron.is_active }
            : p
        )
        saveToStorage(PINNED_STORAGE_KEY, updatedPinned)
        return { ...prev, pinnedPatrons: updatedPinned }
      }

      // Remove existing entry if present
      const filtered = prev.recentPatrons.filter(p => p.id !== patron.id)

      // Create new entry with minimal data only (no email or sensitive PII)
      const newEntry: RecentPatron = {
        id: patron.id,
        first_name: patron.first_name,
        last_name: patron.last_name,
        library_card: patron.library_card,
        // SECURITY: email intentionally omitted - not stored in localStorage
        is_active: patron.is_active,
        viewedAt: Date.now(),
        isPinned: false,
      }

      // Add to front and limit to MAX_RECENT
      const updated = [newEntry, ...filtered].slice(0, MAX_RECENT)
      saveToStorage(STORAGE_KEY, updated)

      return { ...prev, recentPatrons: updated }
    })
  }, [])

  // Remove a patron from recent list
  const removeRecentPatron = useCallback((patronId: number) => {
    setState(prev => {
      const updated = prev.recentPatrons.filter(p => p.id !== patronId)
      saveToStorage(STORAGE_KEY, updated)
      return { ...prev, recentPatrons: updated }
    })
  }, [])

  // Toggle pin/unpin a patron
  const togglePinPatron = useCallback((patronId: number) => {
    setState(prev => {
      // Check if currently pinned
      const pinnedIndex = prev.pinnedPatrons.findIndex(p => p.id === patronId)

      if (pinnedIndex !== -1) {
        // Unpin: move to recent list
        const patron = prev.pinnedPatrons[pinnedIndex]!
        const updatedPinned = prev.pinnedPatrons.filter(p => p.id !== patronId)
        const unpinnedPatron: RecentPatron = {
          id: patron.id,
          first_name: patron.first_name,
          last_name: patron.last_name,
          library_card: patron.library_card,
          is_active: patron.is_active,
          isPinned: false,
          viewedAt: Date.now(),
        }
        const updatedRecent = [unpinnedPatron, ...prev.recentPatrons.filter(p => p.id !== patronId)].slice(0, MAX_RECENT)

        saveToStorage(PINNED_STORAGE_KEY, updatedPinned)
        saveToStorage(STORAGE_KEY, updatedRecent)

        return { pinnedPatrons: updatedPinned, recentPatrons: updatedRecent }
      } else {
        // Pin: move from recent to pinned
        const recentIndex = prev.recentPatrons.findIndex(p => p.id === patronId)
        if (recentIndex !== -1 && prev.pinnedPatrons.length < MAX_PINNED) {
          const patron = prev.recentPatrons[recentIndex]!
          const pinnedPatron: RecentPatron = {
            id: patron.id,
            first_name: patron.first_name,
            last_name: patron.last_name,
            library_card: patron.library_card,
            is_active: patron.is_active,
            isPinned: true,
            viewedAt: Date.now(),
          }
          const updatedRecent = prev.recentPatrons.filter(p => p.id !== patronId)
          const updatedPinned = [...prev.pinnedPatrons, pinnedPatron]

          saveToStorage(STORAGE_KEY, updatedRecent)
          saveToStorage(PINNED_STORAGE_KEY, updatedPinned)

          return { pinnedPatrons: updatedPinned, recentPatrons: updatedRecent }
        }
      }

      return prev
    })
  }, [])

  // Clear all recent history
  const clearHistory = useCallback(() => {
    setState(prev => {
      saveToStorage(STORAGE_KEY, [])
      return { ...prev, recentPatrons: [] }
    })
  }, [])

  // Clear all pinned patrons
  const clearPinned = useCallback(() => {
    setState(prev => {
      saveToStorage(PINNED_STORAGE_KEY, [])
      return { ...prev, pinnedPatrons: [] }
    })
  }, [])

  /**
   * SECURITY: Clear ALL patron data from localStorage.
   * This should be called on user logout to protect patron privacy,
   * especially on shared workstations in library environments.
   */
  const clearAllPatronData = useCallback(() => {
    if (isStorageAvailable()) {
      localStorage.removeItem(STORAGE_KEY)
      localStorage.removeItem(PINNED_STORAGE_KEY)
    }
    setState({ recentPatrons: [], pinnedPatrons: [] })
  }, [])

  // Check if a patron is pinned
  const isPinned = useCallback((patronId: number) => {
    return state.pinnedPatrons.some(p => p.id === patronId)
  }, [state.pinnedPatrons])

  // Combined list: pinned first (sorted by name), then recent (sorted by viewedAt)
  const allPatrons = useMemo(() => {
    const sortedPinned = [...state.pinnedPatrons].sort((a, b) =>
      `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`)
    )
    const sortedRecent = [...state.recentPatrons].sort((a, b) => b.viewedAt - a.viewedAt)
    return [...sortedPinned, ...sortedRecent]
  }, [state.pinnedPatrons, state.recentPatrons])

  return {
    recentPatrons: state.recentPatrons,
    pinnedPatrons: state.pinnedPatrons,
    allPatrons,
    addRecentPatron,
    removeRecentPatron,
    togglePinPatron,
    clearHistory,
    clearPinned,
    isPinned,
    clearAllPatronData,
  }
}

export default useRecentPatrons
