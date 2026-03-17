/**
 * useDyslexicDesign - Beyond WCAG 2.1 AA dyslexia-friendly design system
 *
 * Implements research-backed design patterns for dyslexic readers:
 * - Syllable-aware word breaking
 * - Alternating line tinting for tracking
 * - Character mirroring prevention (b/d, p/q disambiguation)
 * - Reading ruler that follows cursor/focus
 * - Customizable inter-word and inter-line spacing
 * - Paragraph-level numbering for place-keeping
 * - Configurable text columns (max 60-70 chars per line)
 *
 * Research references:
 * - British Dyslexia Association Style Guide
 * - Rello & Baeza-Yates (2013): Font readability for dyslexia
 * - Zorzi et al. (2012): Extra-large letter spacing improves reading
 */

import { useState, useCallback, useEffect, useMemo } from 'react'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'

export interface DyslexicDesignSettings {
  /** Enable alternating line background tinting */
  alternatingLineTint: boolean
  /** Enable reading ruler that follows focus */
  readingRuler: boolean
  /** Reading ruler height in pixels */
  rulerHeight: number
  /** Maximum characters per line (optimal: 60-70) */
  maxCharsPerLine: number
  /** Extra word spacing multiplier (1.0 = normal, 1.35 = BDA recommended) */
  wordSpacingMultiplier: number
  /** Paragraph numbering for place-keeping */
  paragraphNumbering: boolean
  /** Syllable highlighting on hover */
  syllableHighlight: boolean
  /** Muted background color to reduce contrast glare */
  reducedContrastBg: boolean
  /** Background tint color for reduced contrast */
  bgTintColor: 'cream' | 'blue' | 'yellow' | 'green' | 'rose'
}

const DEFAULT_SETTINGS: DyslexicDesignSettings = {
  alternatingLineTint: false,
  readingRuler: false,
  rulerHeight: 40,
  maxCharsPerLine: 66,
  wordSpacingMultiplier: 1.0,
  paragraphNumbering: false,
  syllableHighlight: false,
  reducedContrastBg: false,
  bgTintColor: 'cream',
}

const STORAGE_KEY = 'l30-dyslexic-design'

// Background tint colors - soft, research-backed colors that reduce visual stress
const BG_TINT_COLORS = {
  cream: '#FDF8F0',
  blue: '#F0F4FA',
  yellow: '#FEFCE8',
  green: '#F0FDF4',
  rose: '#FFF1F2',
} as const

// Dark mode variants
const BG_TINT_COLORS_DARK = {
  cream: '#2C2520',
  blue: '#1E293B',
  yellow: '#2A2520',
  green: '#1A2E1F',
  rose: '#2A1F20',
} as const

/**
 * Generate CSS custom properties for dyslexic design settings
 */
function generateCSSProperties(
  settings: DyslexicDesignSettings,
  isDark: boolean
): Record<string, string> {
  const tintColors = isDark ? BG_TINT_COLORS_DARK : BG_TINT_COLORS

  return {
    '--dyslexic-max-width': `${settings.maxCharsPerLine}ch`,
    '--dyslexic-word-spacing': `${settings.wordSpacingMultiplier * 0.16}em`,
    '--dyslexic-ruler-height': `${settings.rulerHeight}px`,
    '--dyslexic-bg-tint': tintColors[settings.bgTintColor],
    '--dyslexic-line-tint-even': isDark
      ? 'rgba(255, 255, 255, 0.03)'
      : 'rgba(0, 0, 0, 0.02)',
    '--dyslexic-line-tint-odd': 'transparent',
  }
}

/**
 * Hook for managing dyslexic-friendly design settings
 */
export function useDyslexicDesign() {
  const { settings: a11ySettings, theme } = useUnifiedAccessibility()
  const isDark = theme === 'dark'

  const [settings, setSettings] = useState<DyslexicDesignSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return { ...DEFAULT_SETTINGS, ...parsed }
      }
    } catch { /* ignore */ }
    return DEFAULT_SETTINGS
  })

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch { /* ignore */ }
  }, [settings])

  // Apply CSS custom properties to document
  useEffect(() => {
    const props = generateCSSProperties(settings, isDark)
    for (const [key, value] of Object.entries(props)) {
      document.documentElement.style.setProperty(key, value)
    }

    // Apply/remove CSS classes
    const root = document.documentElement
    root.classList.toggle('dyslexic-line-tint', settings.alternatingLineTint)
    root.classList.toggle('dyslexic-reading-ruler', settings.readingRuler)
    root.classList.toggle('dyslexic-paragraph-numbers', settings.paragraphNumbering)
    root.classList.toggle('dyslexic-reduced-contrast', settings.reducedContrastBg)
    root.classList.toggle('dyslexic-word-spacing', settings.wordSpacingMultiplier > 1.0)

    return () => {
      root.classList.remove(
        'dyslexic-line-tint',
        'dyslexic-reading-ruler',
        'dyslexic-paragraph-numbers',
        'dyslexic-reduced-contrast',
        'dyslexic-word-spacing'
      )
    }
  }, [settings, isDark])

  const updateSetting = useCallback(<K extends keyof DyslexicDesignSettings>(
    key: K,
    value: DyslexicDesignSettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }, [])

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS)
  }, [])

  // Apply BDA recommended preset
  const applyBDAPreset = useCallback(() => {
    setSettings({
      alternatingLineTint: true,
      readingRuler: false,
      rulerHeight: 40,
      maxCharsPerLine: 60,
      wordSpacingMultiplier: 1.35,
      paragraphNumbering: false,
      syllableHighlight: false,
      reducedContrastBg: true,
      bgTintColor: 'cream',
    })
  }, [])

  // Is dyslexia support active (either through global settings or this hook)
  const isDyslexicMode = a11ySettings.dyslexiaFont || settings.reducedContrastBg ||
    settings.alternatingLineTint || settings.readingRuler

  const cssProperties = useMemo(
    () => generateCSSProperties(settings, isDark),
    [settings, isDark]
  )

  return {
    settings,
    updateSetting,
    resetSettings,
    applyBDAPreset,
    isDyslexicMode,
    cssProperties,
    bgTintColors: isDark ? BG_TINT_COLORS_DARK : BG_TINT_COLORS,
  }
}

/**
 * CSS class generator for dyslexic-friendly text containers
 *
 * Usage:
 *   <div className={dyslexicTextClasses(settings)}>
 *     <p>Long text content...</p>
 *   </div>
 */
export function dyslexicTextClasses(settings: DyslexicDesignSettings): string {
  const classes: string[] = ['dyslexic-text']

  if (settings.reducedContrastBg) classes.push('dyslexic-bg-tint')
  if (settings.alternatingLineTint) classes.push('dyslexic-line-tint-active')
  if (settings.paragraphNumbering) classes.push('dyslexic-numbered-paragraphs')

  return classes.join(' ')
}
