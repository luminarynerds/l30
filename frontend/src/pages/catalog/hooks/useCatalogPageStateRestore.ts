/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

type ViewMode = 'list' | 'grid'

interface SavedState {
  entryKey: string
  scrollY: number
  focusedIndex: number
  isDrawerOpen: boolean
  viewMode: ViewMode
}

interface Options {
  /** Restore is gated until results are ready so window has enough height. */
  resultsReady: boolean
  isDrawerOpen: boolean
  setIsDrawerOpen: (v: boolean) => void
  viewMode: ViewMode
  setViewMode: (m: ViewMode) => void
}

function readState(storageKey: string): SavedState | null {
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SavedState>
    if (
      typeof parsed.scrollY !== 'number' ||
      typeof parsed.isDrawerOpen !== 'boolean' ||
      (parsed.viewMode !== 'list' && parsed.viewMode !== 'grid')
    ) {
      return null
    }
    return {
      scrollY: parsed.scrollY,
      isDrawerOpen: parsed.isDrawerOpen,
      viewMode: parsed.viewMode,
      entryKey: typeof parsed.entryKey === 'string' ? parsed.entryKey : '',
      focusedIndex: typeof parsed.focusedIndex === 'number' ? parsed.focusedIndex : -1,
    }
  } catch {
    return null
  }
}

function writeState(storageKey: string, state: SavedState): void {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    // private mode / quota — silently drop
  }
}

export function useCatalogPageStateRestore({
  resultsReady,
  isDrawerOpen,
  setIsDrawerOpen,
  viewMode,
  setViewMode,
}: Options): void {
  // The browser URL already points at the book when React unmounts the list.
  // Capture its route here and use the history entry to distinguish searches.
  const { pathname, key } = useLocation()
  // React Router calls every direct visit "default". Distinguish fresh URLs
  // without putting queries in storage. Older browsers can still restore on
  // Back within the same document using its start time.
  const [directKey] = useState(() => {
    const { navigation } = window as Window & { navigation?: { currentEntry?: NavigationHistoryEntry | null } }
    return navigation?.currentEntry?.key || 'initial-' + performance.timeOrigin
  })
  const entryKey = key === 'default' ? directKey : key
  const storageKey = 'catalog-state:' + pathname
  const [saved] = useState(() => readState(storageKey))
  const latestRef = useRef({ isDrawerOpen, viewMode, entryKey })
  latestRef.current = { isDrawerOpen, viewMode, entryKey }

  const hasRestoredDrawerRef = useRef(false)
  const hasRestoredScrollRef = useRef(false)

  // Restore drawer and display preferences once per visit.
  useEffect(() => {
    if (hasRestoredDrawerRef.current) return
    hasRestoredDrawerRef.current = true
    if (!saved) return
    if (saved.isDrawerOpen !== isDrawerOpen) setIsDrawerOpen(saved.isDrawerOpen)
    if (saved.viewMode !== viewMode) setViewMode(saved.viewMode)
    // Intentionally only on mount — restoring once is the contract.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Wait for the results to give the document its full height. A new search
  // can reuse the display preferences without inheriting the old position.
  useEffect(() => {
    if (hasRestoredScrollRef.current || !resultsReady || saved?.entryKey !== entryKey) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        hasRestoredScrollRef.current = true
        window.scrollTo({ top: saved.scrollY, behavior: 'instant' })
        if (saved.focusedIndex >= 0) {
          const link = document.querySelectorAll<HTMLAnchorElement>('#results-top h3 a')[saved.focusedIndex]
          link?.focus({ preventScroll: true })
        }
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [entryKey, resultsReady, saved])

  // Layout cleanup runs while the list and its focused link are still mounted.
  // Save only a row index, never the search terms or the title the patron read.
  useLayoutEffect(() => {
    const save = () => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('#results-top h3 a'))
      writeState(storageKey, {
        ...latestRef.current,
        scrollY: window.scrollY,
        focusedIndex: links.findIndex(link => link === document.activeElement),
      })
    }
    window.addEventListener('beforeunload', save)
    return () => {
      window.removeEventListener('beforeunload', save)
      save()
    }
  }, [storageKey])
}
