/**
 * useKeyboardShortcuts Hook
 *
 * A comprehensive keyboard shortcuts system for power users.
 * Supports single keys, key combinations, and key sequences (like "g then d").
 * Respects OS conventions (Cmd for Mac, Ctrl for Windows/Linux).
 */

import { useEffect, useRef, useCallback, useState } from 'react'

// Detect if user is on Mac
const isMac = typeof window !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform)

export interface KeyboardShortcut {
  /** Unique identifier for the shortcut */
  id: string
  /** Key combination (e.g., ['Ctrl', 'N'] or ['G', 'D'] for sequences) */
  keys: string[]
  /** Human-readable description */
  description: string
  /** Category for grouping in help modal */
  category: string
  /** Handler function */
  handler: () => void
  /** Whether this is a key sequence (press one after another) vs combination (press together) */
  isSequence?: boolean
  /** Whether shortcut is currently enabled */
  enabled?: boolean
  /** Priority (higher = processed first) */
  priority?: number
}

export interface UseKeyboardShortcutsOptions {
  /** Whether shortcuts are globally enabled */
  enabled?: boolean
  /** Whether to allow shortcuts when a modal is open (except Escape) */
  allowInModal?: boolean
  /** Callback when shortcuts are disabled due to input focus */
  onInputFocus?: () => void
  /** Additional element selectors to ignore */
  ignoreSelectors?: string[]
}

interface KeyboardShortcutsState {
  /** Currently registered shortcuts */
  shortcuts: Map<string, KeyboardShortcut>
  /** Current sequence buffer (for multi-key sequences like "g d") */
  sequenceBuffer: string[]
  /** Timer for clearing sequence buffer */
  sequenceTimer: NodeJS.Timeout | null
  /** Whether shortcuts are currently suppressed */
  isSuppressed: boolean
}

// Global state for tracking modal status
let isModalOpen = false
let shortcutsEnabled = true

/**
 * Set whether a modal is currently open
 * (Used to suppress shortcuts except Escape)
 */
export function setModalOpen(open: boolean): void {
  isModalOpen = open
}

/**
 * Set whether shortcuts are globally enabled
 */
export function setShortcutsEnabled(enabled: boolean): void {
  shortcutsEnabled = enabled
}

/**
 * Get the display key for the current OS
 * Returns Cmd symbol on Mac, Ctrl on other platforms
 */
export function getModifierKey(): string {
  return isMac ? '⌘' : 'Ctrl'
}

/**
 * Get the raw modifier key name for event handling
 */
export function getModifierKeyName(): 'Meta' | 'Ctrl' {
  return isMac ? 'Meta' : 'Ctrl'
}

/**
 * Format key combination for display
 */
export function formatKeys(keys: string[], isSequence = false): string {
  const formattedKeys = keys.map(key => {
    if (key === 'Ctrl' || key === 'Meta' || key === 'Mod') {
      return getModifierKey()
    }
    if (key === 'Alt') return isMac ? '⌥' : 'Alt'
    if (key === 'Shift') return isMac ? '⇧' : 'Shift'
    if (key === 'Enter') return '↵'
    if (key === 'Escape') return 'Esc'
    if (key === 'ArrowUp') return '↑'
    if (key === 'ArrowDown') return '↓'
    if (key === 'ArrowLeft') return '←'
    if (key === 'ArrowRight') return '→'
    return key.toUpperCase()
  })

  return isSequence ? formattedKeys.join(' then ') : formattedKeys.join('+')
}

/**
 * Check if an element is an input-like element
 */
function isInputElement(element: Element | null): boolean {
  if (!element) return false

  const tagName = element.tagName.toLowerCase()
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true
  }

  if ((element as HTMLElement).isContentEditable) {
    return true
  }

  // Check for common rich text editor classes
  if (element.classList.contains('ProseMirror') ||
      element.classList.contains('ql-editor') ||
      element.closest('[role="textbox"]')) {
    return true
  }

  return false
}

