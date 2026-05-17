/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * Translation system with ICU message format support.
 *
 * All language packs (including English ~598 KB raw) are dynamically
 * imported via loadLanguage(). main.tsx awaits the initial language
 * before mounting React, so the index.html skeleton stays visible
 * during the brief locale fetch instead of a blank flicker.
 */

export type Language = 'en' | 'es' | 'fr' | 'de' | 'zh' | 'ar' | 'ru'

const VALID_LANGUAGES: readonly Language[] = ['en', 'es', 'fr', 'de', 'zh', 'ar', 'ru']

export function isValidLanguage(lang: string): lang is Language {
  return (VALID_LANGUAGES as readonly string[]).includes(lang)
}

const STORAGE_KEY = 'lsc-language-preference'

export function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored && isValidLanguage(stored)) return stored
  const browserLang = navigator.language.split('-')[0] ?? ''
  if (isValidLanguage(browserLang)) return browserLang
  return 'en'
}

interface LanguageInfo {
  name: string
  nativeName: string
  flag?: string
  rtl?: boolean
}

export const languages: Record<Language, LanguageInfo> = {
  en: { name: 'English', nativeName: 'English', flag: '🇺🇸', rtl: false },
  es: { name: 'Spanish', nativeName: 'Español', flag: '🇲🇽', rtl: false },
  fr: { name: 'French', nativeName: 'Français', flag: '🇫🇷', rtl: false },
  de: { name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', rtl: false },
  zh: { name: 'Chinese', nativeName: '中文', flag: '🇨🇳', rtl: false },
  ar: { name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', rtl: true },
  ru: { name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', rtl: false },
}

export const LANGUAGES = languages

// Translation storage
type TranslationObject = Record<string, unknown>

const translations: Partial<Record<Language, TranslationObject>> = {}

const loadedLanguages = new Set<Language>()
const inflight = new Map<Language, Promise<void>>()

/**
 * Load a language's translations on demand.
 * Returns immediately if already loaded. Concurrent calls for the same
 * language share a single in-flight promise. Safe to call multiple times.
 */
export async function loadLanguage(lang: Language): Promise<void> {
  if (loadedLanguages.has(lang)) return
  const existing = inflight.get(lang)
  if (existing) return existing

  const p = (async () => {
    try {
      let mod: { default: TranslationObject }
      switch (lang) {
        case 'en':
          mod = await import('./translations/en.json')
          break
        case 'es':
          mod = await import('./translations/es.json')
          break
        case 'fr':
          mod = await import('./translations/fr.json')
          break
        case 'de':
          mod = await import('./translations/de.json')
          break
        case 'zh':
          mod = await import('./translations/zh.json')
          break
        case 'ar':
          mod = await import('./translations/ar.json')
          break
        case 'ru':
          mod = await import('./translations/ru.json')
          break
        default:
          return
      }
      translations[lang] = mod.default
      loadedLanguages.add(lang)
    } catch (err) {
      Sentry.captureException(err)
    } finally {
      inflight.delete(lang)
    }
  })()
  inflight.set(lang, p)
  return p
}

/**
 * Check if a language's translations are loaded
 */
export function isLanguageLoaded(lang: Language): boolean {
  return loadedLanguages.has(lang)
}

/**
 * Get a nested value from an object using dot notation
 */
function getNestedValue(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => (current as Record<string, unknown> | undefined)?.[key], obj)
}

/**
 * Simple ICU message format parser for plurals and variables
 * Supports:
 * - Variables: {name}, {count}
 * - Plurals: {count, plural, =0 {no items} =1 {1 item} other {# items}}
 */
function parseICUMessage(message: string, params: Record<string, unknown> = {}): string {
  // Handle plurals with improved regex that properly handles nested content
  const pluralRegex = /\{(\w+),\s*plural,\s*(.+)\}/
  const pluralMatch = pluralRegex.exec(message)

  if (pluralMatch) {
    const [fullMatch, variable, cases] = pluralMatch
    if (!variable || !cases) return message
    const count = params[variable!]

    if (count != null) {
      // Parse plural cases with better brace matching
      const parsedCases: Array<{ type: 'exact' | 'keyword', value: string | number, text: string }> = []
      let i = 0

      while (i < cases.length) {
        // Skip whitespace
        while (i < cases.length && /\s/.test(cases[i] as string)) i++
        if (i >= cases.length) break

        // Parse case selector (=0, =1, one, other, etc.)
        let selector = ''
        if (cases[i] === '=') {
          // Exact match like =0 or =1
          i++
          while (i < cases.length && /\d/.test(cases[i] as string)) {
            selector += cases[i]
            i++
          }
          parsedCases.push({ type: 'exact', value: parseInt(selector), text: '' })
        } else {
          // Keyword like 'one', 'other', etc.
          while (i < cases.length && /\w/.test(cases[i] as string)) {
            selector += cases[i]
            i++
          }
          parsedCases.push({ type: 'keyword', value: selector, text: '' })
        }

        // Skip whitespace before opening brace
        while (i < cases.length && /\s/.test(cases[i] as string)) i++

        // Find the matching closing brace for this case
        if (i < cases.length && cases[i] === '{') {
          i++ // Skip opening brace
          let braceCount = 1
          let caseText = ''

          while (i < cases.length && braceCount > 0) {
            if (cases[i] === '{') {
              braceCount++
              caseText += cases[i]
            } else if (cases[i] === '}') {
              braceCount--
              if (braceCount > 0) caseText += cases[i]
            } else {
              caseText += cases[i]
            }
            i++
          }

          const lastCase = parsedCases[parsedCases.length - 1]
          if (lastCase) {
            lastCase.text = caseText.trim()
          }
        }
      }

      // Find matching case
      let result = ''
      for (const { type, value, text } of parsedCases) {
        if (type === 'exact' && value === count) {
          result = text.replace(/#/g, count.toString())
          break
        } else if (type === 'keyword' && value === 'other') {
          result = text.replace(/#/g, count.toString())
          // Don't break - keep looking for exact matches
        }
      }

      if (result) {
        message = message.replace(fullMatch, result)
      }
    }
  }

  // Handle simple variables
  Object.entries(params).forEach(([key, value]) => {
    message = message.split("{{" + key + "}}").join(String(value)).split("{" + key + "}").join(String(value))
  })

  return message
}

/**
 * Get translation for a key
 *
 * Contract: Sentry warns ONLY when a user actually sees broken text. When a
 * defaultValue is provided and the key is missing, the caller has signalled
 * the miss is tolerable and the user is shielded — no warning. When no
 * defaultValue is provided and the key is missing, the raw dotted-path leaks
 * to the UI and Sentry warns so the gap can be fixed.
 */
export function getTranslation(
  key: string,
  lang: string = 'en',
  params?: Record<string, unknown>,
  defaultValue?: string,
): string {
  const language = lang as Language

  // Get translations for language, fallback to English
  const langTranslations = translations[language] || translations.en

  // Pre-mount window: language not loaded yet. main.tsx awaits loadLanguage()
  // before mounting React, so this only fires from non-render paths called
  // too early. Use defaultValue if provided rather than leaking the raw key.
  if (!langTranslations) return defaultValue ?? key

  // Get the translation value
  let value = getNestedValue(langTranslations, key)

  // Fallback to English if not found
  if (value === undefined && language !== 'en' && translations.en) {
    value = getNestedValue(translations.en, key)
  }

  // If still not found: defaultValue if caller provided one (silent), else
  // leak the key and warn so the missing translation gets noticed.
  if (value === undefined) {
    if (defaultValue === undefined) {
      Sentry.captureMessage(`Translation missing for key: ${key} (language: ${language})`, 'warning')
    }
    return defaultValue ?? key
  }

  // Value present but not a string — schema bug, always warn.
  if (typeof value !== 'string') {
    Sentry.captureMessage(`Translation value is not a string for key: ${key}`, 'warning')
    return defaultValue ?? key
  }

  // Parse ICU message format if params provided
  if (params) {
    return parseICUMessage(value, params)
  }

  return value
}

/**
 * Create a translation function bound to a specific language
 */
export function createTranslator(lang: Language) {
  return (key: string, params?: Record<string, unknown>) => getTranslation(key, lang, params)
}

/**
 * Get all translations for a language
 */
export function getLanguageTranslations(lang: Language): TranslationObject {
  return translations[lang] || translations.en || {}
}

/**
 * Check if a language is RTL
 */
export function isRTL(lang: Language): boolean {
  return languages[lang]?.rtl || false
}

// Module-level current language, updated by I18nProvider via setCurrentLanguage()
let currentLanguage: Language = 'en'

/**
 * Set the current language (called by I18nProvider on language change)
 */
export function setCurrentLanguage(lang: Language): void {
  currentLanguage = lang
}

/**
 * Standalone translation function that uses the current language.
 * Can be imported directly without needing the useTranslation hook.
 * Note: Does not trigger re-renders — use useTranslation() in components
 * where language-change reactivity is needed for rendered text.
 * Safe for toasts, ARIA labels, and event handlers.
 *
 * Second arg may be either an ICU params object or a defaultValue string;
 * the string form mirrors the context t() in I18nContext.
 */
export function t(
  key: string,
  paramsOrFallback?: Record<string, unknown> | string,
): string {
  if (typeof paramsOrFallback === 'string') {
    return getTranslation(key, currentLanguage, undefined, paramsOrFallback)
  }
  return getTranslation(key, currentLanguage, paramsOrFallback)
}

export default {
  languages,
  getTranslation,
  createTranslator,
  getLanguageTranslations,
  isRTL,
  t,
}
