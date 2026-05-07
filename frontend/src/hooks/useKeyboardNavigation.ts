/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Keyboard Navigation Utilities
 *
 * Comprehensive hooks for implementing keyboard navigation patterns
 * including roving tabindex, arrow key navigation, and keyboard shortcuts.
 *
 * WCAG 2.2 Compliance:
 * - SC 2.1.1: Keyboard (Level A)
 * - SC 2.1.2: No Keyboard Trap (Level A)
 * - SC 2.4.3: Focus Order (Level A)
 * - SC 2.4.7: Focus Visible (Level AA)
 */

import { useRef, useEffect, useCallback, useState } from 'react'

/**
 * Roving Tabindex Hook
 *
 * Implements the roving tabindex pattern for keyboard navigation
 * within lists, grids, and menus. Only one element is tabbable at a time,
 * with arrow keys used to move between items.
 *
 * @example
 * ```tsx
 * const List = ({ items }) => {
 *   const { currentIndex, setCurrentIndex, handleKeyDown } = useRovingTabindex({
 *     length: items.length,
 *     orientation: 'vertical'
 *   });
 *
 *   return (
 *     <ul onKeyDown={handleKeyDown}>
 *       {items.map((item, index) => (
 *         <li
 *           key={item.id}
 *           tabIndex={currentIndex === index ? 0 : -1}
 *           onClick={() => setCurrentIndex(index)}
 *         >
 *           {item.label}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * };
 * ```
 */
export interface UseRovingTabindexOptions {
  /** Number of items in the list/grid */
  length: number
  /** Navigation orientation */
  orientation?: 'horizontal' | 'vertical' | 'both' | 'grid'
  /** Number of columns (for grid layout) */
  columns?: number
  /** Wrap around to start/end */
  loop?: boolean
  /** Initial focused index */
  defaultIndex?: number
  /** Callback when index changes */
  onChange?: (index: number) => void
  /** Home/End key behavior */
  enableHomeEnd?: boolean
}

export function useRovingTabindex(options: UseRovingTabindexOptions) {
  const {
    length,
    orientation = 'vertical',
    columns = 1,
    loop = true,
    defaultIndex = 0,
    onChange,
    enableHomeEnd = true,
  } = options

  const [currentIndex, setCurrentIndexState] = useState(defaultIndex)
  const itemRefs = useRef<(HTMLElement | null)[]>([])

  const setCurrentIndex = useCallback(
    (index: number) => {
      const newIndex = Math.max(0, Math.min(length - 1, index))
      setCurrentIndexState(newIndex)
      onChange?.(newIndex)

      // Focus the element
      setTimeout(() => {
        itemRefs.current[newIndex]?.focus()
      }, 0)
    },
    [length, onChange]
  )

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      let handled = false
      let nextIndex = currentIndex

      switch (event.key) {
        case 'ArrowUp':
          if (orientation === 'vertical' || orientation === 'both') {
            nextIndex = currentIndex - 1
            if (nextIndex < 0) {
              nextIndex = loop ? length - 1 : 0
            }
            handled = true
          } else if (orientation === 'grid') {
            nextIndex = currentIndex - columns
            if (nextIndex < 0) {
              nextIndex = loop ? currentIndex + Math.floor((length - 1) / columns) * columns : currentIndex
            }
            handled = true
          }
          break

        case 'ArrowDown':
          if (orientation === 'vertical' || orientation === 'both') {
            nextIndex = currentIndex + 1
            if (nextIndex >= length) {
              nextIndex = loop ? 0 : length - 1
            }
            handled = true
          } else if (orientation === 'grid') {
            nextIndex = currentIndex + columns
            if (nextIndex >= length) {
              nextIndex = loop ? currentIndex % columns : currentIndex
            }
            handled = true
          }
          break

        case 'ArrowLeft':
          if (orientation === 'horizontal' || orientation === 'both' || orientation === 'grid') {
            nextIndex = currentIndex - 1
            if (nextIndex < 0) {
              nextIndex = loop ? length - 1 : 0
            }
            handled = true
          }
          break

        case 'ArrowRight':
          if (orientation === 'horizontal' || orientation === 'both' || orientation === 'grid') {
            nextIndex = currentIndex + 1
            if (nextIndex >= length) {
              nextIndex = loop ? 0 : length - 1
            }
            handled = true
          }
          break

        case 'Home':
          if (enableHomeEnd) {
            nextIndex = 0
            handled = true
          }
          break

        case 'End':
          if (enableHomeEnd) {
            nextIndex = length - 1
            handled = true
          }
          break
      }

      if (handled) {
        event.preventDefault()
        event.stopPropagation()
        setCurrentIndex(nextIndex)
      }
    },
    [currentIndex, length, orientation, columns, loop, enableHomeEnd, setCurrentIndex]
  )

  const getItemProps = useCallback(
    (index: number) => ({
      tabIndex: currentIndex === index ? 0 : -1,
      ref: (el: HTMLElement | null) => {
        itemRefs.current[index] = el
      },
      'aria-current': currentIndex === index ? true : undefined,
      onClick: () => setCurrentIndex(index),
      onFocus: () => {
        // Update index when item receives focus (e.g., via mouse click)
        if (currentIndex !== index) {
          setCurrentIndexState(index)
          onChange?.(index)
        }
      },
    }),
    [currentIndex, setCurrentIndex, onChange]
  )

  return {
    currentIndex,
    setCurrentIndex,
    handleKeyDown,
    getItemProps,
  }
}

