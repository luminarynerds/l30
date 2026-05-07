/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Moon, Target, Compass, Heart, UserX, Settings } from 'lucide-react'
import { PRESETS, applyPresetToSettings } from '../lib/neurodivergent-presets'
import type { NeurodivergentSettings } from '../types/neurodivergent-settings'

const iconMap = {
  Moon,
  Target,
  Compass,
  Heart,
  UserX,
  Settings,
}

interface PresetSwitcherProps {
  currentSettings: NeurodivergentSettings
  onApplyPreset: (settings: NeurodivergentSettings) => void
  onClose?: () => void
}

export default function PresetSwitcher({ currentSettings, onApplyPreset, onClose }: PresetSwitcherProps) {
  const [selectedPreset, setSelectedPreset] = useState(currentSettings.presetName || 'custom')

  const handlePresetClick = (presetId: string) => {
    if (presetId === 'custom') {
      setSelectedPreset('custom')
      return
    }

    const newSettings = applyPresetToSettings(currentSettings, presetId)
    setSelectedPreset(presetId)
    onApplyPreset(newSettings)
  }

  return (
    <div className="p-6 bg-lsc-white dark:bg-earth-800 rounded-lg shadow-lg">
      <div className="mb-6">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Accessibility Presets
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Choose a preset that matches your needs. You can customize further after selecting.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PRESETS.map((preset) => {
          const Icon = preset.icon ? iconMap[preset.icon as keyof typeof iconMap] : Settings
          const isSelected = selectedPreset === preset.id

          return (
            <button
              key={preset.id}
              onClick={() => handlePresetClick(preset.id)}
              className={`
                p-4 rounded-lg border-2 transition-all text-left
                ${isSelected
                  ? 'border-earth-600 bg-lsc-cream dark:bg-lsc-brown/30'
                  : 'border-lsc-border dark:border-earth-700 hover:border-earth-400 dark:hover:border-lsc-orange'
                }
              `}
            >
              <div className="flex items-start gap-3">
                <div className={`
                  p-2 rounded-lg
                  ${isSelected
                    ? 'bg-lsc-cream dark:bg-lsc-dark'
                    : 'bg-lsc-cream dark:bg-lsc-brown'
                  }
                `}>
                  {Icon && <Icon className="w-5 h-5 text-lsc-orange dark:text-lsc-cream/70" />}
                </div>
                <div className="flex-1">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
                    {preset.name}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {preset.description}
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {onClose && (
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-lsc-brown hover:bg-lsc-brown/90 text-white rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      )}
    </div>
  )
}
