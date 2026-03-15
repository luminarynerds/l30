import * as Sentry from "@sentry/browser"
/**
 * Translation system with ICU message format support
 *
 * Performance: Only English is bundled in the main chunk (~386 KB raw).
 * Other languages (~870 KB combined) are lazy-loaded on demand via
 * dynamic import() when the user switches language.
 */

import enTranslations from './translations/en.json'

export type Language = 'en' | 'es' | 'fr' | 'de' | 'zh' | 'ar' | 'ru'

interface LanguageInfo {
  name: string
  nativeName: string
  flag?: string
  rtl?: boolean
}

export const languages: Record<Language, LanguageInfo> = {
  en: { name: 'English', nativeName: 'English', flag: '🇺🇸', rtl: false },
  es: { name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', rtl: false },
  fr: { name: 'French', nativeName: 'Français', flag: '🇫🇷', rtl: false },
  de: { name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', rtl: false },
  zh: { name: 'Chinese', nativeName: '中文', flag: '🇨🇳', rtl: false },
  ar: { name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', rtl: true },
  ru: { name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', rtl: false },
}

export const LANGUAGES = languages

// Translation storage
type TranslationObject = Record<string, unknown>

// Only English is eagerly loaded; other languages loaded on demand
const translations: Record<Language, TranslationObject> = {
  en: enTranslations,
  es: {},
  fr: {},
  de: {},
  zh: {},
  ar: {},
  ru: {},
}

// Track which languages have been loaded
const loadedLanguages = new Set<Language>(['en'])

// Dynamic import loaders for each non-English language
const languageLoaders: Record<string, () => Promise<{ default: TranslationObject }>> = {
  es: () => import('./translations/es.json'),
  fr: () => import('./translations/fr.json'),
  de: () => import('./translations/de.json'),
  zh: () => import('./translations/zh.json'),
  ar: () => import('./translations/ar.json'),
  ru: () => import('./translations/ru.json'),
}

/**
 * Load a language's translations on demand.
 * Returns immediately if already loaded. Safe to call multiple times.
 */
export async function loadLanguage(lang: Language): Promise<void> {
  if (loadedLanguages.has(lang)) return

  const loader = languageLoaders[lang]
  if (!loader) return

  try {
    const mod = await loader()
    translations[lang] = mod.default
    loadedLanguages.add(lang)
  } catch (err) {
    Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
    // Fallback to English silently -- getTranslation already handles this
  }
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
  return path.split('.').reduce((current: any, key) => current?.[key], obj)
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
    message = message.split("{" + key + "}").join(String(value))
  })

  return message
}

/**
 * Get translation for a key
 * @param key - Translation key in dot notation (e.g., 'common.save')
 * @param lang - Language code
 * @param params - Optional parameters for ICU message format
 * @returns Translated string or key if not found
 */
export function getTranslation(
  key: string,
  lang: string = 'en',
  params?: Record<string, unknown>
): string {
  const language = lang as Language

  // Get translations for language, fallback to English
  const langTranslations = translations[language] || translations.en

  // Get the translation value
  let value = getNestedValue(langTranslations, key)

  // Fallback to English if not found
  if (value === undefined && language !== 'en') {
    value = getNestedValue(translations.en, key)
  }

  // If still not found, return the key
  if (value === undefined) {
    Sentry.captureMessage(`Translation missing for key: ${key} (language: ${language})`, 'warning')
    return key
  }

  // If value is not a string, return the key
  if (typeof value !== 'string') {
    Sentry.captureMessage(`Translation value is not a string for key: ${key}`, 'warning')
    return key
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
  return translations[lang] || translations.en
}

/**
 * Check if a language is RTL
 */
export function isRTL(lang: Language): boolean {
  return languages[lang]?.rtl || false
}

export default {
  languages,
  getTranslation,
  createTranslator,
  getLanguageTranslations,
  isRTL,
}
