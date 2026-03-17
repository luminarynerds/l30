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
        <div className="w-10 h-10 bg-brand-accent/20 dark:bg-brand-accent/30 rounded-xl flex items-center justify-center flex-shrink-0">
          <Keyboard className="w-5 h-5 text-brand-accent" />
        </div>
      </div>

      {/* Content */}
      <div className="space-y-6" style={{maxHeight: 'calc(80vh - 200px)', overflowY: 'auto'}}>
            {groups.map((group, groupIndex) => (
              <div key={groupIndex}>
                <h3 className="text-sm font-semibold text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider mb-3">
                  {group.title}
                </h3>
                <div className="space-y-2">
                  {group.shortcuts.map((shortcut, shortcutIndex) => (
                    <div
                      key={shortcutIndex}
                      className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                    >
                      <span className="text-sm text-brand-dark dark:text-brand-cream">
                        {shortcut.description}
                      </span>
                      <div className="flex items-center gap-1 flex-shrink-0 ml-4">
                        {shortcut.keys.map((key, keyIndex) => (
                          <React.Fragment key={keyIndex}>
                            {keyIndex > 0 && (
                              <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mx-1">
                                or
                              </span>
                            )}
                            <kbd className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 bg-brand-cream dark:bg-earth-700 border border-earth-200 dark:border-earth-500 rounded-lg text-xs font-mono font-semibold text-brand-dark dark:text-brand-cream shadow-sm">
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
      <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70 text-center pt-4 border-t border-brand-border dark:border-earth-700">
        <p>Press <kbd className="px-1.5 py-0.5 bg-brand-cream dark:bg-earth-700 rounded text-xs font-mono">Esc</kbd> to close</p>
      </div>
    </Modal>
  )
}
