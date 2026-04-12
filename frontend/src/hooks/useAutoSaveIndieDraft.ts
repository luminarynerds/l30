/**
 * Auto-save Hook for Indie Book Drafts
 *
 * Features:
 * - Saves draft to localStorage every 30 seconds (or on significant changes)
 * - Detects and offers to restore unsaved drafts on page load
 * - Clears auto-saved draft on successful form submission
 * - Shows subtle indicator when auto-save occurs
 * - Handles multiple tabs, storage quota exceeded, and conflicting edits
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { logger } from '@/utils/logger'
import { AUTOSAVE_DEBOUNCE_MS, AUTOSAVE_INTERVAL_MS } from '@/constants/timeouts'
import type { ContentRating } from '@/api/indie-api'

// ==================== Types ====================

export interface BookDraftData {
  title: string
  description: string
  genre: string
  subjects: string[]
  language: string
  isbn: string
  publicationYear: number | ''
  contentRating: ContentRating
  contentWarnings: string[]
  coverUrl: string
  purchaseUrl: string
}

interface StoredDraft extends BookDraftData {
  savedAt: number // timestamp
  tabId: string   // unique tab identifier
  ebookId: string | null // null for new books, book ID for edits
  serverUpdatedAt: string | null // track server timestamp for conflict detection
  version: number // schema version for future migrations
}

export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface AutoSaveState {
  lastSaved: Date | null
  isSaving: boolean
  hasConflict: boolean
  conflictDraft: StoredDraft | null
  hasPendingDraft: boolean
  pendingDraft: StoredDraft | null
  error: string | null
}

export interface UseAutoSaveOptions {
  ebookId: string | null // null for new books
  enabled: boolean
  saveIntervalMs?: number // default 30 seconds
  debounceMs?: number // default 2 seconds
  serverUpdatedAt?: string | null // from the ebook data
  onAutoSaveToServer?: () => void // callback to trigger server save
}

export interface UseAutoSaveReturn {
  state: AutoSaveState
  saveNow: () => void
  clearDraft: () => void
  restoreDraft: () => BookDraftData | null
  dismissConflict: (useLocal: boolean) => void
  dismissPendingDraft: (restore: boolean) => void
}

// ==================== Constants ====================

const STORAGE_KEY_PREFIX = 'indie-book-draft-'
const NEW_BOOK_KEY = 'indie-book-draft-new'
const DRAFT_VERSION = 1
const DEFAULT_SAVE_INTERVAL = AUTOSAVE_INTERVAL_MS
const DEFAULT_DEBOUNCE = AUTOSAVE_DEBOUNCE_MS
const DRAFT_EXPIRY_DAYS = 7

// Generate a unique tab ID
const TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

// ==================== Helpers ====================

function getStorageKey(ebookId: string | null): string {
  return ebookId ? `${STORAGE_KEY_PREFIX}${ebookId}` : NEW_BOOK_KEY
}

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

function isDraftExpired(draft: StoredDraft): boolean {
  const expiryMs = DRAFT_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  return Date.now() - draft.savedAt > expiryMs
}

function areDraftsEqual(a: BookDraftData, b: BookDraftData): boolean {
  return (
    a.title === b.title &&
    a.description === b.description &&
    a.genre === b.genre &&
    JSON.stringify(a.subjects) === JSON.stringify(b.subjects) &&
    a.language === b.language &&
    a.isbn === b.isbn &&
    a.publicationYear === b.publicationYear &&
    a.contentRating === b.contentRating &&
    JSON.stringify(a.contentWarnings) === JSON.stringify(b.contentWarnings) &&
    a.coverUrl === b.coverUrl &&
    a.purchaseUrl === b.purchaseUrl
  )
}

function loadDraft(ebookId: string | null): StoredDraft | null {
  if (!isStorageAvailable()) return null

  try {
    const key = getStorageKey(ebookId)
    const stored = localStorage.getItem(key)
    if (!stored) return null

    const draft = JSON.parse(stored) as StoredDraft

    // Check version compatibility
    if (draft.version !== DRAFT_VERSION) {
      logger.info('Draft version mismatch, discarding', { stored: draft.version, current: DRAFT_VERSION })
      localStorage.removeItem(key)
      return null
    }

    // Check expiry
    if (isDraftExpired(draft)) {
      logger.info('Draft expired, removing', { savedAt: new Date(draft.savedAt) })
      localStorage.removeItem(key)
      return null
    }

    return draft
  } catch (error: unknown) {
    logger.error('Failed to load draft:', error)
    return null
  }
}

function saveDraft(
  ebookId: string | null,
  data: BookDraftData,
  serverUpdatedAt: string | null
): { success: boolean; error?: string } {
  if (!isStorageAvailable()) {
    return { success: false, error: 'localStorage not available' }
  }

  const draft: StoredDraft = {
    ...data,
    savedAt: Date.now(),
    tabId: TAB_ID,
    ebookId,
    serverUpdatedAt,
    version: DRAFT_VERSION,
  }

  try {
    const key = getStorageKey(ebookId)
    localStorage.setItem(key, JSON.stringify(draft))
    return { success: true }
  } catch (error: unknown) {
    // Handle quota exceeded
    if (error instanceof DOMException &&
        (error.code === 22 || error.name === 'QuotaExceededError')) {
      logger.warn('Storage quota exceeded, attempting cleanup')

      // Try to clean up old drafts
      cleanupOldDrafts()

      // Try again
      try {
        const key = getStorageKey(ebookId)
        localStorage.setItem(key, JSON.stringify(draft))
        return { success: true }
      } catch {
        return { success: false, error: 'Storage quota exceeded' }
      }
    }

    logger.error('Failed to save draft:', error)
    return { success: false, error: 'Failed to save draft' }
  }
}

function cleanupOldDrafts(): void {
  if (!isStorageAvailable()) return

  const keysToRemove: string[] = []

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key?.startsWith(STORAGE_KEY_PREFIX) && key !== NEW_BOOK_KEY) continue

    try {
      const stored = localStorage.getItem(key)
      if (!stored) continue

      const draft = JSON.parse(stored) as StoredDraft
      if (isDraftExpired(draft)) {
        keysToRemove.push(key)
      }
    } catch {
      // Remove corrupted entries
      keysToRemove.push(key)
    }
  }

  keysToRemove.forEach(key => localStorage.removeItem(key))
  logger.info('Cleaned up old drafts', { removed: keysToRemove.length })
}

function removeDraft(ebookId: string | null): void {
  if (!isStorageAvailable()) return

  try {
    const key = getStorageKey(ebookId)
    localStorage.removeItem(key)
  } catch (error: unknown) {
    logger.error('Failed to remove draft:', error)
  }
}

// ==================== Hook ====================

export function useAutoSave(
  currentData: BookDraftData,
  options: UseAutoSaveOptions
): UseAutoSaveReturn {
  const {
    ebookId,
    enabled,
    saveIntervalMs = DEFAULT_SAVE_INTERVAL,
    debounceMs = DEFAULT_DEBOUNCE,
    serverUpdatedAt = null,
    onAutoSaveToServer,
  } = options

  // State
  const [state, setState] = useState<AutoSaveState>({
    lastSaved: null,
    isSaving: false,
    hasConflict: false,
    conflictDraft: null,
    hasPendingDraft: false,
    pendingDraft: null,
    error: null,
  })

  // Refs for stable values in callbacks
  const currentDataRef = useRef(currentData)
  const lastSavedDataRef = useRef<BookDraftData | null>(null)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const initialCheckDoneRef = useRef(false)
  const serverUpdatedAtRef = useRef(serverUpdatedAt)

  // Update refs when data changes
  useEffect(() => {
    currentDataRef.current = currentData
  }, [currentData])

  useEffect(() => {
    serverUpdatedAtRef.current = serverUpdatedAt
  }, [serverUpdatedAt])

  // Core save function
  const performSave = useCallback(() => {
    if (!enabled) return

    const data = currentDataRef.current

    // Don't save if nothing meaningful has been entered
    if (!data.title.trim() && !data.description.trim()) {
      return
    }

    // Don't save if nothing changed since last save
    if (lastSavedDataRef.current && areDraftsEqual(data, lastSavedDataRef.current)) {
      return
    }

    setState((prev: AutoSaveState) => ({ ...prev, isSaving: true, error: null }))

    // Read serverUpdatedAt from ref to get the latest value at save time
    const result = saveDraft(ebookId, data, serverUpdatedAtRef.current)

    if (result.success) {
      lastSavedDataRef.current = { ...data }
      setState((prev: AutoSaveState) => ({
        ...prev,
        isSaving: false,
        lastSaved: new Date(),
        error: null,
      }))
      logger.debug('Draft auto-saved', { ebookId, timestamp: new Date().toISOString() })
    } else {
      setState((prev: AutoSaveState) => ({
        ...prev,
        isSaving: false,
        error: result.error || 'Save failed',
      }))
    }
  }, [enabled, ebookId])

  // Debounced save (triggered on significant changes)
  const debouncedSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    saveTimeoutRef.current = setTimeout(performSave, debounceMs)
  }, [performSave, debounceMs])

  // Manual save
  const saveNow = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = null
    }
    performSave()
  }, [performSave])

  // Clear draft (on successful submission)
  const clearDraft = useCallback(() => {
    removeDraft(ebookId)
    lastSavedDataRef.current = null
    setState((prev: AutoSaveState) => ({
      ...prev,
      lastSaved: null,
      hasPendingDraft: false,
      pendingDraft: null,
    }))
    logger.info('Draft cleared', { ebookId })
  }, [ebookId])

  // Restore draft data
  const restoreDraft = useCallback((): BookDraftData | null => {
    const draft = loadDraft(ebookId)
    if (!draft) return null

    return {
      title: draft.title,
      description: draft.description,
      genre: draft.genre,
      subjects: draft.subjects,
      language: draft.language,
      isbn: draft.isbn,
      publicationYear: draft.publicationYear,
      contentRating: draft.contentRating,
      contentWarnings: draft.contentWarnings,
      coverUrl: draft.coverUrl,
      purchaseUrl: draft.purchaseUrl || '',
    }
  }, [ebookId])

  // Dismiss conflict (choose local or server version)
  const dismissConflict = useCallback((useLocal: boolean) => {
    if (useLocal && state.conflictDraft) {
      // User chose to keep local, mark as saved
      lastSavedDataRef.current = {
        title: state.conflictDraft.title,
        description: state.conflictDraft.description,
        genre: state.conflictDraft.genre,
        subjects: state.conflictDraft.subjects,
        language: state.conflictDraft.language,
        isbn: state.conflictDraft.isbn,
        publicationYear: state.conflictDraft.publicationYear,
        contentRating: state.conflictDraft.contentRating,
        contentWarnings: state.conflictDraft.contentWarnings,
        coverUrl: state.conflictDraft.coverUrl,
        purchaseUrl: state.conflictDraft.purchaseUrl || '',
      }
    } else {
      // User chose server version, clear local draft
      removeDraft(ebookId)
    }

    setState((prev: AutoSaveState) => ({
      ...prev,
      hasConflict: false,
      conflictDraft: null,
    }))
  }, [ebookId, state.conflictDraft])

  // Dismiss pending draft notification
  const dismissPendingDraft = useCallback((restore: boolean) => {
    if (!restore) {
      // User chose not to restore, clear the draft
      removeDraft(ebookId)
    }

    setState((prev: AutoSaveState) => ({
      ...prev,
      hasPendingDraft: false,
      pendingDraft: null,
    }))
  }, [ebookId])

  // Check for pending draft on mount
  useEffect(() => {
    if (!enabled || initialCheckDoneRef.current) return
    initialCheckDoneRef.current = true

    const draft = loadDraft(ebookId)
    if (!draft) return

    // Check if draft was saved by a different tab
    const isFromDifferentTab = draft.tabId !== TAB_ID

    // Check for conflict with server data
    if (ebookId && serverUpdatedAt && draft.serverUpdatedAt) {
      const serverTime = new Date(serverUpdatedAt).getTime()
      const draftServerTime = new Date(draft.serverUpdatedAt).getTime()

      if (serverTime > draftServerTime) {
        // Server has newer data - potential conflict
        setState((prev: AutoSaveState) => ({
          ...prev,
          hasConflict: true,
          conflictDraft: draft,
        }))
        return
      }
    }

    // Check if there's meaningful content to restore
    const hasContent = draft.title.trim() || draft.description.trim()
    if (!hasContent) return

    // Check if draft is different from current data
    const currentIsEmpty = !currentData.title.trim() && !currentData.description.trim()
    const draftIsDifferent = !areDraftsEqual(draft, currentData)

    if ((currentIsEmpty || (isFromDifferentTab && draftIsDifferent)) && hasContent) {
      setState((prev: AutoSaveState) => ({
        ...prev,
        hasPendingDraft: true,
        pendingDraft: draft,
      }))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ebookId]) // Intentionally not including currentData or serverUpdatedAt (read from ref)

  // Set up periodic save interval
  useEffect(() => {
    if (!enabled) return

    intervalRef.current = setInterval(performSave, saveIntervalMs)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [enabled, performSave, saveIntervalMs])

  // Trigger debounced save on significant data changes
  useEffect(() => {
    if (!enabled) return
    if (!initialCheckDoneRef.current) return // Wait for initial check

    debouncedSave()
  }, [
    enabled,
    currentData.title,
    currentData.description,
    currentData.genre,
    currentData.contentRating,
    debouncedSave,
  ])

  // Listen for storage events (cross-tab communication)
  useEffect(() => {
    if (!enabled) return

    const handleStorageChange = (event: StorageEvent) => {
      const key = getStorageKey(ebookId)
      if (event.key !== key) return

      if (event.newValue) {
        try {
          const newDraft = JSON.parse(event.newValue) as StoredDraft

          // Another tab saved a draft
          if (newDraft.tabId !== TAB_ID) {
            logger.info('Draft updated from another tab', { tabId: newDraft.tabId })

            // Check if it conflicts with our current unsaved changes
            if (lastSavedDataRef.current && !areDraftsEqual(currentDataRef.current, lastSavedDataRef.current)) {
              setState((prev: AutoSaveState) => ({
                ...prev,
                hasConflict: true,
                conflictDraft: newDraft,
              }))
            }
          }
        } catch (error: unknown) {
          logger.error('Failed to parse storage event:', error)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [enabled, ebookId])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  // Trigger server save periodically for draft status books
  useEffect(() => {
    if (!enabled || !ebookId || !onAutoSaveToServer) return

    // Save to server every 2 minutes for existing drafts
    const serverSaveInterval = setInterval(() => {
      const data = currentDataRef.current
      if (data.title.trim() && data.description.trim()) {
        onAutoSaveToServer()
      }
    }, 120000) // 2 minutes

    return () => clearInterval(serverSaveInterval)
  }, [enabled, ebookId, onAutoSaveToServer])

  return useMemo(() => ({
    state,
    saveNow,
    clearDraft,
    restoreDraft,
    dismissConflict,
    dismissPendingDraft,
  }), [state, saveNow, clearDraft, restoreDraft, dismissConflict, dismissPendingDraft])
}

export default useAutoSave
