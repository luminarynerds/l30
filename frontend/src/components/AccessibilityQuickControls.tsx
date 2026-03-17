import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Settings, Type, Contrast, RotateCcw, Settings2, VolumeX, Volume2 } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { clsx } from '../utils/helpers'

const FONT_OPTIONS: Array<{ label: string; value: 'small' | 'medium' | 'large' }> = [
  { label: 'A-', value: 'small' },
  { label: 'A', value: 'medium' },
  { label: 'A+', value: 'large' },
]

export default function AccessibilityQuickControls(): React.ReactElement {
  const { preferences, updatePreferences } = usePreferences()
  const { quietMode, updateSetting: updateA11ySetting } = useUnifiedAccessibility()
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const panelRef = useRef<HTMLElement | null>(null)
  const toggleRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!isOpen) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        toggleRef.current?.focus()
      }
    }

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || toggleRef.current?.contains(target)) {
        return
      }
      setIsOpen(false)
    }

    window.addEventListener('keydown', handleEscape)
    window.addEventListener('mousedown', handleClickOutside)

    return () => {
      window.removeEventListener('keydown', handleEscape)
      window.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const resetQuickSettings = async () => {
    await updatePreferences({
      font_size: 'medium',
      high_contrast: false,
      dyslexia_font: false,
      reduced_motion: false,
    })
    // Also reset quiet mode from accessibility context
    if (quietMode) {
      updateA11ySetting('quietMode', false)
    }
  }

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-6 z-[45] flex flex-col items-end gap-2" role="region" aria-label="Accessibility quick controls">
      {isOpen && (
        <section
          id="accessibility-quick-panel"
          ref={panelRef}
          className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-brand-border/80 dark:border-earth-700 bg-white/95 dark:bg-earth-900/95 backdrop-blur-[8px] shadow-soft-lg p-4"
          aria-live="polite"
        >
          <h2 className="text-sm font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
            <Settings className="w-4 h-4" aria-hidden="true" />
            Accessibility tools
          </h2>
          <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-1 mb-3">
            Adjust text size and contrast without opening a full overlay.
          </p>

          <button
            onClick={() => updateA11ySetting('quietMode', !quietMode)}
            className={clsx(
              'flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-1',
              quietMode
                ? 'bg-brand-accent/15 text-brand-accent'
                : 'text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-800'
            )}
            aria-pressed={quietMode}
            role="switch"
            aria-label={`Quiet mode: ${quietMode ? 'On' : 'Off'}. Reduces urgency and animations`}
          >
            {quietMode ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
            Quiet Mode {quietMode ? 'On' : ''}
          </button>

          <div>
            <p className="text-xs font-medium text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" aria-hidden="true" /> Font size
            </p>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2" role="group" aria-label="Font size">
              {FONT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => updatePreferences({ font_size: option.value })}
                  aria-pressed={preferences.font_size === option.value}
                  aria-label={`Font size ${option.value}${preferences.font_size === option.value ? ' (current)' : ''}`}
                  className={clsx(
                    'rounded-lg border px-2 py-1.5 text-sm font-medium relative',
                    preferences.font_size === option.value
                      ? 'border-brand-accent bg-brand-accent/10 text-brand-dark dark:text-brand-cream ring-2 ring-brand-accent/30'
                      : 'border-brand-border dark:border-earth-700 text-brand-dark/80 dark:text-brand-cream/80 hover:border-brand-accent/40'
                  )}
                >
                  {option.label}
                  {preferences.font_size === option.value && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-brand-accent rounded-full flex items-center justify-center" aria-hidden="true">
                      <span className="text-white text-[8px] leading-none">✓</span>
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <button
              onClick={() => updatePreferences({ high_contrast: !preferences.high_contrast })}
              className="flex items-center justify-between rounded-lg border border-brand-border dark:border-earth-700 px-3 py-2 text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-1"
              aria-pressed={preferences.high_contrast}
              role="switch"
              aria-label={`High contrast: ${preferences.high_contrast ? 'On' : 'Off'}`}
            >
              <span className="flex items-center gap-2"><Contrast className="w-4 h-4" aria-hidden="true" />High contrast</span>
              <span>{preferences.high_contrast ? 'On' : 'Off'}</span>
            </button>


            <button
              onClick={() => updatePreferences({ dyslexia_font: !preferences.dyslexia_font })}
              className="flex items-center justify-between rounded-lg border border-brand-border dark:border-earth-700 px-3 py-2 text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-1"
              aria-pressed={preferences.dyslexia_font}
              role="switch"
              aria-label={`Dyslexia-friendly font: ${preferences.dyslexia_font ? 'On' : 'Off'}`}
            >
              <span className="flex items-center gap-2"><Type className="w-4 h-4" aria-hidden="true" />Dyslexia-friendly font</span>
              <span>{preferences.dyslexia_font ? 'On' : 'Off'}</span>
            </button>

            <button
              onClick={resetQuickSettings}
              className="flex items-center justify-center gap-2 rounded-lg border border-brand-border dark:border-earth-700 px-3 py-2 text-sm text-brand-dark dark:text-brand-cream hover:border-brand-accent/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-1"
              aria-label="Reset all accessibility settings to defaults"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Reset
            </button>

            <Link
              to="/account/settings?tab=accessibility"
              className="flex items-center justify-center gap-2 rounded-lg bg-brand-accent text-white px-3 py-2 text-sm font-medium hover:bg-brand-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-1"
            >
              <Settings2 className="w-4 h-4" aria-hidden="true" /> More settings
            </Link>
          </div>
        </section>
      )}

      <button
        onClick={() => setIsOpen((prev) => !prev)}
        ref={toggleRef}
        className="rounded-full bg-[#111111] dark:bg-[#2A2A28] text-[#F5F5F0] shadow-lg p-3.5 hover:bg-[#333] dark:hover:bg-[#444] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A86060]"
        aria-expanded={isOpen}
        aria-controls="accessibility-quick-panel"
        aria-label={isOpen ? 'Close accessibility quick controls' : 'Open accessibility quick controls'}
      >
        <Settings className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  )
}
