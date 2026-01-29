import React, { useEffect, useRef } from 'react'
import { X, Keyboard } from 'lucide-react'
import FocusTrap from 'focus-trap-react'

export interface ShortcutGroup {
  title: string
  shortcuts: {
    keys: string[]
    description: string
  }[]
}

interface KeyboardShortcutsHelpModalProps {
  isOpen: boolean
  onClose: () => void
  groups: ShortcutGroup[]
}

/**
 * Modal displaying available keyboard shortcuts
 * Supports dark mode and is accessible
 */
export default function KeyboardShortcutsHelpModal({
  isOpen,
  onClose,
  groups,
}: KeyboardShortcutsHelpModalProps): React.ReactElement | null {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === backdropRef.current) {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <FocusTrap
      active={isOpen}
      focusTrapOptions={{
        initialFocus: () => closeButtonRef.current,
        escapeDeactivates: true,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        onClick={handleBackdropClick}
        role="presentation"
      >
        <div
          className="relative w-full max-w-xl bg-white dark:bg-earth-800 rounded-2xl shadow-xl max-h-[80vh] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-labelledby="keyboard-shortcuts-title"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-lsc-200 dark:border-lsc-700 px-6 py-4 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-lsc-orange/20 dark:bg-lsc-orange/30 rounded-xl flex items-center justify-center">
                <Keyboard className="w-5 h-5 text-lsc-orange" />
              </div>
              <h2
                id="keyboard-shortcuts-title"
                className="text-xl font-bold text-lsc-dark dark:text-lsc-cream"
              >
                Keyboard Shortcuts
              </h2>
            </div>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              className="p-2 rounded-xl text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
              aria-label="Close keyboard shortcuts"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="overflow-y-auto p-6 space-y-6">
            {groups.map((group, groupIndex) => (
              <div key={groupIndex}>
                <h3 className="text-sm font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider mb-3">
                  {group.title}
                </h3>
                <div className="space-y-2">
                  {group.shortcuts.map((shortcut, shortcutIndex) => (
                    <div
                      key={shortcutIndex}
                      className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                    >
                      <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                        {shortcut.description}
                      </span>
                      <div className="flex items-center gap-1 flex-shrink-0 ml-4">
                        {shortcut.keys.map((key, keyIndex) => (
                          <React.Fragment key={keyIndex}>
                            {keyIndex > 0 && (
                              <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mx-1">
                                or
                              </span>
                            )}
                            <kbd className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 bg-lsc-cream dark:bg-earth-700 border border-lsc-200 dark:border-lsc-600 rounded-lg text-xs font-mono font-semibold text-lsc-dark dark:text-lsc-cream shadow-sm">
                              {key}
                            </kbd>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="border-t border-lsc-200 dark:border-lsc-700 px-6 py-4 flex-shrink-0">
            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 text-center">
              Press <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">Esc</kbd> to close this dialog
            </p>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
