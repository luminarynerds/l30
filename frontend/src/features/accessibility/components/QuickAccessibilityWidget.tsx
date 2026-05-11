/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Quick Accessibility Widget
 *
 * A floating widget that provides quick access to commonly-used
 * accessibility settings without opening the full settings panel.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  X,
  Sun,
  Moon,
  Eye,
  Type,
  Focus,
  Volume2,
  Sparkles,
  BookOpen,
  Settings,
  ChevronUp,
  Monitor,
} from 'lucide-react';
import { useUnifiedAccessibility } from '../hooks/useUnifiedAccessibility';
import { t } from '@/i18n'
import FocusTrap from 'focus-trap-react'

interface QuickToggleProps {
  label: string;
  description?: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

function QuickToggle({
  label,
  description,
  icon,
  isActive,
  onClick,
}: QuickToggleProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-3 w-full p-3 rounded-lg text-left transition-colors
        ${
          isActive
            ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
            : 'hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70'
        }
      `}
      aria-checked={isActive}
      aria-label={label}
      role="switch"
    >
      <div
        className={`
          p-2 rounded-lg
          ${isActive ? 'bg-amber-200 dark:bg-amber-800' : 'bg-earth-100 dark:bg-earth-800'}
        `}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm">{label}</div>
        {description && (
          <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={description}>
            {description}
          </div>
        )}
      </div>
      <div
        className={`
          w-10 h-6 rounded-full relative transition-colors
          ${isActive ? 'bg-amber-500' : 'bg-earth-300 dark:bg-earth-600'}
        `}
        aria-hidden="true"
      >
        <div
          className={`
            absolute top-1 w-4 h-4 bg-lsc-white dark:bg-earth-800 rounded-full shadow transition-transform
            ${isActive ? 'translate-x-5' : 'translate-x-1'}
          `}
        />
      </div>
    </button>
  );
}

interface QuickAccessibilityWidgetProps {
  /** Position of the widget */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  /** Callback to open full settings */
  onOpenSettings?: () => void;
}

export function QuickAccessibilityWidget({
  position = 'bottom-right',
  onOpenSettings,
}: QuickAccessibilityWidgetProps) {
  const { settings, updateSetting } = useUnifiedAccessibility();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);

  // Position classes
  const positionClasses = {
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
  };

  // Close on escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (widgetRef.current && !widgetRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Toggle functions
  const toggleTheme = useCallback(() => {
    const themes = ['light', 'dark', 'high-contrast', 'system'] as const;
    const currentIndex = themes.indexOf(settings.theme);
    const nextIndex = (currentIndex + 1) % themes.length;
    updateSetting('theme', themes[nextIndex]!);
  }, [settings.theme, updateSetting]);

  const getThemeIcon = () => {
    switch (settings.theme) {
      case 'dark':
        return <Moon className="w-4 h-4" />;
      case 'system':
        return <Monitor className="w-4 h-4" />;
      default:
        return <Sun className="w-4 h-4" />;
    }
  };

  // Don't show if disabled in settings
  if (!settings.showQuickSettings) return null;

  return (
    <div
      ref={widgetRef}
      className={`fixed ${positionClasses[settings.quickSettingsPosition || position]} z-[9980]`}
    >
      {/* Floating button when closed */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="p-3 bg-amber-500 hover:bg-amber-600 text-white rounded-full shadow-lg hover:shadow-lg transition-all"
          aria-label={t('aria.accessibility.openAccessibilityQuickSettings')}
          aria-expanded={isOpen}
        >
          <Settings className="w-6 h-6" aria-hidden="true" />
        </button>
      )}

      {/* Expanded widget */}
      {isOpen && (
        <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, returnFocusOnDeactivate: true, fallbackFocus: () => document.body }}>
        <div>
          {/* Mobile backdrop */}
          <div className="fixed inset-0 bg-black/30 z-[9979] lg:hidden" onClick={() => setIsOpen(false)} />

          <div
            className={`
              fixed inset-x-0 bottom-0 z-[9980]
              lg:relative lg:inset-auto
              bg-lsc-white dark:bg-earth-900
              rounded-t-xl lg:rounded-xl
              shadow-lg border border-lsc-border dark:border-earth-700
              max-h-[70vh] lg:max-h-none
              lg:w-[min(20rem,calc(100vw-2rem))] overflow-hidden transition-all
              ${isMinimized ? 'lg:h-14' : ''}
            `}
            role="dialog"
            aria-label={t('aria.accessibility.quickAccessibilitySettings')}
          >
            {/* Drag handle - mobile only */}
            <div className="flex justify-center pt-2 pb-1 lg:hidden">
              <div className="w-10 h-1 rounded-full bg-earth-300 dark:bg-earth-600" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between p-3 border-b border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-800">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-amber-500" aria-hidden="true" />
                <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                  Quick Settings
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1.5 text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300 rounded-lg hover:bg-earth-200 dark:bg-earth-600 dark:hover:bg-earth-700 transition-colors hidden lg:block"
                  aria-label={isMinimized ? 'Expand' : 'Minimize'}
                >
                  <ChevronUp
                    className={`w-4 h-4 transition-transform ${isMinimized ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300 rounded-lg hover:bg-earth-200 dark:bg-earth-600 dark:hover:bg-earth-700 transition-colors"
                  aria-label={t('aria.accessibility.closeQuickSettings')}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Quick toggles */}
            {!isMinimized && (
              <div className="p-2 space-y-1 max-h-[calc(70vh-8rem)] lg:max-h-96 overflow-y-auto">
                {/* Theme toggle */}
                <button
                  onClick={toggleTheme}
                  className="flex items-center gap-3 w-full p-3 rounded-lg text-left hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 transition-colors"
                >
                  <div className="p-2 rounded-lg bg-earth-100 dark:bg-earth-800">
                    {getThemeIcon()}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-sm">Theme</div>
                    <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 capitalize">
                      {settings.theme}
                    </div>
                  </div>
                </button>

                <QuickToggle
                  label="High Contrast"
                  description="Increases contrast for better readability"
                  icon={<Eye className="w-4 h-4" />}
                  isActive={settings.highContrast}
                  onClick={() => updateSetting('highContrast', !settings.highContrast)}
                />

                <QuickToggle
                  label="Large Text"
                  description={`Currently: ${settings.fontSize}`}
                  icon={<Type className="w-4 h-4" />}
                  isActive={settings.fontSize !== 'normal'}
                  onClick={() =>
                    updateSetting(
                      'fontSize',
                      settings.fontSize === 'normal' ? 'large' : 'normal'
                    )
                  }
                />

                <QuickToggle
                  label="Dyslexia Font"
                  description="Uses OpenDyslexic for easier reading"
                  icon={<BookOpen className="w-4 h-4" />}
                  isActive={settings.dyslexiaFont}
                  onClick={() => updateSetting('dyslexiaFont', !settings.dyslexiaFont)}
                />

                <QuickToggle
                  label="Focus Mode"
                  description="Dims surrounding content to reduce distractions"
                  icon={<Focus className="w-4 h-4" />}
                  isActive={settings.focusMode}
                  onClick={() => updateSetting('focusMode', !settings.focusMode)}
                />

                <QuickToggle
                  label="Reduce Motion"
                  description="Minimizes animations and transitions"
                  icon={<Sparkles className="w-4 h-4" />}
                  isActive={settings.reduceMotion}
                  onClick={() => updateSetting('reduceMotion', !settings.reduceMotion)}
                />

                <QuickToggle
                  label="Reading Guide"
                  description="Highlights the line you are reading"
                  icon={<BookOpen className="w-4 h-4" />}
                  isActive={settings.lineFocusGuide}
                  onClick={() =>
                    updateSetting('lineFocusGuide', !settings.lineFocusGuide)
                  }
                />

                <QuickToggle
                  label="Voice Control"
                  description="Navigate using voice commands"
                  icon={<Volume2 className="w-4 h-4" />}
                  isActive={settings.voiceControlEnabled}
                  onClick={() =>
                    updateSetting('voiceControlEnabled', !settings.voiceControlEnabled)
                  }
                />

                {/* Open full settings */}
                {onOpenSettings && (
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      onOpenSettings();
                    }}
                    className="flex items-center gap-3 w-full p-3 rounded-lg text-left hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 transition-colors mt-2 border-t border-lsc-border dark:border-earth-700 pt-3"
                  >
                    <div className="p-2 rounded-lg bg-earth-100 dark:bg-earth-800">
                      <Settings className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-sm">All Settings</span>
                  </button>
                )}
              </div>
            )}

            {/* Keyboard hint */}
            {!isMinimized && (
              <div className="px-3 py-2 bg-earth-50 dark:bg-earth-800 border-t border-lsc-border dark:border-earth-700">
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 text-center">
                  Press <kbd className="px-1 py-0.5 bg-earth-200 dark:bg-earth-700 rounded">?</kbd> for keyboard shortcuts
                </p>
              </div>
            )}
          </div>
        </div>
        </FocusTrap>
      )}
    </div>
  );
}

export default QuickAccessibilityWidget;
