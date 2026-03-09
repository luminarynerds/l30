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
type TranslationObject = Record<string, any>

const translations: Record<Language, TranslationObject> = {
  en: enTranslations as TranslationObject,
  es: esTranslations as TranslationObject,
  fr: frTranslations as TranslationObject,
  de: deTranslations as TranslationObject,
  zh: zhTranslations as TranslationObject,
  ar: arTranslations as TranslationObject,
  ru: ruTranslations as TranslationObject,
}

/**
 * Get a nested value from an object using dot notation
 */
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj)
}

/**
 * Simple ICU message format parser for plurals and variables
 */
function parseICUMessage(message: string, params: Record<string, any> = {}): string {
  // Handle variable interpolation: {name}, {count}
  let result = message.replace(/\{(\w+)\}/g, (match, key) => {
    return String(params[key] ?? match)
  })

  // Handle plurals: {count, plural, =0 {no items} other {# items}}
  result = result.replace(/\{(\w+),\s*plural,\s*(.+?)\}/g, (match, key, cases) => {
    const count = params[key]
    if (count === undefined) return match

    // Simple plural parsing - split by closing braces followed by space or another case
    const casePatterns = cases.match(/=\d+\s*\{[^}]*\}|one\s*\{[^}]*\}|other\s*\{[^}]*\}/g) || []

    for (const pattern of casePatterns) {
      const exactMatch = pattern.match(/^=(\d+)\s*\{(.+)\}$/)
      if (exactMatch && parseInt(exactMatch[1]) === count) {
        return exactMatch[2].replace(/#/g, String(count))
      }
    }

    // Fallback to 'other' case
    const otherMatch = cases.match(/other\s*\{([^}]*)\}/)
    if (otherMatch) {
      return otherMatch[1].replace(/#/g, String(count))
    }

    return match
  })

  return result
}

/**
 * Get a translation for a key, with optional parameters
 */
export function getTranslation(
  key: string,
  lang: Language = 'en',
  params: Record<string, any> = {}
): string {
  const translationObj = translations[lang]
  if (!translationObj) return key

  const value = getNestedValue(translationObj, key)
  if (value === undefined || value === null) {
    // Fallback to English
    const enValue = getNestedValue(translations.en, key)
    if (enValue === undefined || enValue === null) return key
    return parseICUMessage(String(enValue), params)
  }

  return parseICUMessage(String(value), params)
}