/**
 * Main keyboard shortcuts hook
 */
export function useKeyboardShortcuts(
  shortcuts: KeyboardShortcut[],
  options: UseKeyboardShortcutsOptions = {}
) {
  const {
    enabled = true,
    allowInModal = false,
    ignoreSelectors = [],
  } = options

  const stateRef = useRef<KeyboardShortcutsState>({
    shortcuts: new Map(),
    sequenceBuffer: [],
    sequenceTimer: null,
    isSuppressed: false,
  })

  const [helpModalOpen, setHelpModalOpen] = useState(false)

  // Update registered shortcuts
  useEffect(() => {
    const shortcutMap = new Map<string, KeyboardShortcut>()
    shortcuts.forEach(s => {
      if (s.enabled !== false) {
        shortcutMap.set(s.id, s)
      }
    })
    stateRef.current.shortcuts = shortcutMap
  }, [shortcuts])

  // Clear sequence buffer
  const clearSequenceBuffer = useCallback(() => {
    if (stateRef.current.sequenceTimer) {
      clearTimeout(stateRef.current.sequenceTimer)
      stateRef.current.sequenceTimer = null
    }
    stateRef.current.sequenceBuffer = []
  }, [])

  // Main key handler
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Check if globally disabled
    if (!shortcutsEnabled || !enabled) {
      return
    }

    // Check if we're in an input element
    const target = event.target as Element
    if (isInputElement(target)) {
      // Allow Escape in inputs to blur
      if (event.key === 'Escape') {
        (target as HTMLElement).blur?.()
        return
      }
      // Don't process shortcuts when typing
      return
    }

    // Check custom ignore selectors
    for (const selector of ignoreSelectors) {
      if (target.closest(selector)) {
        return
      }
    }

    // If modal is open, only allow Escape (unless allowInModal is true)
    if (isModalOpen && !allowInModal && event.key !== 'Escape') {
      return
    }

    // Handle ? for help modal
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      setHelpModalOpen(prev => !prev)
      return
    }

    // Get normalized key info
    const key = event.key.toUpperCase()
    const hasModifier = event.ctrlKey || event.metaKey || event.altKey || event.shiftKey

    // Build key combination string
    const combo: string[] = []
    if (event.ctrlKey || event.metaKey) combo.push('Mod')
    if (event.altKey) combo.push('Alt')
    if (event.shiftKey) combo.push('Shift')
    combo.push(key)

    const comboStr = combo.join('+')

    // Sort shortcuts by priority
    const sortedShortcuts = Array.from(stateRef.current.shortcuts.values())
      .sort((a, b) => (b.priority || 0) - (a.priority || 0))

    // First, check for exact key combinations (non-sequences)
    for (const shortcut of sortedShortcuts) {
      if (shortcut.isSequence) continue

      const shortcutCombo: string[] = []
      for (const k of shortcut.keys) {
        const upperK = k.toUpperCase()
        if (upperK === 'CTRL' || upperK === 'META' || upperK === 'MOD') {
          shortcutCombo.push('MOD')
        } else if (upperK === 'ALT') {
          shortcutCombo.push('ALT')
        } else if (upperK === 'SHIFT') {
          shortcutCombo.push('SHIFT')
        } else {
          shortcutCombo.push(upperK)
        }
      }

      const shortcutStr = shortcutCombo.join('+')

      if (comboStr === shortcutStr) {
        event.preventDefault()
        shortcut.handler()
        clearSequenceBuffer()
        return
      }
    }

    // For single-key shortcuts without modifiers
    if (!hasModifier) {
      // Handle single character shortcuts (like 'N', 'J', 'K', etc.)
      for (const shortcut of sortedShortcuts) {
        if (shortcut.isSequence) continue
        if (shortcut.keys.length === 1 && shortcut.keys[0].toUpperCase() === key) {
          event.preventDefault()
          shortcut.handler()
          clearSequenceBuffer()
          return
        }
      }

      // Handle sequences (like "G then D")
      const sequenceShortcuts = sortedShortcuts.filter(s => s.isSequence)
      if (sequenceShortcuts.length > 0) {
        // Add to sequence buffer
        stateRef.current.sequenceBuffer.push(key)

        // Clear previous timer
        if (stateRef.current.sequenceTimer) {
          clearTimeout(stateRef.current.sequenceTimer)
        }

        // Check if any sequence matches
        const bufferStr = stateRef.current.sequenceBuffer.join('')

        for (const shortcut of sequenceShortcuts) {
          const sequenceStr = shortcut.keys.map(k => k.toUpperCase()).join('')

          if (bufferStr === sequenceStr) {
            event.preventDefault()
            shortcut.handler()
            clearSequenceBuffer()
            return
          }

          // Check if this could be the start of a sequence
          if (sequenceStr.startsWith(bufferStr)) {
            // Set timer to clear buffer if no more keys pressed
            stateRef.current.sequenceTimer = setTimeout(() => {
              stateRef.current.sequenceBuffer = []
            }, 1000) // 1 second timeout for sequences
            return
          }
        }

        // No matching sequence found, clear buffer
        clearSequenceBuffer()
      }
    }
  }, [enabled, allowInModal, ignoreSelectors, clearSequenceBuffer])

  // Set up event listener
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      clearSequenceBuffer()
    }
  }, [handleKeyDown, clearSequenceBuffer])

  // Return helper functions
  return {
    /** Whether the help modal is currently open */
    helpModalOpen,
    /** Open/close the help modal */
    setHelpModalOpen,
    /** Get all registered shortcuts grouped by category */
    getShortcutsByCategory: useCallback(() => {
      const grouped: Record<string, KeyboardShortcut[]> = {}
      stateRef.current.shortcuts.forEach(shortcut => {
        if (!grouped[shortcut.category]) {
          grouped[shortcut.category] = []
        }
        grouped[shortcut.category].push(shortcut)
      })
      return grouped
    }, []),
    /** Get all registered shortcuts as a flat array */
    getAllShortcuts: useCallback(() => {
      return Array.from(stateRef.current.shortcuts.values())
    }, []),
    /** Temporarily suppress shortcuts */
    suppressShortcuts: useCallback((suppress: boolean) => {
      stateRef.current.isSuppressed = suppress
    }, []),
  }
}

