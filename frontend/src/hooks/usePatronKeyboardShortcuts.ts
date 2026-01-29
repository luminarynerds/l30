/**
 * usePatronKeyboardShortcuts Hook
 *
 * Provides keyboard navigation and shortcuts for the Staff Patrons page.
 * Shortcuts:
 * - Ctrl/Cmd + F: Focus search input
 * - Escape: Clear selection / close panels
 * - Arrow Up/Down: Navigate patron list
 * - Enter: Open selected patron details
 * - E: Edit selected patron
 * - B: Block/unblock selected patron
 * - N: Add new note
 * - ?: Show keyboard shortcuts help modal
 */

import { useEffect, useCallback, useRef } from 'react'

// ==================== Types ====================

export interface KeyboardShortcutsConfig {
  onFocusSearch: () => void
  onEscape: () => void
  onNavigateUp: () => void
  onNavigateDown: () => void
  onEnter: () => void
  onEdit: () => void
  onBlockToggle: () => void
  onAddNote: () => void
  onShowHelp: () => void
  onQuickCheckout?: () => void
  enabled?: boolean
}

export interface KeyboardShortcut {
  key: string
  label: string
  description: string
  modifier?: 'ctrl' | 'shift' | 'alt' | 'meta'
  category: 'navigation' | 'actions' | 'general'
}

// ==================== Constants ====================

export const PATRON_SHORTCUTS: KeyboardShortcut[] = [
  // Navigation shortcuts
  {
    key: 'ArrowUp',
    label: 'Up Arrow',
    description: 'Select previous patron in list',
    category: 'navigation',
  },
  {
    key: 'ArrowDown',
    label: 'Down Arrow',
    description: 'Select next patron in list',
    category: 'navigation',
  },
  {
    key: 'Enter',
    label: 'Enter',
    description: 'Open selected patron details',
    category: 'navigation',
  },
  {
    key: 'Escape',
    label: 'Escape',
    description: 'Clear selection / close panels',
    category: 'navigation',
  },
  // Action shortcuts
  {
    key: 'e',
    label: 'E',
    description: 'Edit selected patron profile',
    category: 'actions',
  },
  {
    key: 'b',
    label: 'B',
    description: 'Block/unblock selected patron',
    category: 'actions',
  },
  {
    key: 'n',
    label: 'N',
    description: 'Add new note to patron',
    category: 'actions',
  },
  {
    key: 'c',
    label: 'C',
    description: 'Quick checkout for patron',
    category: 'actions',
  },
  // General shortcuts
  {
    key: 'f',
    label: 'Ctrl + F',
    description: 'Focus search input',
    modifier: 'ctrl',
    category: 'general',
  },
  {
    key: '?',
    label: '?',
    description: 'Show keyboard shortcuts help',
    category: 'general',
  },
]

// ==================== Hook ====================

export function usePatronKeyboardShortcuts(config: KeyboardShortcutsConfig): void {
  const {
    onFocusSearch,
    onEscape,
    onNavigateUp,
    onNavigateDown,
    onEnter,
    onEdit,
    onBlockToggle,
    onAddNote,
    onShowHelp,
    onQuickCheckout,
    enabled = true,
  } = config

  // Use refs to avoid stale closures
  const configRef = useRef(config)
  configRef.current = config

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return

    // Check if focus is in an input, textarea, or contenteditable
    const target = event.target as HTMLElement
    const isInputFocused =
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable ||
      target.closest('[role="dialog"]') !== null // Don't capture when modal is open

    // Check for modifier keys
    const isMod = event.metaKey || event.ctrlKey
    const isShift = event.shiftKey

    // Handle Ctrl/Cmd + F (search focus) - works even in inputs
    if (isMod && event.key.toLowerCase() === 'f') {
      event.preventDefault()
      configRef.current.onFocusSearch()
      return
    }

    // Handle ? for help - only when shift is pressed and not in input
    if (event.key === '?' || (isShift && event.key === '/')) {
      if (!isInputFocused) {
        event.preventDefault()
        configRef.current.onShowHelp()
        return
      }
    }

    // Handle Escape - always works
    if (event.key === 'Escape') {
      // Don't prevent default if in input - let it blur the input
      if (!isInputFocused) {
        event.preventDefault()
      }
      configRef.current.onEscape()
      return
    }

    // Following shortcuts only work when not in an input
    if (isInputFocused) return

    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault()
        configRef.current.onNavigateUp()
        break
      case 'ArrowDown':
        event.preventDefault()
        configRef.current.onNavigateDown()
        break
      case 'Enter':
        event.preventDefault()
        configRef.current.onEnter()
        break
      case 'e':
      case 'E':
        if (!isMod) {
          event.preventDefault()
          configRef.current.onEdit()
        }
        break
      case 'b':
      case 'B':
        if (!isMod) {
          event.preventDefault()
          configRef.current.onBlockToggle()
        }
        break
      case 'n':
      case 'N':
        if (!isMod) {
          event.preventDefault()
          configRef.current.onAddNote()
        }
        break
      case 'c':
      case 'C':
        if (!isMod && configRef.current.onQuickCheckout) {
          event.preventDefault()
          configRef.current.onQuickCheckout()
        }
        break
    }
  }, [enabled])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}

export default usePatronKeyboardShortcuts
