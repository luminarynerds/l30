import { useEffect, useCallback } from 'react';
import { usePreferences } from '../contexts/PreferencesContext';

interface ShortcutHandler {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  callback: () => void;
}

export function useKeyboardShortcuts(shortcuts: ShortcutHandler[]) {
  const { preferences } = usePreferences();

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!preferences.keyboard_shortcuts_enabled) return;

    shortcuts.forEach(({ key, ctrl, shift, alt, callback }) => {
      const keyMatches = event.key.toLowerCase() === key.toLowerCase();
      const ctrlMatches = (ctrl ?? false) === event.ctrlKey || (ctrl ?? false) === event.metaKey;
      const shiftMatches = (shift ?? false) === event.shiftKey;
      const altMatches = (alt ?? false) === event.altKey;

      if (keyMatches && ctrlMatches && shiftMatches && altMatches) {
        event.preventDefault();
        callback();
      }
    });
  }, [shortcuts, preferences.keyboard_shortcuts_enabled]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

export function useCustomShortcut(action: string, callback: () => void) {
  const { preferences } = usePreferences();
  const shortcutKey = preferences.action_shortcuts[action];

  useEffect(() => {
    if (!shortcutKey || !preferences.keyboard_shortcuts_enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === shortcutKey) {
        event.preventDefault();
        callback();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcutKey, callback, preferences.keyboard_shortcuts_enabled]);
}