/**
 * Hook for registering a single keyboard shortcut
 */
export function useKeyboardShortcut(
  keys: string[],
  handler: () => void,
  options: {
    enabled?: boolean
    isSequence?: boolean
    preventDefault?: boolean
  } = {}
) {
  const { enabled = true, isSequence = false, preventDefault = true } = options

  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      // Skip if in input
      if (isInputElement(event.target as Element)) {
        return
      }

      // Skip if modal is open (except Escape)
      if (isModalOpen && event.key !== 'Escape') {
        return
      }

      const key = event.key.toUpperCase()

      if (isSequence) {
        // Sequence handling would require state - use main hook for sequences
        return
      }

      // Check for key combination
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey || event.shiftKey

      const matchesModifiers = keys.every(k => {
        const upperK = k.toUpperCase()
        if (upperK === 'CTRL' || upperK === 'META' || upperK === 'MOD') {
          return isMac ? event.metaKey : event.ctrlKey
        }
        if (upperK === 'ALT') return event.altKey
        if (upperK === 'SHIFT') return event.shiftKey
        return true
      })

      const mainKey = keys.find(k => {
        const upperK = k.toUpperCase()
        return !['CTRL', 'META', 'MOD', 'ALT', 'SHIFT'].includes(upperK)
      })

      if (matchesModifiers && mainKey && key === mainKey.toUpperCase()) {
        if (preventDefault) {
          event.preventDefault()
        }
        handler()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [keys, handler, enabled, isSequence, preventDefault])
}

export default useKeyboardShortcuts
