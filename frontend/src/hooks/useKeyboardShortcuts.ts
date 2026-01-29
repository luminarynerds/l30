import { useEffect, useCallback, useRef } from 'react'

export interface KeyboardShortcut {
  key: string
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  description: string
  action: () => void
  /** If true, the shortcut works even when focused on input fields */
  allowInInput?: boolean
}

interface UseKeyboardShortcutsOptions {
  /** Whether shortcuts are enabled (default: true) */
  enabled?: boolean
  /** Shortcuts to register */
  shortcuts: KeyboardShortcut[]
}

/**
 * Check if the currently focused element is an input field
 */
function isInputElement(element: Element | null): boolean {
  if (!element) return false

  const tagName = element.tagName.toLowerCase()
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true
  }

  // Check for contenteditable
  if (element.getAttribute('contenteditable') === 'true') {
    return true
  }

  // Check for role="textbox"
  if (element.getAttribute('role') === 'textbox') {
    return true
  }

  return false
}

/**
 * Normalize key string for comparison
 */
function normalizeKey(key: string): string {
  // Handle special cases
  if (key === ' ') return 'space'
  if (key === 'Escape') return 'escape'
  if (key === 'Enter') return 'enter'
  if (key === 'Backspace') return 'backspace'
  if (key === 'Delete') return 'delete'
  if (key === 'ArrowUp') return 'arrowup'
  if (key === 'ArrowDown') return 'arrowdown'
  if (key === 'ArrowLeft') return 'arrowleft'
  if (key === 'ArrowRight') return 'arrowright'
  return key.toLowerCase()
}

/**
 * Custom hook for managing keyboard shortcuts
 *
 * Features:
 * - Automatically ignores shortcuts when typing in input fields (unless allowInInput is true)
 * - Supports modifier keys (Ctrl, Shift, Alt, Meta)
 * - Prevents default browser behavior when a shortcut is triggered
 * - Easy to enable/disable shortcuts dynamically
 */
export function useKeyboardShortcuts({ enabled = true, shortcuts }: UseKeyboardShortcutsOptions): void {
  // Use ref to avoid recreating the event listener on every render
  const shortcutsRef = useRef(shortcuts)
  shortcutsRef.current = shortcuts

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return

    const activeElement = document.activeElement
    const isInInput = isInputElement(activeElement)
    const pressedKey = normalizeKey(event.key)

    for (const shortcut of shortcutsRef.current) {
      const shortcutKey = normalizeKey(shortcut.key)

      // Check if the key matches
      if (pressedKey !== shortcutKey) continue

      // Check modifier keys
      const ctrlMatch = (shortcut.ctrlKey ?? false) === (event.ctrlKey || event.metaKey)
      const shiftMatch = (shortcut.shiftKey ?? false) === event.shiftKey
      const altMatch = (shortcut.altKey ?? false) === event.altKey

      if (!ctrlMatch || !shiftMatch || !altMatch) continue

      // Check if we're in an input and the shortcut doesn't allow it
      if (isInInput && !shortcut.allowInInput) {
        // Special case: Escape should always work to blur inputs
        if (shortcutKey === 'escape') {
          ;(activeElement as HTMLElement)?.blur?.()
          event.preventDefault()
          shortcut.action()
          return
        }
        continue
      }

      // Execute the shortcut
      event.preventDefault()
      event.stopPropagation()
      shortcut.action()
      return
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, handleKeyDown])
}

/**
 * Format a shortcut key combination for display
 */
export function formatShortcutKey(shortcut: Pick<KeyboardShortcut, 'key' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey'>): string {
  const parts: string[] = []

  // Use platform-appropriate modifier symbols
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform)

  if (shortcut.ctrlKey) {
    parts.push(isMac ? '\u2318' : 'Ctrl')
  }
  if (shortcut.shiftKey) {
    parts.push(isMac ? '\u21E7' : 'Shift')
  }
  if (shortcut.altKey) {
    parts.push(isMac ? '\u2325' : 'Alt')
  }
  if (shortcut.metaKey) {
    parts.push(isMac ? '\u2318' : 'Win')
  }

  // Format the key
  let keyDisplay = shortcut.key
  if (keyDisplay === 'Escape') keyDisplay = 'Esc'
  if (keyDisplay === 'ArrowUp') keyDisplay = '\u2191'
  if (keyDisplay === 'ArrowDown') keyDisplay = '\u2193'
  if (keyDisplay === 'ArrowLeft') keyDisplay = '\u2190'
  if (keyDisplay === 'ArrowRight') keyDisplay = '\u2192'
  if (keyDisplay === 'Backspace') keyDisplay = '\u232B'
  if (keyDisplay === 'Delete') keyDisplay = 'Del'
  if (keyDisplay === 'Enter') keyDisplay = '\u21B5'
  if (keyDisplay === ' ') keyDisplay = 'Space'

  parts.push(keyDisplay.length === 1 ? keyDisplay.toUpperCase() : keyDisplay)

  return parts.join(isMac ? '' : '+')
}

export default useKeyboardShortcuts
