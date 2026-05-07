/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import { Keyboard } from 'lucide-react'
import { Modal } from './ui/Modal'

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
  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Keyboard Shortcuts"
      size="xl"
    >
      {/* Header with icon */}
      <div className="flex items-center gap-3 mb-4 -mt-2 -ml-2">
        <div className="w-10 h-10 bg-lsc-orange/20 dark:bg-lsc-orange/30 rounded-xl flex items-center justify-center flex-shrink-0">
          <Keyboard className="w-5 h-5 text-lsc-orange" />
        </div>
      </div>

      {/* Content */}
      <div className="space-y-6" style={{maxHeight: 'calc(80vh - 200px)', overflowY: 'auto'}}>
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
                              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mx-1">
                                or
                              </span>
                            )}
                            <kbd className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 bg-lsc-cream dark:bg-earth-700 border border-lsc-border dark:border-earth-700 rounded-lg text-xs font-mono font-semibold text-lsc-dark dark:text-lsc-cream shadow-sm">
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
      <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 text-center pt-4 border-t border-lsc-border dark:border-earth-700">
        <p>Press <kbd className="px-1.5 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs font-mono">Esc</kbd> to close</p>
      </div>
    </Modal>
  )
}
