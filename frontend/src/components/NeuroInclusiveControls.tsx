import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react'
import PresetSwitcher from './PresetSwitcher'
import { DEFAULT_NEURODIVERGENT_SETTINGS } from '../lib/neurodivergent-presets'
import type { NeurodivergentSettings } from '../types/neurodivergent-settings'

/**
 * NeuroInclusiveControls - Provides preset-based accessibility controls
 * Integrates with PresetSwitcher to allow users to quickly apply
 * neurodivergent-friendly presets
 */
export default function NeuroInclusiveControls() {
  const [settings, setSettings] = useState<NeurodivergentSettings>(() => {
    // Load from localStorage or use defaults
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('l30-neurodivergent-settings')
      if (stored) {
        try {
          return JSON.parse(stored)
        } catch (_err) {
          Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
        }
      }
    }
    return DEFAULT_NEURODIVERGENT_SETTINGS
  })

  // Persist settings to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('l30-neurodivergent-settings', JSON.stringify(settings))
      } catch (_err) {
        Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
      }
    }
  }, [settings])

  // Apply settings to document when they change
  useEffect(() => {
    const root = document.documentElement

    // Apply theme
    if (settings.sensory.theme === 'dark') {
      root.classList.add('dark')
    } else if (settings.sensory.theme === 'light') {
      root.classList.remove('dark')
    } else if (settings.sensory.theme === 'auto') {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.classList.toggle('dark', isDark)
    }

    // Apply font settings
    if (settings.sensory.fontFamily === 'dyslexic') {
      root.classList.add('dyslexia-font')
    } else {
      root.classList.remove('dyslexia-font')
    }

    // Apply reduced motion
    root.classList.toggle('reduce-motion', settings.sensory.reducedMotion || settings.reducedMotion)

    // Apply focus mode
    root.classList.toggle('focus-mode', settings.focus.focusMode)

    // Apply high contrast
    root.classList.toggle('high-contrast', settings.highContrast)

    // Apply content density
    root.setAttribute('data-density', settings.contentDensity || 'comfortable')
  }, [settings])

  const handleApplyPreset = (newSettings: NeurodivergentSettings) => {
    setSettings(newSettings)
  }

  return (
    <div className="space-y-4">
      <PresetSwitcher
        currentSettings={settings}
        onApplyPreset={handleApplyPreset}
      />
      
      <div className="mt-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-700">
        <p className="text-sm text-purple-900 dark:text-purple-200">
          <strong>Current preset:</strong> {settings.presetName || 'custom'}
        </p>
        <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
          You can customize individual settings after selecting a preset. Changes will be saved automatically.
        </p>
      </div>
    </div>
  )
}
