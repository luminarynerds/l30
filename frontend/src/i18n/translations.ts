/**
 * Translations stub - Expanded to match accessibility feature
 */

export type Language = 'en' | 'es' | 'fr' | 'de' | 'zh' | 'ar' | 'ru'

interface LanguageInfo {
  name: string
  nativeName: string
  flag?: string
}

export const languages: Record<Language, LanguageInfo> = {
  en: { name: 'English', nativeName: 'English', flag: '🇺🇸' },
  es: { name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  fr: { name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  de: { name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  zh: { name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
  ar: { name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  ru: { name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
}

export const LANGUAGES = languages

export function getTranslation(key: string, _lang: string = 'en'): string {
  return key
}