/**
 * Global Keyboard Shortcut Hook
 *
 * Register global keyboard shortcuts with modifier key support.
 *
 * @example
 * ```tsx
 * // Ctrl+K or Cmd+K to open search
 * useKeyboardShortcut(['ctrl+k', 'meta+k'], () => {
 *   setSearchOpen(true);
 * });
 *
 * // Escape to close modal
 * useKeyboardShortcut(['escape'], () => {
 *   setModalOpen(false);
 * }, { enabled: modalOpen });
 * ```
 */
export interface UseKeyboardShortcutOptions {
  /** Whether the shortcut is enabled */
  enabled?: boolean
  /** Prevent default browser behavior */
  preventDefault?: boolean
  /** Ignore shortcuts when typing in inputs */
  ignoreInputs?: boolean
  /** Element to attach listener to (defaults to window) */
  target?: HTMLElement | Window | Document
}

export function useKeyboardShortcut(
  keys: string | string[],
  callback: (event: KeyboardEvent) => void,
  options: UseKeyboardShortcutOptions = {}
) {
  const {
    enabled = true,
    preventDefault = true,
    ignoreInputs = true,
    target = window,
  } = options

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const keyArray = Array.isArray(keys) ? keys : [keys]

  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore if typing in an input
      if (ignoreInputs) {
        const target = event.target as HTMLElement
        if (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable
        ) {
          return
        }
      }

      // Check if any of the key combinations match
      const matches = keyArray.some((combo) => {
        const parts = combo.toLowerCase().split('+')
        const modifiers = {
          ctrl: event.ctrlKey,
          meta: event.metaKey,
          alt: event.altKey,
          shift: event.shiftKey,
        }

        // Extract the main key and required modifiers
        const mainKey = parts[parts.length - 1]
        const requiredModifiers = parts.slice(0, -1)

        // Check main key
        const keyMatches =
          event.key.toLowerCase() === mainKey ||
          event.code.toLowerCase() === mainKey

        if (!keyMatches) return false

        // Check all modifiers
        const ctrl = requiredModifiers.includes('ctrl')
        const meta = requiredModifiers.includes('meta')
        const alt = requiredModifiers.includes('alt')
        const shift = requiredModifiers.includes('shift')

        return (
          modifiers.ctrl === ctrl &&
          modifiers.meta === meta &&
          modifiers.alt === alt &&
          modifiers.shift === shift
        )
      })

      if (matches) {
        if (preventDefault) {
          event.preventDefault()
        }
        callback(event)
      }
    }

    target.addEventListener('keydown', handleKeyDown as EventListener)
    return () => {
      target.removeEventListener('keydown', handleKeyDown as EventListener)
    }
  }, [enabled, keyArray, callback, preventDefault, ignoreInputs, target])
}

/**
 * Skip Link Hook
 *
 * Creates accessible skip navigation links for keyboard users.
 * Automatically handles focus management when skip link is activated.
 *
 * @example
 * ```tsx
 * const { skipToContent } = useSkipLinks();
 *
 * return (
 *   <>
 *     <a href="#main-content" onClick={skipToContent}>
 *       Skip to main content
 *     </a>
 *     <main id="main-content" tabIndex={-1}>
 *       ...
 *     </main>
 *   </>
 * );
 * ```
 */
export function useSkipLinks() {
  const skipToElement = useCallback((elementId: string) => {
    return (event: React.MouseEvent) => {
      event.preventDefault()
      const element = document.getElementById(elementId)
      if (element) {
        element.focus({ preventScroll: false })
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }, [])

  return {
    skipToElement,
    skipToContent: skipToElement('main-content'),
    skipToNavigation: skipToElement('main-navigation'),
    skipToFooter: skipToElement('footer'),
  }
}

/**
 * Escape Key Handler Hook
 *
 * Simplified hook for handling the Escape key, commonly used for closing
 * modals, dropdowns, and overlays.
 *
 * @example
 * ```tsx
 * useEscapeKey(() => {
 *   setModalOpen(false);
 * }, modalOpen);
 * ```
 */
export function useEscapeKey(
  callback: () => void,
  enabled: boolean = true
) {
  useEffect(() => {
    if (!enabled) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        callback()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [callback, enabled])
}

/**
 * Focus Visible Hook
 *
 * Tracks whether focus should be visible (keyboard navigation)
 * or hidden (mouse/touch navigation).
 *
 * @example
 * ```tsx
 * const isFocusVisible = useFocusVisible();
 *
 * return (
 *   <button className={isFocusVisible ? 'focus-visible' : ''}>
 *     Click me
 *   </button>
 * );
 * ```
 */
export function useFocusVisible() {
  const [isFocusVisible, setIsFocusVisible] = useState(false)

  useEffect(() => {
    const handleKeyDown = () => setIsFocusVisible(true)
    const handleMouseDown = () => setIsFocusVisible(false)

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleMouseDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleMouseDown)
    }
  }, [])

  return isFocusVisible
}
