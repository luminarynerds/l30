import { useState, useEffect, useCallback } from 'react'
import FocusTrap from 'focus-trap-react'
import { Accessibility, Eye, Type, Zap, X, Check } from 'lucide-react'
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'

export interface EventAccessibilitySettings {
  highContrast: boolean
  largerText: boolean
  reducedMotion: boolean
}

interface EventAccessibilityControlsProps {
  onSettingsChange?: (settings: EventAccessibilitySettings) => void
}

export default function EventAccessibilityControls({
  onSettingsChange,
}: EventAccessibilityControlsProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const { settings, updateSetting } = useAccessibility()

  // Derive the local view of settings from the unified system
  const highContrast = settings.highContrast
  const largerText = settings.fontSize === 'large' || settings.fontSize === 'xlarge'
  const reducedMotion = settings.reduceMotion

  const hasActiveSettings = highContrast || largerText || reducedMotion

  // Notify parent when relevant settings change
  useEffect(() => {
    onSettingsChange?.({ highContrast, largerText, reducedMotion })
  }, [highContrast, largerText, reducedMotion, onSettingsChange])

  const toggleHighContrast = useCallback(() => {
    updateSetting('highContrast', !highContrast)
  }, [updateSetting, highContrast])

  const toggleLargerText = useCallback(() => {
    updateSetting('fontSize', largerText ? 'normal' : 'large')
  }, [updateSetting, largerText])

  const toggleReducedMotion = useCallback(() => {
    updateSetting('reduceMotion', !reducedMotion)
  }, [updateSetting, reducedMotion])

  const handleReset = useCallback(() => {
    // Reset only the three settings this component controls
    updateSetting('highContrast', false)
    updateSetting('fontSize', 'normal')
    updateSetting('reduceMotion', false)
  }, [updateSetting])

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

  return (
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
                onClick={toggleHighContrast}
                className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
                  highContrast
                    ? 'bg-lsc-orange/10 dark:bg-lsc-orange/20 border-2 border-lsc-orange'
                    : 'bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 border-2 border-transparent'
                }`}
                role="switch"
                aria-checked={highContrast}
              >
                <div className="flex items-center gap-3">
                  <Eye
                    className={`w-5 h-5 ${
                      highContrast
                        ? 'text-lsc-orange dark:text-lsc-orange-light'
                        : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="text-left">
                    <div className={`font-medium ${
                      highContrast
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
                    highContrast
                      ? 'bg-lsc-orange text-white'
                      : 'border-2 border-lsc-dark/30 dark:border-lsc-cream/30'
                  }`}
                  aria-hidden="true"
                >
                  {highContrast && <Check className="w-3 h-3" />}
                </div>
              </button>

              {/* Larger Text */}
              <button
                onClick={toggleLargerText}
                className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
                  largerText
                    ? 'bg-lsc-orange/10 dark:bg-lsc-orange/20 border-2 border-lsc-orange'
                    : 'bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 border-2 border-transparent'
                }`}
                role="switch"
                aria-checked={largerText}
              >
                <div className="flex items-center gap-3">
                  <Type
                    className={`w-5 h-5 ${
                      largerText
                        ? 'text-lsc-orange dark:text-lsc-orange-light'
                        : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="text-left">
                    <div className={`font-medium ${
                      largerText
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
                    largerText
                      ? 'bg-lsc-orange text-white'
                      : 'border-2 border-lsc-dark/30 dark:border-lsc-cream/30'
                  }`}
                  aria-hidden="true"
                >
                  {largerText && <Check className="w-3 h-3" />}
                </div>
              </button>

              {/* Reduced Motion */}
              <button
                onClick={toggleReducedMotion}
                className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
                  reducedMotion
                    ? 'bg-lsc-orange/10 dark:bg-lsc-orange/20 border-2 border-lsc-orange'
                    : 'bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 border-2 border-transparent'
                }`}
                role="switch"
                aria-checked={reducedMotion}
              >
                <div className="flex items-center gap-3">
                  <Zap
                    className={`w-5 h-5 ${
                      reducedMotion
                        ? 'text-lsc-orange dark:text-lsc-orange-light'
                        : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="text-left">
                    <div className={`font-medium ${
                      reducedMotion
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
                    reducedMotion
                      ? 'bg-lsc-orange text-white'
                      : 'border-2 border-lsc-dark/30 dark:border-lsc-cream/30'
                  }`}
                  aria-hidden="true"
                >
                  {reducedMotion && <Check className="w-3 h-3" />}
                </div>
              </button>
            </div>

            {/* Footer */}
            {hasActiveSettings && (
              <div className="p-4 pt-0">
                <button
                  onClick={handleReset}
                  className="w-full py-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                >
                  Reset to defaults
                </button>
              </div>
            )}

            {/* Info text */}
            <div className="px-4 pb-4 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              <p>Settings are saved automatically and will be remembered on your next visit.</p>
            </div>
          </div>
        </>
        </FocusTrap>
      )}
    </div>
  )
}
