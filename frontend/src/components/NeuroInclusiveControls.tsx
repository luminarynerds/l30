import { useCallback } from 'react'
import PresetSwitcher from './PresetSwitcher'
import { DEFAULT_NEURODIVERGENT_SETTINGS } from '../lib/neurodivergent-presets'
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
import type { NeurodivergentSettings } from '../types/neurodivergent-settings'

/**
 * NeuroInclusiveControls - Provides preset-based accessibility controls
 * Integrates with PresetSwitcher to allow users to quickly apply
 * neurodivergent-friendly presets.
 *
 * Uses the unified accessibility system for persistence and CSS application.
 */
export default function NeuroInclusiveControls() {
  const { settings, updateSetting } = useAccessibility()

  // Build a NeurodivergentSettings object from unified settings for PresetSwitcher compatibility
  const neuroSettings = {
    ...DEFAULT_NEURODIVERGENT_SETTINGS,
    sensory: {
      ...DEFAULT_NEURODIVERGENT_SETTINGS.sensory,
      theme: settings.theme === 'system' ? 'auto' : settings.theme === 'high-contrast' ? 'high-contrast' : settings.theme,
      fontFamily: settings.dyslexiaFont ? 'dyslexic' : 'standard',
      reducedMotion: settings.reduceMotion,
      mutedColors: settings.mutedColors,
      showImages: settings.showImages,
      bionicReading: settings.bionicReading,
    },
    focus: {
      ...DEFAULT_NEURODIVERGENT_SETTINGS.focus,
      focusMode: settings.focusMode,
      blinders: settings.blinders,
    },
    processing: {
      ...DEFAULT_NEURODIVERGENT_SETTINGS.processing,
      plainLanguage: settings.plainLanguage,
    },
    anxiety: {
      ...DEFAULT_NEURODIVERGENT_SETTINGS.anxiety,
      undoEnabled: settings.undoEnabled,
      noFOMO: settings.noFOMO,
      anonymous: settings.anonymousMode,
    },
    reducedMotion: settings.reduceMotion,
    mutedColors: settings.mutedColors,
    highContrast: settings.highContrast,
    showImages: settings.showImages,
    contentDensity: settings.contentDensity,
    breakRemindersEnabled: settings.breakReminders,
    breakIntervalMinutes: settings.breakIntervalMinutes,
    presetName: undefined, // TODO: track active preset name in unified system
  }

  const handleApplyPreset = useCallback((newSettings: NeurodivergentSettings) => {
    // Map preset values back to unified settings
    const themeMap: Record<string, 'light' | 'dark' | 'high-contrast' | 'system'> = {
      'light': 'light',
      'dark': 'dark',
      'auto': 'system',
      'sepia': 'light', // No sepia in unified, fall back to light
      'high-contrast': 'high-contrast',
    }

    updateSetting('theme', themeMap[newSettings.sensory.theme] || 'system')
    updateSetting('dyslexiaFont', newSettings.sensory.fontFamily === 'dyslexic')
    updateSetting('reduceMotion', newSettings.sensory.reducedMotion || newSettings.reducedMotion)
    updateSetting('mutedColors', newSettings.sensory.mutedColors || newSettings.mutedColors)
    updateSetting('highContrast', newSettings.highContrast)
    updateSetting('showImages', newSettings.sensory.showImages && newSettings.showImages)
    updateSetting('bionicReading', newSettings.sensory.bionicReading)
    updateSetting('focusMode', newSettings.focus.focusMode)
    updateSetting('blinders', newSettings.focus.blinders)
    updateSetting('plainLanguage', newSettings.processing.plainLanguage)
    updateSetting('undoEnabled', newSettings.anxiety.undoEnabled)
    updateSetting('noFOMO', newSettings.anxiety.noFOMO)
    updateSetting('anonymousMode', newSettings.anxiety.anonymous)
    updateSetting('contentDensity', newSettings.contentDensity)
    updateSetting('breakReminders', newSettings.breakRemindersEnabled)
    updateSetting('breakIntervalMinutes', newSettings.breakIntervalMinutes)
    updateSetting('quietMode', newSettings.focus.distractionFree)
    updateSetting('explicitConfirmations', newSettings.processing.confirmActions)
  }, [updateSetting])

  return (
    <div className="space-y-4">
      <PresetSwitcher
        currentSettings={neuroSettings as unknown as NeurodivergentSettings}
        onApplyPreset={handleApplyPreset}
      />

      <div className="mt-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-700">
        <p className="text-sm text-purple-900 dark:text-purple-200">
          <strong>Current preset:</strong> {neuroSettings.presetName || 'custom'}
        </p>
        <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
          You can customize individual settings after selecting a preset. Changes will be saved automatically.
        </p>
      </div>
    </div>
  )
}
