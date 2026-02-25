import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { UserRound, Type, Contrast, RotateCcw, Settings2 } from 'lucide-react'
import { usePreferences } from '../contexts/PreferencesContext'
import { clsx } from '../utils/helpers'

const FONT_OPTIONS: Array<{ label: string; value: 'small' | 'medium' | 'large' }> = [
  { label: 'A-', value: 'small' },
  { label: 'A', value: 'medium' },
  { label: 'A+', value: 'large' },
]

export default function AccessibilityQuickControls(): React.ReactElement {
  const { preferences, updatePreferences } = usePreferences()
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
  }

  return (
    <div className="fixed bottom-24 right-4 lg:bottom-6 z-40 flex flex-col items-end gap-2" role="region" aria-label="Accessibility quick controls">
      {isOpen && (
        <section
          id="accessibility-quick-panel"
          ref={panelRef}
          className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-lsc-border/80 dark:border-earth-700 bg-white/95 dark:bg-earth-900/95 backdrop-blur-[8px] shadow-soft-lg p-4"
          aria-live="polite"
        >
          <h2 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <UserRound className="w-4 h-4" aria-hidden="true" />
            Accessibility tools
          </h2>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-1 mb-3">
            Adjust text size and contrast without opening a full overlay.
          </p>

          <div>
            <p className="text-xs font-medium text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" aria-hidden="true" /> Font size
            </p>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Font size">
              {FONT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => updatePreferences({ font_size: option.value })}
                  aria-pressed={preferences.font_size === option.value}
                  aria-label={`Font size ${option.value}`}
                  className={clsx(
                    'rounded-lg border px-2 py-1.5 text-sm font-medium',
                    preferences.font_size === option.value
                      ? 'border-lsc-orange bg-lsc-orange/10 text-lsc-dark dark:text-lsc-cream'
                      : 'border-lsc-border dark:border-earth-700 text-lsc-dark/80 dark:text-lsc-cream/80 hover:border-lsc-orange/40'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <button
              onClick={() => updatePreferences({ high_contrast: !preferences.high_contrast })}
              className="flex items-center justify-between rounded-lg border border-lsc-border dark:border-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream"
              aria-pressed={preferences.high_contrast}
            >
              <span className="flex items-center gap-2"><Contrast className="w-4 h-4" aria-hidden="true" />High contrast</span>
              <span>{preferences.high_contrast ? 'On' : 'Off'}</span>
            </button>


            <button
              onClick={() => updatePreferences({ dyslexia_font: !preferences.dyslexia_font })}
              className="flex items-center justify-between rounded-lg border border-lsc-border dark:border-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream"
              aria-pressed={preferences.dyslexia_font}
            >
              <span className="flex items-center gap-2"><Type className="w-4 h-4" aria-hidden="true" />Dyslexia-friendly font</span>
              <span>{preferences.dyslexia_font ? 'On' : 'Off'}</span>
            </button>

            <button
              onClick={resetQuickSettings}
              className="flex items-center justify-center gap-2 rounded-lg border border-lsc-border dark:border-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange/50"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Reset
            </button>

            <Link
              to="/account/settings?tab=accessibility"
              className="flex items-center justify-center gap-2 rounded-lg bg-lsc-orange text-white px-3 py-2 text-sm font-medium hover:bg-lsc-orange/90"
            >
              <Settings2 className="w-4 h-4" aria-hidden="true" /> More settings
            </Link>
          </div>
        </section>
      )}

      <button
        onClick={() => setIsOpen((prev) => !prev)}
        ref={toggleRef}
        className="rounded-full bg-lsc-brown dark:bg-earth-800 text-lsc-cream shadow-soft-lg p-3.5 hover:bg-lsc-dark dark:hover:bg-earth-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
        aria-expanded={isOpen}
        aria-controls="accessibility-quick-panel"
        aria-label={isOpen ? 'Close accessibility quick controls' : 'Open accessibility quick controls'}
      >
        <UserRound className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  )
}
