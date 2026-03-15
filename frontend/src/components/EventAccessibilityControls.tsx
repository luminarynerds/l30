import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from 'react'
import FocusTrap from 'focus-trap-react'
import { Accessibility, Eye, Type, Zap, X, Check } from 'lucide-react'
import { useTranslation } from '@/i18n'

export interface EventAccessibilitySettings {
  highContrast: boolean
  largerText: boolean
  reducedMotion: boolean
}

const STORAGE_KEY = 'lsc-events-accessibility'
const DEFAULT_SETTINGS: EventAccessibilitySettings = {
  highContrast: false,
  largerText: false,
  reducedMotion: false,
}

function loadSettings(): EventAccessibilitySettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) }
    }
  } catch (_err) {
    Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
  }
  return DEFAULT_SETTINGS
}

function saveSettings(settings: EventAccessibilitySettings): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch (_err) {
    Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
  }
}

interface EventAccessibilityControlsProps {
  onSettingsChange?: (settings: EventAccessibilitySettings) => void
}

export default function EventAccessibilityControls({
  onSettingsChange,
}: EventAccessibilityControlsProps): React.ReactElement {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [settings, setSettings] = useState<EventAccessibilitySettings>(loadSettings)

  // Apply settings to document
  useEffect(() => {
    const root = document.documentElement
    const eventsContainer = document.querySelector('.events-page-container')

    // High contrast
    root.classList.toggle('events-high-contrast', settings.highContrast)
    eventsContainer?.classList.toggle('events-high-contrast', settings.highContrast)

    // Larger text
    root.classList.toggle('events-larger-text', settings.largerText)
    eventsContainer?.classList.toggle('events-larger-text', settings.largerText)

    // Reduced motion
    root.classList.toggle('events-reduced-motion', settings.reducedMotion)
    eventsContainer?.classList.toggle('events-reduced-motion', settings.reducedMotion)

    // Notify parent
    onSettingsChange?.(settings)

    // Save to localStorage
    saveSettings(settings)
  }, [settings, onSettingsChange])

  const toggleSetting = useCallback((key: keyof EventAccessibilitySettings) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key],
    }))
  }, [])

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS)
  }, [])

  // Handle Escape key to close panel
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const hasActiveSettings = settings.highContrast || settings.largerText || settings.reducedMotion

  return (
    <>
      {/* Inject accessibility styles */}
      <style>{`
        /* High Contrast Mode for Events */
        .events-high-contrast,
        .events-high-contrast .bg-lsc-white,
        .events-high-contrast .bg-white {
          background-color: #ffffff !important;
        }

        .dark .events-high-contrast,
        .dark .events-high-contrast .bg-earth-800 {
          background-color: #000000 !important;
        }

        .events-high-contrast .text-lsc-dark dark:text-lsc-cream,
        .events-high-contrast .text-lsc-dark dark:text-lsc-cream\/60,
        .events-high-contrast .text-lsc-dark dark:text-lsc-cream\/70 {
          color: #000000 !important;
        }

        .dark .events-high-contrast .text-lsc-cream,
        .dark .events-high-contrast .text-lsc-cream\/80 {
          color: #ffffff !important;
        }

        .events-high-contrast button,
        .events-high-contrast a,
        .events-high-contrast .rounded-xl {
          border: 2px solid currentColor !important;
        }

        .events-high-contrast .bg-lsc-orange {
          background-color: #000000 !important;
          color: #ffffff !important;
        }

        .dark .events-high-contrast .bg-lsc-orange {
          background-color: #ffffff !important;
          color: #000000 !important;
        }

        .events-high-contrast .text-lsc-orange {
          color: #000000 !important;
          text-decoration: underline !important;
        }

        .dark .events-high-contrast .text-lsc-orange,
        .dark .events-high-contrast .text-lsc-orange-light {
          color: #ffffff !important;
        }

        /* Larger Text Mode for Events */
        .events-larger-text {
          font-size: 1.125rem !important;
        }

        .events-larger-text .text-xs {
          font-size: 0.875rem !important;
        }

        .events-larger-text .text-sm {
          font-size: 1rem !important;
        }

        .events-larger-text .text-base {
          font-size: 1.125rem !important;
        }

        .events-larger-text .text-lg {
          font-size: 1.375rem !important;
        }

        .events-larger-text .text-xl {
          font-size: 1.625rem !important;
        }

        .events-larger-text .text-2xl {
          font-size: 2rem !important;
        }

        .events-larger-text .text-3xl {
          font-size: 2.5rem !important;
        }

        .events-larger-text h1,
        .events-larger-text h2,
        .events-larger-text h3 {
          line-height: 1.3 !important;
        }

        .events-larger-text p,
        .events-larger-text span,
        .events-larger-text div {
          line-height: 1.6 !important;
        }

        /* Reduced Motion Mode for Events */
        .events-reduced-motion,
        .events-reduced-motion * {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
          scroll-behavior: auto !important;
        }

        .events-reduced-motion .animate-pulse,
        .events-reduced-motion .animate-spin,
        .events-reduced-motion .animate-bounce {
          animation: none !important;
        }

        .events-reduced-motion .transition-all,
        .events-reduced-motion .transition-colors,
        .events-reduced-motion .transition-shadow,
        .events-reduced-motion .transition-transform {
          transition: none !important;
        }

        /* Accessibility panel styling */
        .accessibility-panel-enter {
          opacity: 0;
          transform: scale(0.95);
        }
        .accessibility-panel-enter-active {
          opacity: 1;
          transform: scale(1);
        }
      `}</style>

      <div className="relative">
        {/* Toggle button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange shadow-sm hover:shadow touch-manipulation ${
            hasActiveSettings
              ? 'bg-lsc-orange text-white'
              : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-border dark:hover:bg-lsc-brown/90 border-2 border-lsc-border dark:border-lsc-brown'
          }`}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label={`Accessibility settings${hasActiveSettings ? ' (active)' : ''}`}
        >
          <Accessibility className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Accessibility</span>
          {hasActiveSettings && (
            <span className="w-2 h-2 bg-white dark:bg-earth-800 rounded-full" aria-hidden="true" />
          )}
        </button>

        {/* Dropdown panel */}
        {isOpen && (
          <FocusTrap active={isOpen} focusTrapOptions={{ escapeDeactivates: true }}>
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Panel */}
            <div
              className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 z-50 overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Accessibility options"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <Accessibility className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                  Accessibility
                </h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  aria-label="Close accessibility panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Options */}
              <div className="p-4 space-y-3">
                {/* High Contrast */}
                <button
                  onClick={() => toggleSetting('highContrast')}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
                    settings.highContrast
                      ? 'bg-lsc-orange/10 dark:bg-lsc-orange/20 border-2 border-lsc-orange'
                      : 'bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 border-2 border-transparent'
                  }`}
                  role="switch"
                  aria-checked={settings.highContrast}
                >
                  <div className="flex items-center gap-3">
                    <Eye
                      className={`w-5 h-5 ${
                        settings.highContrast
                          ? 'text-lsc-orange dark:text-lsc-orange-light'
                          : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="text-left">
                      <div className={`font-medium ${
                        settings.highContrast
                          ? 'text-lsc-orange dark:text-lsc-orange-light'
                          : 'text-lsc-dark dark:text-lsc-cream'
                      }`}>
                        High Contrast
                      </div>
                      <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        Increase color contrast
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      settings.highContrast
                        ? 'bg-lsc-orange text-white'
                        : 'border-2 border-lsc-dark/30 dark:border-lsc-cream/30'
                    }`}
                    aria-hidden="true"
                  >
                    {settings.highContrast && <Check className="w-3 h-3" />}
                  </div>
                </button>

                {/* Larger Text */}
                <button
                  onClick={() => toggleSetting('largerText')}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
                    settings.largerText
                      ? 'bg-lsc-orange/10 dark:bg-lsc-orange/20 border-2 border-lsc-orange'
                      : 'bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 border-2 border-transparent'
                  }`}
                  role="switch"
                  aria-checked={settings.largerText}
                >
                  <div className="flex items-center gap-3">
                    <Type
                      className={`w-5 h-5 ${
                        settings.largerText
                          ? 'text-lsc-orange dark:text-lsc-orange-light'
                          : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="text-left">
                      <div className={`font-medium ${
                        settings.largerText
                          ? 'text-lsc-orange dark:text-lsc-orange-light'
                          : 'text-lsc-dark dark:text-lsc-cream'
                      }`}>
                        Larger Text
                      </div>
                      <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        Increase text size
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      settings.largerText
                        ? 'bg-lsc-orange text-white'
                        : 'border-2 border-lsc-dark/30 dark:border-lsc-cream/30'
                    }`}
                    aria-hidden="true"
                  >
                    {settings.largerText && <Check className="w-3 h-3" />}
                  </div>
                </button>

                {/* Reduced Motion */}
                <button
                  onClick={() => toggleSetting('reducedMotion')}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
                    settings.reducedMotion
                      ? 'bg-lsc-orange/10 dark:bg-lsc-orange/20 border-2 border-lsc-orange'
                      : 'bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 border-2 border-transparent'
                  }`}
                  role="switch"
                  aria-checked={settings.reducedMotion}
                >
                  <div className="flex items-center gap-3">
                    <Zap
                      className={`w-5 h-5 ${
                        settings.reducedMotion
                          ? 'text-lsc-orange dark:text-lsc-orange-light'
                          : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="text-left">
                      <div className={`font-medium ${
                        settings.reducedMotion
                          ? 'text-lsc-orange dark:text-lsc-orange-light'
                          : 'text-lsc-dark dark:text-lsc-cream'
                      }`}>
                        Reduced Motion
                      </div>
                      <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        Minimize animations
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      settings.reducedMotion
                        ? 'bg-lsc-orange text-white'
                        : 'border-2 border-lsc-dark/30 dark:border-lsc-cream/30'
                    }`}
                    aria-hidden="true"
                  >
                    {settings.reducedMotion && <Check className="w-3 h-3" />}
                  </div>
                </button>
              </div>

              {/* Footer */}
              {hasActiveSettings && (
                <div className="p-4 pt-0">
                  <button
                    onClick={resetSettings}
                    className="w-full py-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  >
                    Reset to defaults
                  </button>
                </div>
              )}

              {/* Info text */}
              <div className="px-4 pb-4 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                <p>{t('components.eventAccessibilityControls.settingsAreSavedAutomaticallyAnd')}</p>
              </div>
            </div>
          </>
          </FocusTrap>
        )}
      </div>
    </>
  )
}
