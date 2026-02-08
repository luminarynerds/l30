/**
 * Accessibility Settings Section
 *
 * Provides neurodivergent-friendly customization options with:
 * - Clear, simple language
 * - Visual previews of changes
 * - Preset profiles for quick setup
 * - Grouped settings by need type
 */
import React, { useState } from 'react'
import {
  Eye,
  Type,
  Volume2,
  VolumeX,
  Moon,
  Sun,
  Zap,
  ZapOff,
  Focus,
  Sparkles,
  Heart,
  Shield,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Loader2,
} from 'lucide-react'
import { usePreferences } from '../../contexts/PreferencesContext'
import { useUnifiedAccessibility } from '../../features/accessibility'
import { PRESETS } from '../../lib/neurodivergent-presets'
import type { SettingsPreset } from '../../types/neurodivergent-settings'
import toast from 'react-hot-toast'

interface SettingToggleProps {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
  icon?: React.ReactNode
  disabled?: boolean
}

function SettingToggle({ label, description, checked, onChange, icon, disabled }: SettingToggleProps) {
  return (
    <label className="flex items-start gap-4 p-4 rounded-xl bg-white dark:bg-lsc-brown border-2 border-transparent hover:border-lsc-orange/30 transition-colors cursor-pointer group">
      <div className="flex-shrink-0 mt-0.5">
        <div
          role="switch"
          aria-checked={checked}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              if (!disabled) onChange(!checked)
            }
          }}
          onClick={() => !disabled && onChange(!checked)}
          className={`
            relative w-12 h-7 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2
            ${checked ? 'bg-green-500' : 'bg-earth-300 dark:bg-earth-600'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          <div
            className={`
              absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-transform
              ${checked ? 'translate-x-6' : 'translate-x-1'}
            `}
          />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {icon && <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{icon}</span>}
          <span className="font-medium text-lsc-dark dark:text-lsc-cream">{label}</span>
        </div>
        <p className="mt-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed">
          {description}
        </p>
      </div>
      {checked && (
        <div className="flex-shrink-0">
          <Check className="w-5 h-5 text-green-500" aria-hidden="true" />
        </div>
      )}
    </label>
  )
}

interface SettingSliderProps {
  label: string
  description: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  icon?: React.ReactNode
}

function SettingSlider({ label, description, value, onChange, min, max, step = 1, unit = '', icon }: SettingSliderProps) {
  return (
    <div className="p-4 rounded-xl bg-white dark:bg-lsc-brown">
      <div className="flex items-center gap-2 mb-2">
        {icon && <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{icon}</span>}
        <span className="font-medium text-lsc-dark dark:text-lsc-cream">{label}</span>
        <span className="ml-auto text-sm font-mono bg-cream dark:bg-lsc-dark px-2 py-0.5 rounded">
          {value}{unit}
        </span>
      </div>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
        {description}
      </p>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 bg-earth-200 dark:bg-earth-700 rounded-lg appearance-none cursor-pointer accent-lsc-orange"
        aria-label={label}
      />
      <div className="flex justify-between text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  )
}

interface CollapsibleSectionProps {
  title: string
  description: string
  icon: React.ReactNode
  children: React.ReactNode
  defaultOpen?: boolean
}

function CollapsibleSection({ title, description, icon, children, defaultOpen = false }: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="border-2 border-sage/20 dark:border-earth-700 rounded-xl overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-4 p-4 bg-cream dark:bg-earth-800 hover:bg-sage/10 dark:hover:bg-earth-700 transition-colors text-left"
        aria-expanded={isOpen}
      >
        <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-lsc-orange/10 flex items-center justify-center text-lsc-orange">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{title}</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{description}</p>
        </div>
        <div className="flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/70">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>
      {isOpen && (
        <div className="p-4 bg-white dark:bg-earth-800 border-t border-sage/20 dark:border-earth-700 space-y-3">
          {children}
        </div>
      )}
    </div>
  )
}

const presetIcons: Record<string, React.ReactNode> = {
  minimal: <Moon className="w-5 h-5" />,
  focus: <Focus className="w-5 h-5" />,
  exploration: <Sparkles className="w-5 h-5" />,
  calm: <Heart className="w-5 h-5" />,
  'minimal-interaction': <Shield className="w-5 h-5" />,
}

export const AccessibilitySettingsSection: React.FC = () => {
  const { preferences, updatePreferences, loading } = usePreferences()
  const {
    settings,
    updateCategory,
    applyLegacyPreset,
    resetSettings,
    announceToScreenReader,
  } = useUnifiedAccessibility()
  const [saving, setSaving] = useState(false)

  const handlePreferenceChange = async (key: string, value: boolean | string) => {
    setSaving(true)
    try {
      await updatePreferences({ [key]: value })
      toast.success('Settings updated')
      announceToScreenReader(`${key} setting updated`)
    } catch {
      toast.error('Could not save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handlePresetSelect = (presetId: SettingsPreset) => {
    applyLegacyPreset(presetId)
    const presetName = PRESETS.find(p => p.id === presetId)?.name
    toast.success(`Applied "${presetName}" settings`)
    announceToScreenReader(`Applied ${presetName} preset`)
  }

  const handleReset = () => {
    resetSettings()
    toast.success('Settings reset to defaults')
    announceToScreenReader('All settings reset to defaults')
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading your settings...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header with clear purpose */}
      <div>
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Accessibility Settings
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
          Make this page work better for you. These settings help with reading, focus, and comfort.
          All changes save automatically.
        </p>
      </div>

      {/* Quick Presets - Easy one-click setup */}
      <div className="bg-gradient-to-r from-lsc-orange/5 to-sage/5 dark:from-lsc-orange/10 dark:to-sage/10 rounded-xl p-6">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
          Quick Setup
        </h3>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Choose a preset that matches how you like to browse. You can adjust individual settings after.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRESETS.filter(p => p.id !== 'custom').map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetSelect(preset.id)}
              className={`
                flex items-start gap-3 p-4 rounded-xl border-2 transition-all text-left
                ${settings.presetName === preset.id
                  ? 'border-lsc-orange bg-lsc-orange/10 dark:bg-lsc-orange/20'
                  : 'border-sage/20 dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-lsc-orange/50'
                }
              `}
              aria-pressed={settings.presetName === preset.id}
            >
              <div className={`
                flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center
                ${settings.presetName === preset.id
                  ? 'bg-lsc-orange text-white'
                  : 'bg-cream dark:bg-lsc-dark text-lsc-dark/70 dark:text-lsc-cream/70'
                }
              `}>
                {presetIcons[preset.id]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {preset.name}
                  </span>
                  {settings.presetName === preset.id && (
                    <Check className="w-4 h-4 text-lsc-orange" aria-label="Currently active" />
                  )}
                </div>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                  {preset.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Reading & Vision Settings */}
      <CollapsibleSection
        title="Reading & Vision"
        description="Text size, fonts, and visual preferences"
        icon={<Eye className="w-5 h-5" />}
        defaultOpen={true}
      >
        <SettingToggle
          label="Dyslexia-Friendly Font"
          description="Use OpenDyslexic font which is designed to be easier to read for people with dyslexia. Letters are weighted at the bottom to help anchor them."
          checked={preferences.dyslexia_font}
          onChange={(checked) => handlePreferenceChange('dyslexia_font', checked)}
          icon={<Type className="w-4 h-4" />}
          disabled={saving}
        />

        <SettingToggle
          label="High Contrast"
          description="Increase the contrast between text and background colors. This makes text easier to read, especially in bright environments."
          checked={preferences.high_contrast}
          onChange={(checked) => handlePreferenceChange('high_contrast', checked)}
          icon={<Sun className="w-4 h-4" />}
          disabled={saving}
        />

        <div className="p-4 rounded-xl bg-white dark:bg-lsc-brown">
          <div className="flex items-center gap-2 mb-3">
            <Type className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <span className="font-medium text-lsc-dark dark:text-lsc-cream">Text Size</span>
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            Choose a text size that is comfortable for you to read.
          </p>
          <div className="flex flex-wrap gap-2">
            {(['small', 'medium', 'large'] as const).map((size) => (
              <button
                key={size}
                onClick={() => handlePreferenceChange('font_size', size)}
                disabled={saving}
                className={`
                  flex-1 min-w-[80px] py-3 px-4 rounded-xl font-medium transition-colors whitespace-nowrap
                  ${preferences.font_size === size
                    ? 'bg-lsc-orange text-white'
                    : 'bg-cream dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream hover:bg-sage/20'
                  }
                  ${saving ? 'opacity-50 cursor-not-allowed' : ''}
                `}
                aria-pressed={preferences.font_size === size}
              >
                <span className={size === 'small' ? 'text-sm' : size === 'large' ? 'text-lg' : ''}>
                  {size.charAt(0).toUpperCase() + size.slice(1)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <SettingSlider
          label="Line Spacing"
          description="More space between lines can make reading easier and reduce visual crowding."
          value={settings.sensory.lineHeight}
          onChange={(value) => updateCategory('sensory', { lineHeight: value })}
          min={1.0}
          max={2.5}
          step={0.1}
          icon={<Type className="w-4 h-4" />}
        />

        <SettingSlider
          label="Letter Spacing"
          description="Add extra space between letters to make words easier to distinguish."
          value={settings.sensory.letterSpacing}
          onChange={(value) => updateCategory('sensory', { letterSpacing: value })}
          min={0}
          max={10}
          step={1}
          unit="px"
          icon={<Type className="w-4 h-4" />}
        />

        <SettingToggle
          label="Reading Ruler"
          description="Highlight the line you are reading to help you keep your place. The ruler follows your cursor or focus."
          checked={settings.sensory.readingRuler}
          onChange={(checked) => updateCategory('sensory', { readingRuler: checked })}
          icon={<Eye className="w-4 h-4" />}
        />

        <SettingToggle
          label="Bionic Reading"
          description="Bold the first few letters of each word to help guide your eyes through text more quickly."
          checked={settings.sensory.bionicReading}
          onChange={(checked) => updateCategory('sensory', { bionicReading: checked })}
          icon={<Zap className="w-4 h-4" />}
        />
      </CollapsibleSection>

      {/* Motion & Animation Settings */}
      <CollapsibleSection
        title="Motion & Animation"
        description="Control movement and animations on the page"
        icon={settings.sensory.reducedMotion ? <ZapOff className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
      >
        <SettingToggle
          label="Reduce Motion"
          description="Turn off or slow down animations and transitions. This helps if motion makes you feel uncomfortable or distracted."
          checked={preferences.reduced_motion}
          onChange={(checked) => handlePreferenceChange('reduced_motion', checked)}
          icon={<ZapOff className="w-4 h-4" />}
          disabled={saving}
        />

        <SettingToggle
          label="Stop Auto-Playing Videos"
          description="Videos will not play automatically. You decide when to start them."
          checked={!settings.sensory.autoplayVideos}
          onChange={(checked) => updateCategory('sensory', { autoplayVideos: !checked })}
          icon={<VolumeX className="w-4 h-4" />}
        />

        <SettingToggle
          label="Slow Animations"
          description="When animations are shown, they will move more slowly so they are easier to follow."
          checked={settings.processing.slowAnimations}
          onChange={(checked) => updateCategory('processing', { slowAnimations: checked })}
          icon={<Zap className="w-4 h-4" />}
        />
      </CollapsibleSection>

      {/* Focus & Concentration */}
      <CollapsibleSection
        title="Focus & Concentration"
        description="Reduce distractions and help you stay on task"
        icon={<Focus className="w-5 h-5" />}
      >
        <SettingToggle
          label="Focus Mode"
          description="Hide extra elements on the page so you can concentrate on what matters. Only the main content will be shown."
          checked={settings.focus.focusMode}
          onChange={(checked) => updateCategory('focus', { focusMode: checked })}
          icon={<Focus className="w-4 h-4" />}
        />

        <SettingToggle
          label="Distraction-Free"
          description="Hide notifications and sounds while you are browsing. You can check them when you are ready."
          checked={settings.focus.distractionFree}
          onChange={(checked) => updateCategory('focus', { distractionFree: checked })}
          icon={<VolumeX className="w-4 h-4" />}
        />

        <SettingToggle
          label="Break Reminders"
          description="Get a gentle reminder to take a break every 30 minutes. This helps prevent hyperfocus and eye strain."
          checked={settings.focus.hyperfocusProtection}
          onChange={(checked) => updateCategory('focus', { hyperfocusProtection: checked })}
          icon={<Heart className="w-4 h-4" />}
        />

        <SettingToggle
          label="One Task at a Time"
          description="Show only one action or decision at a time. This reduces overwhelm and makes it easier to complete tasks."
          checked={settings.focus.singleTask}
          onChange={(checked) => updateCategory('focus', { singleTask: checked })}
          icon={<Check className="w-4 h-4" />}
        />
      </CollapsibleSection>

      {/* Comfort & Calm */}
      <CollapsibleSection
        title="Comfort & Calm"
        description="Settings that reduce stress and anxiety"
        icon={<Heart className="w-5 h-5" />}
      >
        <SettingToggle
          label="Muted Colors"
          description="Use softer, less intense colors throughout the page. Bright colors can be overwhelming or distracting."
          checked={settings.sensory.mutedColors}
          onChange={(checked) => updateCategory('sensory', { mutedColors: checked })}
          icon={<Moon className="w-4 h-4" />}
        />

        <SettingToggle
          label="Plain Language"
          description="Use simpler words and shorter sentences. Technical terms will be explained or replaced with everyday language."
          checked={settings.processing.plainLanguage}
          onChange={(checked) => updateCategory('processing', { plainLanguage: checked })}
          icon={<Type className="w-4 h-4" />}
        />

        <SettingToggle
          label="Gentle Reminders"
          description="Use soft, encouraging language for reminders instead of urgent or alarming wording."
          checked={settings.anxiety.gentleReminders}
          onChange={(checked) => updateCategory('anxiety', { gentleReminders: checked })}
          icon={<Heart className="w-4 h-4" />}
        />

        <SettingToggle
          label="Hide Pressure Messages"
          description='Remove messages like "3 others are viewing this" that can create a sense of urgency or FOMO.'
          checked={settings.anxiety.noFOMO}
          onChange={(checked) => updateCategory('anxiety', { noFOMO: checked })}
          icon={<Shield className="w-4 h-4" />}
        />

        <SettingToggle
          label="Confirm Actions"
          description="Ask for confirmation before important actions like cancelling holds or changing settings. This prevents accidental changes."
          checked={settings.processing.confirmActions}
          onChange={(checked) => updateCategory('processing', { confirmActions: checked })}
          icon={<Check className="w-4 h-4" />}
        />

        <SettingToggle
          label="Undo Available"
          description="Show an undo option after actions so you can easily reverse changes if you change your mind."
          checked={settings.anxiety.undoEnabled}
          onChange={(checked) => updateCategory('anxiety', { undoEnabled: checked })}
          icon={<RotateCcw className="w-4 h-4" />}
        />
      </CollapsibleSection>

      {/* Sound & Feedback */}
      <CollapsibleSection
        title="Sound & Feedback"
        description="Audio and haptic feedback settings"
        icon={<Volume2 className="w-5 h-5" />}
      >
        <SettingToggle
          label="Sounds"
          description="Play sounds for notifications and feedback. Turn off if sounds are distracting or overwhelming."
          checked={settings.soundsEnabled}
          onChange={() => {/* Toggle sound setting */}}
          icon={<Volume2 className="w-4 h-4" />}
        />

        <SettingToggle
          label="Large Touch Targets"
          description="Make buttons and interactive elements bigger so they are easier to tap or click."
          checked={settings.practical.largeButtons}
          onChange={(checked) => updateCategory('practical', { largeButtons: checked })}
          icon={<Focus className="w-4 h-4" />}
        />

        <SettingToggle
          label="Keyboard Shortcuts"
          description="Enable keyboard shortcuts for common actions. Press ? to see available shortcuts."
          checked={settings.control.keyboardShortcuts}
          onChange={(checked) => updateCategory('control', { keyboardShortcuts: checked })}
          icon={<Zap className="w-4 h-4" />}
        />
      </CollapsibleSection>

      {/* Reset Section */}
      <div className="pt-6 border-t border-sage/20 dark:border-earth-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Reset All Settings</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Go back to the default settings. This cannot be undone.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-red-600 dark:text-red-400 border-2 border-red-200 dark:border-red-800 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>
        </div>
      </div>

      {/* Saving indicator */}
      {saving && (
        <div className="fixed bottom-4 right-4 flex items-center gap-2 px-4 py-2 bg-lsc-dark text-white rounded-xl shadow-lg">
          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
          <span className="text-sm">Saving...</span>
        </div>
      )}
    </div>
  )
}
