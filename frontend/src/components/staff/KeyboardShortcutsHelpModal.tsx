/**
 * KeyboardShortcutsHelpModal Component
 *
 * Modal displaying available keyboard shortcuts for the patron management page.
 * Organized by category for easy reference.
 */

import { useEffect, useRef, useCallback } from 'react'
import { X, Keyboard, Navigation, Zap, Settings } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { PATRON_SHORTCUTS, type KeyboardShortcut } from '@/hooks/usePatronKeyboardShortcuts'

// ==================== Types ====================

interface KeyboardShortcutsHelpModalProps {
  isOpen: boolean
  onClose: () => void
}

// ==================== Component ====================

export default function KeyboardShortcutsHelpModal({
  isOpen,
  onClose,
}: KeyboardShortcutsHelpModalProps): React.ReactElement | null {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  // Store and restore focus
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement
      const timer = setTimeout(() => {
        closeButtonRef.current?.focus()
      }, 0)
      return () => clearTimeout(timer)
    } else if (previousActiveElement.current) {
      previousActiveElement.current.focus()
    }
  }, [isOpen])

  // Handle escape key
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    }
  }, [onClose])

  if (!isOpen) return null

  // Group shortcuts by category
  const navigationShortcuts = PATRON_SHORTCUTS.filter(s => s.category === 'navigation')
  const actionShortcuts = PATRON_SHORTCUTS.filter(s => s.category === 'actions')
  const generalShortcuts = PATRON_SHORTCUTS.filter(s => s.category === 'general')

  const renderShortcut = (shortcut: KeyboardShortcut) => (
    <div
      key={shortcut.key}
      className="flex items-center justify-between py-2"
    >
      <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
        {shortcut.description}
      </span>
      <kbd className="px-2 py-1 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream shadow-sm">
        {shortcut.label}
      </kbd>
    </div>
  )

  return (
    <FocusTrap
      active={isOpen}
      focusTrapOptions={{
        initialFocus: () => closeButtonRef.current,
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 z-50"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          aria-hidden="true"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-modal-title"
            className="bg-lsc-white dark:bg-earth-800 rounded-2xl max-w-lg w-full shadow-xl max-h-[85vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-lsc-orange/20 dark:bg-lsc-orange/10 flex items-center justify-center">
                  <Keyboard className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="shortcuts-modal-title"
                    className="text-lg font-bold text-lsc-dark dark:text-lsc-cream"
                  >
                    Keyboard Shortcuts
                  </h2>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                    Quick actions for patron management
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                onClick={onClose}
                className="p-2 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(85vh-88px)]">
              {/* Navigation Shortcuts */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Navigation className="w-4 h-4 text-blue-500 dark:text-blue-400" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
                    Navigation
                  </h3>
                </div>
                <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-4 divide-y divide-lsc-border/50 dark:divide-earth-600/50">
                  {navigationShortcuts.map(renderShortcut)}
                </div>
              </div>

              {/* Action Shortcuts */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-4 h-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
                    Actions
                  </h3>
                </div>
                <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-4 divide-y divide-lsc-border/50 dark:divide-earth-600/50">
                  {actionShortcuts.map(renderShortcut)}
                </div>
              </div>

              {/* General Shortcuts */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Settings className="w-4 h-4 text-green-500 dark:text-green-400" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream uppercase tracking-wide">
                    General
                  </h3>
                </div>
                <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-4 divide-y divide-lsc-border/50 dark:divide-earth-600/50">
                  {generalShortcuts.map(renderShortcut)}
                </div>
              </div>

              {/* Tip */}
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Tip:</strong> Shortcuts only work when not typing in an input field.
                  Press <kbd className="px-1.5 py-0.5 mx-0.5 text-xs font-mono bg-blue-100 dark:bg-blue-800 rounded">Escape</kbd> to
                  unfocus inputs and enable shortcuts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
