/**
 * usePatronAutoSave Hook
 *
 * Auto-saves patron edit form data to localStorage with debouncing.
 * Features:
 * - Debounced auto-save (saves 2 seconds after last change)
 * - Detects unsaved changes for navigation warning
 * - Restores draft data on page reload
 * - Clears draft on successful save
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { BRIEF_FEEDBACK_DURATION_MS } from '@/constants/timeouts'

// ==================== Types ====================

export interface PatronDraftData {
  first_name: string
  last_name: string
  email: string
  phone: string | null
  address: string | null
}

interface StoredDraft extends PatronDraftData {
  patronId: number
  savedAt: number
}

export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface UsePatronAutoSaveOptions {
  patronId: number | null
  enabled: boolean
  debounceMs?: number
}

export interface UsePatronAutoSaveReturn {
  status: AutoSaveStatus
  lastSaved: Date | null
  hasUnsavedChanges: boolean
  hasPendingDraft: boolean
  pendingDraft: PatronDraftData | null
  saveNow: () => void
  clearDraft: () => void
  restoreDraft: () => PatronDraftData | null
  dismissPendingDraft: () => void
  setHasChanges: (value: boolean) => void
}

// ==================== Constants ====================

const STORAGE_KEY_PREFIX = 'lsc-patron-draft-'
const DEFAULT_DEBOUNCE = 2000
const DRAFT_EXPIRY_HOURS = 24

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

function getStorageKey(patronId: number): string {
  return `${STORAGE_KEY_PREFIX}${patronId}`
}

function loadDraft(patronId: number): StoredDraft | null {
  if (!isStorageAvailable()) return null

  try {
    const key = getStorageKey(patronId)
    const stored = localStorage.getItem(key)
    if (!stored) return null

    const draft = JSON.parse(stored) as StoredDraft

    // Check expiry
    const expiryMs = DRAFT_EXPIRY_HOURS * 60 * 60 * 1000
    if (Date.now() - draft.savedAt > expiryMs) {
      localStorage.removeItem(key)
      return null
    }

    return draft
  } catch {
    return null
  }
}

function saveDraft(patronId: number, data: PatronDraftData): boolean {
  if (!isStorageAvailable()) return false

  try {
    const draft: StoredDraft = {
      ...data,
      patronId,
      savedAt: Date.now(),
    }
    const key = getStorageKey(patronId)
    localStorage.setItem(key, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

function removeDraft(patronId: number): void {
  if (!isStorageAvailable()) return

  try {
    const key = getStorageKey(patronId)
    localStorage.removeItem(key)
  } catch {
    // Ignore errors
  }
}

// ==================== Hook ====================

export function usePatronAutoSave(
  currentData: PatronDraftData,
  options: UsePatronAutoSaveOptions
): UsePatronAutoSaveReturn {
  const { patronId, enabled, debounceMs = DEFAULT_DEBOUNCE } = options

  const [status, setStatus] = useState<AutoSaveStatus>('idle')
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [hasPendingDraft, setHasPendingDraft] = useState(false)
  const [pendingDraft, setPendingDraft] = useState<PatronDraftData | null>(null)

  const currentDataRef = useRef(currentData)
  const lastSavedDataRef = useRef<PatronDraftData | null>(null)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const initialCheckDoneRef = useRef(false)

  // Update ref when data changes
  useEffect(() => {
    currentDataRef.current = currentData
  }, [currentData])

  // Core save function
  const performSave = useCallback(() => {
    if (!enabled || !patronId) return

    const data = currentDataRef.current

    // Don't save empty data
    if (!data.first_name.trim() && !data.last_name.trim()) {
      return
    }

    setStatus('saving')

    const success = saveDraft(patronId, data)

    if (success) {
      lastSavedDataRef.current = { ...data }
      setStatus('saved')
      setLastSaved(new Date())
      // Reset to idle after a moment
      setTimeout(() => setStatus('idle'), BRIEF_FEEDBACK_DURATION_MS)
    } else {
      setStatus('error')
    }
  }, [enabled, patronId])

  // Debounced save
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

  // Clear draft
  const clearDraft = useCallback(() => {
    if (patronId) {
      removeDraft(patronId)
    }
    lastSavedDataRef.current = null
    setLastSaved(null)
    setStatus('idle')
    setHasUnsavedChanges(false)
    setHasPendingDraft(false)
    setPendingDraft(null)
  }, [patronId])

  // Restore draft
  const restoreDraft = useCallback((): PatronDraftData | null => {
    if (!patronId) return null
    const draft = loadDraft(patronId)
    if (!draft) return null
    return {
      first_name: draft.first_name,
      last_name: draft.last_name,
      email: draft.email,
      phone: draft.phone,
      address: draft.address,
    }
  }, [patronId])

  // Dismiss pending draft
  const dismissPendingDraft = useCallback(() => {
    if (patronId) {
      removeDraft(patronId)
    }
    setHasPendingDraft(false)
    setPendingDraft(null)
  }, [patronId])

  // Set has changes manually
  const setHasChanges = useCallback((value: boolean) => {
    setHasUnsavedChanges(value)
  }, [])

  // Check for pending draft on mount/patron change
  useEffect(() => {
    if (!enabled || !patronId) {
      initialCheckDoneRef.current = false
      return
    }

    if (initialCheckDoneRef.current) return
    initialCheckDoneRef.current = true

    const draft = loadDraft(patronId)
    if (draft) {
      setHasPendingDraft(true)
      setPendingDraft({
        first_name: draft.first_name,
        last_name: draft.last_name,
        email: draft.email,
        phone: draft.phone,
        address: draft.address,
      })
    }
  }, [enabled, patronId])

  // Reset when patron changes
  useEffect(() => {
    initialCheckDoneRef.current = false
    setHasPendingDraft(false)
    setPendingDraft(null)
    setStatus('idle')
    setLastSaved(null)
    lastSavedDataRef.current = null
  }, [patronId])

  // Trigger debounced save when data changes
  useEffect(() => {
    if (!enabled || !patronId) return
    if (!initialCheckDoneRef.current) return

    setHasUnsavedChanges(true)
    debouncedSave()
  }, [
    enabled,
    patronId,
    currentData.first_name,
    currentData.last_name,
    currentData.email,
    currentData.phone,
    currentData.address,
    debouncedSave,
  ])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [])

  // Warn on page unload if there are unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = 'You have unsaved changes. Are you sure you want to leave?'
      return e.returnValue
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  return useMemo(() => ({
    status,
    lastSaved,
    hasUnsavedChanges,
    hasPendingDraft,
    pendingDraft,
    saveNow,
    clearDraft,
    restoreDraft,
    dismissPendingDraft,
    setHasChanges,
  }), [
    status,
    lastSaved,
    hasUnsavedChanges,
    hasPendingDraft,
    pendingDraft,
    saveNow,
    clearDraft,
    restoreDraft,
    dismissPendingDraft,
    setHasChanges,
  ])
}

export default usePatronAutoSave
