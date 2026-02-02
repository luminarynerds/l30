/**
 * KeyboardShortcutsHelpModal Component
 *
 * Modal displaying available keyboard shortcuts for the patron management page.
 * Organized by category for easy reference.
 */

import { useCallback } from 'react'
import { Keyboard, Navigation, Zap, Settings } from 'lucide-react'
import { PATRON_SHORTCUTS, type KeyboardShortcut } from '@/hooks/usePatronKeyboardShortcuts'
import { AccessibleModal } from '../training/AccessibleModal'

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
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      title="Keyboard Shortcuts"
      size="lg"
    >
      {/* Subtitle */}
      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
        Quick actions for patron management
      </p>

      {/* Content */}
      <div className="space-y-6" style={{maxHeight: 'calc(85vh - 200px)', overflowY: 'auto'}}>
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
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Tip:</strong> Shortcuts only work when not typing in an input field.
                  Press <kbd className="px-1.5 py-0.5 mx-0.5 text-xs font-mono bg-blue-100 dark:bg-blue-800 rounded">Escape</kbd> to
                  unfocus inputs and enable shortcuts.
                </p>
              </div>
      </div>
    </AccessibleModal>
  )
}
