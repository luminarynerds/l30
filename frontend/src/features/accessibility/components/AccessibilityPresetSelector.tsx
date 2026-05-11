/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Accessibility Preset Selector
 *
 * UI component for selecting and applying accessibility presets.
 * Allows users to quickly switch between pre-configured accessibility modes.
 */

import { useState, useCallback } from 'react';
import {
  Focus,
  BookOpen,
  Heart,
  Sparkles,
  Volume2,
  Hand,
  Eye,
  Moon,
  Check,
  RotateCcw,
  ChevronUp,
  Info,
  type LucideIcon,
} from 'lucide-react';
import { useAccessibility } from '../hooks/useAccessibility';
import {
  ACCESSIBILITY_PRESETS,
  type AccessibilityPreset,
} from '../config/presets.config';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { t } from '@/i18n'

// Icon mapping
const ICON_MAP: Record<string, LucideIcon> = {
  Focus,
  BookOpen,
  Heart,
  Sparkles,
  Volume2,
  Hand,
  Eye,
  Moon,
};

// Color mapping
const COLOR_MAP: Record<string, { bg: string; border: string; text: string }> = {
  blue: {
    bg: 'bg-earth-50 dark:bg-earth-800/20',
    border: 'border-lsc-border dark:border-earth-700',
    text: 'text-lsc-rose dark:text-lsc-rose-light',
  },
  green: {
    bg: 'bg-status-success-50 dark:bg-status-success-900/20',
    border: 'border-status-success-200 dark:border-status-success-800',
    text: 'text-status-success-700 dark:text-status-success-300',
  },
  purple: {
    bg: 'bg-category-50 dark:bg-category-900/20',
    border: 'border-category-200 dark:border-category-800',
    text: 'text-category-700 dark:text-category-300',
  },
  amber: {
    bg: 'bg-status-warning-50 dark:bg-status-warning-900/20',
    border: 'border-status-warning-200 dark:border-status-warning-800',
    text: 'text-status-warning-700 dark:text-status-warning-300',
  },
  pink: {
    bg: 'bg-pink-50 dark:bg-pink-900/20',
    border: 'border-pink-200 dark:border-pink-800',
    text: 'text-pink-700 dark:text-pink-300',
  },
  cyan: {
    bg: 'bg-cyan-50 dark:bg-cyan-900/20',
    border: 'border-cyan-200 dark:border-cyan-800',
    text: 'text-cyan-700 dark:text-cyan-300',
  },
};

interface PresetCardProps {
  preset: AccessibilityPreset;
  isActive: boolean;
  onApply: () => void;
}

function PresetCard({ preset, isActive, onApply }: PresetCardProps) {
  const [showDetails, setShowDetails] = useState(false);
  const Icon = ICON_MAP[preset.icon] || Focus;
  const colors = (COLOR_MAP[preset.color] || COLOR_MAP.blue)!;

  return (
    <div
      className={`
        relative rounded-xl border-2 transition-all
        ${isActive ? `${colors.border} ${colors.bg}` : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border dark:hover:border-earth-600'}
      `}
    >
      <button
        onClick={onApply}
        className="w-full p-4 text-left"
        aria-pressed={isActive}
        aria-describedby={`preset-${preset.id}-desc`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`
              p-2 rounded-lg
              ${isActive ? colors.bg : 'bg-earth-100 dark:bg-earth-800'}
            `}
          >
            <Icon
              className={`w-5 h-5 ${isActive ? colors.text : 'text-lsc-dark/70 dark:text-lsc-cream/70'}`}
              aria-hidden="true"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3
                className={`font-medium ${isActive ? colors.text : 'text-lsc-dark dark:text-lsc-cream'}`}
              >
                {preset.name}
              </h3>
              {isActive && (
                <Check className="w-4 h-4 text-status-success-500" aria-label={t('aria.accessibility.active')} />
              )}
            </div>
            <p
              id={`preset-${preset.id}-desc`}
              className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5"
            >
              {preset.description}
            </p>
          </div>
        </div>
      </button>

      {/* Expand details button */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="absolute top-4 right-4 p-1 text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300 rounded"
        aria-expanded={showDetails}
        aria-label={showDetails ? 'Hide details' : 'Show details'}
      >
        {showDetails ? (
          <ChevronUp className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Info className="w-4 h-4" aria-hidden="true" />
        )}
      </button>

      {/* Expanded details */}
      {showDetails && (
        <div className="px-4 pb-4 pt-2 border-t border-earth-100 dark:border-earth-800 mt-2">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {preset.helpText}
          </p>
          <div className="flex flex-wrap gap-1 mt-2">
            {preset.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 text-xs bg-earth-100 dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface AccessibilityPresetSelectorProps {
  /** Callback when a preset is applied */
  onPresetApplied?: (preset: AccessibilityPreset) => void;
  /** Show as compact list or grid */
  variant?: 'grid' | 'list' | 'compact';
  /** Additional CSS classes */
  className?: string;
}

export function AccessibilityPresetSelector({
  onPresetApplied,
  variant = 'grid',
  className = '',
}: AccessibilityPresetSelectorProps) {
  const { updateSetting, resetSettings } = useAccessibility();
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Apply a preset
  const applyPreset = useCallback(
    (preset: AccessibilityPreset) => {
      // Apply each setting from the preset
      Object.entries(preset.settings).forEach(([key, value]) => {
        updateSetting(key as keyof AccessibilitySettings, value);
      });

      setActivePresetId(preset.id);
      onPresetApplied?.(preset);
    },
    [updateSetting, onPresetApplied]
  );

  // Reset to defaults
  const handleReset = useCallback(() => {
    resetSettings();
    setActivePresetId(null);
  }, [resetSettings]);

  // Filter presets by search
  const filteredPresets = searchQuery
    ? ACCESSIBILITY_PRESETS.filter(
        (preset) =>
          preset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          preset.tags.some((tag) =>
            tag.toLowerCase().includes(searchQuery.toLowerCase())
          )
      )
    : ACCESSIBILITY_PRESETS;

  return (
    <div className={className}>
      {/* Header with search and reset */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex-1">
          <input
            type="search"
            placeholder={t('placeholder.accessibility.searchPresets')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 focus:outline-none focus:ring-2 focus:ring-status-warning-500"
            aria-label={t('aria.accessibility.searchAccessibilityPresets')}
          />
        </div>
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-3 py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-900 dark:hover:text-earth-100 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition-colors"
          aria-label={t('aria.accessibility.resetToDefaultSettings')}
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Presets grid/list */}
      <div
        className={
          variant === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 gap-3'
            : 'flex flex-col gap-3'
        }
        role="group"
        aria-label={t('aria.accessibility.accessibilityPresets')}
      >
        {filteredPresets.map((preset) => (
          <PresetCard
            key={preset.id}
            preset={preset}
            isActive={activePresetId === preset.id}
            onApply={() => applyPreset(preset)}
          />
        ))}
      </div>

      {filteredPresets.length === 0 && (
        <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
          No presets found matching "{searchQuery}"
        </p>
      )}

      {/* Current settings indicator */}
      {activePresetId && (
        <div
          className="mt-4 p-3 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 text-status-success-700 dark:text-status-success-300">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span className="text-sm font-medium">
              {ACCESSIBILITY_PRESETS.find((p) => p.id === activePresetId)?.name}{' '}
              preset active
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default AccessibilityPresetSelector;
