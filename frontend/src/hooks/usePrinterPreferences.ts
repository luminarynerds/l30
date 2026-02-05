/**
 * usePrinterPreferences Hook
 *
 * Manages printer preferences with localStorage persistence.
 * Features:
 * - Remembers last-used printer
 * - Stores default printing options (double-sided, copies, etc.)
 * - Cross-tab synchronization via storage events
 * - Graceful degradation if localStorage unavailable
 */

import { useState, useEffect, useCallback } from 'react'

// ==================== Types ====================

export interface PrinterPreferences {
  lastUsedPrinterId: string | null
  lastUsedPrinterName: string | null
  defaultCopies: number
  defaultDoubleSided: boolean
  defaultColorMode: 'color' | 'grayscale'
  updatedAt: number
}

export interface UsePrinterPreferencesReturn {
  preferences: PrinterPreferences
  setLastUsedPrinter: (printerId: string, printerName: string) => void
  setDefaultCopies: (copies: number) => void
  setDefaultDoubleSided: (doubleSided: boolean) => void
  setDefaultColorMode: (mode: 'color' | 'grayscale') => void
  clearPreferences: () => void
}

// ==================== Constants ====================

const STORAGE_KEY = 'lsc-printer-preferences'

const DEFAULT_PREFERENCES: PrinterPreferences = {
  lastUsedPrinterId: null,
  lastUsedPrinterName: null,
  defaultCopies: 1,
  defaultDoubleSided: true,
  defaultColorMode: 'color',
  updatedAt: Date.now(),
}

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

function loadFromStorage(): PrinterPreferences {
  if (!isStorageAvailable()) return DEFAULT_PREFERENCES

  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return DEFAULT_PREFERENCES
    return JSON.parse(stored) as PrinterPreferences
  } catch {
    return DEFAULT_PREFERENCES
  }
}

function saveToStorage(prefs: PrinterPreferences): void {
  if (!isStorageAvailable()) return

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch (e) {
    console.error('Failed to save printer preferences:', e)
  }
}

// ==================== Hook ====================

export function usePrinterPreferences(): UsePrinterPreferencesReturn {
  const [preferences, setPreferences] = useState<PrinterPreferences>(DEFAULT_PREFERENCES)

  // Load preferences on mount
  useEffect(() => {
    setPreferences(loadFromStorage())
  }, [])

  // Listen for storage changes from other tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setPreferences(JSON.parse(e.newValue))
        } catch {
          // Silent fail - invalid data in storage
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const setLastUsedPrinter = useCallback((printerId: string, printerName: string) => {
    setPreferences((prev) => {
      const updated = {
        ...prev,
        lastUsedPrinterId: printerId,
        lastUsedPrinterName: printerName,
        updatedAt: Date.now(),
      }
      saveToStorage(updated)
      return updated
    })
  }, [])

  const setDefaultCopies = useCallback((copies: number) => {
    setPreferences((prev) => {
      const updated = {
        ...prev,
        defaultCopies: Math.max(1, copies),
        updatedAt: Date.now(),
      }
      saveToStorage(updated)
      return updated
    })
  }, [])

  const setDefaultDoubleSided = useCallback((doubleSided: boolean) => {
    setPreferences((prev) => {
      const updated = {
        ...prev,
        defaultDoubleSided: doubleSided,
        updatedAt: Date.now(),
      }
      saveToStorage(updated)
      return updated
    })
  }, [])

  const setDefaultColorMode = useCallback((mode: 'color' | 'grayscale') => {
    setPreferences((prev) => {
      const updated = {
        ...prev,
        defaultColorMode: mode,
        updatedAt: Date.now(),
      }
      saveToStorage(updated)
      return updated
    })
  }, [])

  const clearPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES)
    if (isStorageAvailable()) {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // Silent fail
      }
    }
  }, [])

  return {
    preferences,
    setLastUsedPrinter,
    setDefaultCopies,
    setDefaultDoubleSided,
    setDefaultColorMode,
    clearPreferences,
  }
}
