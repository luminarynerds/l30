/* eslint-disable react-refresh/only-export-components */
/**
 * Keyboard Shortcuts Overlay
 *
 * Displays available keyboard shortcuts when user presses "?"
 * Helps users navigate the application without a mouse.
 */

import { useState, useEffect, useCallback } from 'react';
import FocusTrap from 'focus-trap-react';
import { X, Keyboard } from 'lucide-react';

interface KeyboardShortcut {
  keys: string[];
  description: string;
  category: string;
}

const KEYBOARD_SHORTCUTS: KeyboardShortcut[] = [
  // Navigation
  { keys: ['Tab'], description: 'Move to next interactive element', category: 'Navigation' },
  { keys: ['Shift', 'Tab'], description: 'Move to previous interactive element', category: 'Navigation' },
  { keys: ['Enter'], description: 'Activate focused element', category: 'Navigation' },
  { keys: ['Space'], description: 'Toggle checkbox/button', category: 'Navigation' },
  { keys: ['Escape'], description: 'Close modal/menu', category: 'Navigation' },
  { keys: ['Home'], description: 'Go to first item in list', category: 'Navigation' },
  { keys: ['End'], description: 'Go to last item in list', category: 'Navigation' },

  // Reading Tools
  { keys: ['↑', '↓'], description: 'Move reading guide up/down', category: 'Reading Tools' },
  { keys: ['Shift', '↑', '↓'], description: 'Move reading guide faster', category: 'Reading Tools' },
  { keys: ['+', '-'], description: 'Resize reading mask window', category: 'Reading Tools' },
  { keys: ['PageUp', 'PageDown'], description: 'Move reading guide by page', category: 'Reading Tools' },

  // Accessibility
  { keys: ['?'], description: 'Show this help overlay', category: 'Accessibility' },
  { keys: ['Alt', 'A'], description: 'Toggle accessibility widget', category: 'Accessibility' },
  { keys: ['Alt', 'T'], description: 'Cycle through themes', category: 'Accessibility' },
  { keys: ['Alt', 'F'], description: 'Toggle focus mode', category: 'Accessibility' },
  { keys: ['Alt', 'R'], description: 'Toggle reading guide', category: 'Accessibility' },

  // Voice Control (when enabled)
  { keys: ['Alt', 'V'], description: 'Toggle voice control', category: 'Voice Control' },

  // Page Actions
  { keys: ['/', 'Ctrl', 'K'], description: 'Focus search', category: 'Page Actions' },
  { keys: ['G', 'H'], description: 'Go to home (press G then H)', category: 'Page Actions' },
  { keys: ['G', 'B'], description: 'Go back', category: 'Page Actions' },
];

interface KeyboardShortcutsOverlayProps {
  /** Always show the overlay (controlled mode) */
  isOpen?: boolean;
  /** Callback when overlay should close */
  onClose?: () => void;
  /** Additional shortcuts specific to the current page */
  additionalShortcuts?: KeyboardShortcut[];
}

export function KeyboardShortcutsOverlay({
  isOpen: controlledIsOpen,
  onClose,
  additionalShortcuts = [],
}: KeyboardShortcutsOverlayProps) {
  const [isOpen, setIsOpen] = useState(false);
  const showOverlay = controlledIsOpen !== undefined ? controlledIsOpen : isOpen;

  // Listen for "?" key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }

      if (e.key === 'Escape' && showOverlay) {
        e.preventDefault();
        setIsOpen(false);
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showOverlay, onClose]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    onClose?.();
  }, [onClose]);

  // Lock body scroll when overlay is open
  useEffect(() => {
    if (showOverlay) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showOverlay]);

  // Group shortcuts by category
  const allShortcuts = [...KEYBOARD_SHORTCUTS, ...additionalShortcuts];
  const groupedShortcuts = allShortcuts.reduce(
    (acc, shortcut) => {
      if (!acc[shortcut.category]) {
        acc[shortcut.category] = [];
      }
      acc[shortcut.category]!.push(shortcut);
      return acc;
    },
    {} as Record<string, KeyboardShortcut[]>
  );

  if (!showOverlay) return null;

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <FocusTrap active={showOverlay} focusTrapOptions={{ escapeDeactivates: true }}>
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <div
      className="fixed inset-0 z-[10001] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    >
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events
      <div
        className="bg-white dark:bg-earth-900 rounded-xl shadow-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
              <Keyboard className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            </div>
            <h2
              id="keyboard-shortcuts-title"
              className="text-lg font-semibold text-earth-900 dark:text-earth-100"
            >
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-300 hover:bg-earth-200 dark:bg-earth-600 dark:hover:bg-earth-700 rounded-lg transition-colors"
            aria-label="Close keyboard shortcuts"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Shortcuts list */}
        <div className="p-4 overflow-y-auto max-h-[60vh]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.entries(groupedShortcuts).map(([category, shortcuts]) => (
              <div key={category}>
                <h3 className="text-sm font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider mb-3">
                  {category}
                </h3>
                <ul className="space-y-2">
                  {shortcuts.map((shortcut, index) => (
                    <li
                      key={index}
                      className="flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="text-earth-600 dark:text-earth-300">
                        {shortcut.description}
                      </span>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {shortcut.keys.map((key, keyIndex) => (
                          <span key={keyIndex} className="flex items-center gap-1">
                            <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 border border-earth-300 dark:border-earth-500 rounded text-xs font-mono text-earth-700 dark:text-earth-300 min-w-[24px] text-center">
                              {key}
                            </kbd>
                            {keyIndex < shortcut.keys.length - 1 && (
                              <span className="text-earth-600 dark:text-earth-300">+</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-earth-50 dark:bg-earth-800 border-t border-earth-200 dark:border-earth-700">
          <p className="text-xs text-earth-600 dark:text-earth-300 text-center">
            Press <kbd className="px-1.5 py-0.5 bg-earth-200 dark:bg-earth-700 rounded text-xs">Escape</kbd> or <kbd className="px-1.5 py-0.5 bg-earth-200 dark:bg-earth-700 rounded text-xs">?</kbd> to close
          </p>
        </div>
      </div>
    </div>
    </FocusTrap>
  );
}

/**
 * Hook to register additional keyboard shortcuts
 */
export function useKeyboardShortcut(
  keys: string[],
  callback: () => void,
  options: { preventDefault?: boolean; enabled?: boolean } = {}
) {
  const { preventDefault = true, enabled = true } = options;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if all modifier keys match
      const modifiers = {
        Alt: e.altKey,
        Ctrl: e.ctrlKey,
        Shift: e.shiftKey,
        Meta: e.metaKey,
      };

      const requiredModifiers = keys.filter((k) => k in modifiers);
      const mainKey = keys.find((k) => !(k in modifiers));

      const modifiersMatch = requiredModifiers.every(
        (mod) => modifiers[mod as keyof typeof modifiers]
      );

      const keyMatches =
        mainKey &&
        (e.key.toLowerCase() === mainKey.toLowerCase() ||
          e.code.toLowerCase() === `key${mainKey}`.toLowerCase());

      if (modifiersMatch && keyMatches) {
        if (preventDefault) {
          e.preventDefault();
        }
        callback();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [keys, callback, preventDefault, enabled]);
}

export default KeyboardShortcutsOverlay;
