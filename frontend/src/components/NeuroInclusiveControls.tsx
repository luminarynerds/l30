/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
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
  const [settings, setSettings] = useState<NeurodivergentSettings>(DEFAULT_NEURODIVERGENT_SETTINGS)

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
      
      <div className="mt-4 p-4 bg-category-50 dark:bg-category-900/20 rounded-lg border border-category-200 dark:border-category-700">
        <p className="text-sm text-category-900 dark:text-category-200">
          <strong>Current preset:</strong> {settings.presetName || 'custom'}
        </p>
        <p className="text-xs text-category-700 dark:text-category-300 mt-1">
          You can customize individual settings after selecting a preset. Changes will be saved automatically.
        </p>
      </div>
    </div>
  )
}
