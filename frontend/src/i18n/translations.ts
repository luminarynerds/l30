/**
 * Translation system with ICU message format support
 */

import enTranslations from './translations/en.json'
import esTranslations from './translations/es.json'
import frTranslations from './translations/fr.json'
import deTranslations from './translations/de.json'
import zhTranslations from './translations/zh.json'
import arTranslations from './translations/ar.json'
import ruTranslations from './translations/ru.json'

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

const translations: Record<Language, TranslationObject> = {
  en: enTranslations,
  es: esTranslations,
  fr: frTranslations,
  de: deTranslations,
  zh: zhTranslations,
  ar: arTranslations,
  ru: ruTranslations,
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
    console.warn(`Translation missing for key: ${key} (language: ${language})`)
    return key
  }

  // If value is not a string, return the key
  if (typeof value !== 'string') {
    console.warn(`Translation value is not a string for key: ${key}`)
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
