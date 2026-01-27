/**
 * i18n Context for React components
 * Provides translation functionality throughout the app
 */

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { Language, getTranslation, isRTL } from './translations'

interface I18nContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string, params?: Record<string, any>) => string
  isRTL: boolean
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

const STORAGE_KEY = 'lsc-language-preference'

/**
 * Get the initial language from localStorage or browser settings
 */
function getInitialLanguage(): Language {
  // Check localStorage first
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && isValidLanguage(stored)) {
      return stored as Language
    }

    // Check browser language
    const browserLang = navigator.language.split('-')[0]
    if (isValidLanguage(browserLang)) {
      return browserLang as Language
    }
  }

  return 'en'
}

function isValidLanguage(lang: string): boolean {
  return ['en', 'es', 'fr', 'de', 'zh', 'ar', 'ru'].includes(lang)
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage)
  const [rtl, setRtl] = useState<boolean>(isRTL(getInitialLanguage()))

  const setLanguage = useCallback((lang: Language) => {
    console.log('[LSC i18n] Switching language to:', lang)
    setLanguageState(lang)
    setRtl(isRTL(lang))

    // Save to localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, lang)
      console.log('[LSC i18n] Saved to localStorage:', lang)
    }

    // Update document properties
    document.documentElement.lang = lang
    document.documentElement.dir = isRTL(lang) ? 'rtl' : 'ltr'
    console.log('[LSC i18n] Language switched successfully to:', lang)
  }, [])  // Empty deps is fine - we use setLanguageState which is stable

  // Translation function
  const t = useCallback(
    (key: string, params?: Record<string, any>) => {
      const translation = getTranslation(key, language, params)
      // Debug log for first translation call after language change
      if (key === 'navigation.home') {
        console.log('[LSC i18n] t() called for navigation.home, current language:', language, 'result:', translation)
      }
      return translation
    },
    [language]
  )

  // Log whenever language state changes
  useEffect(() => {
    console.log('[LSC i18n] Language state changed to:', language)
  }, [language])

  // Set initial document properties
  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = rtl ? 'rtl' : 'ltr'
  }, [language, rtl])

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, isRTL: rtl }}>
      {children}
    </I18nContext.Provider>
  )
}

/**
 * Hook to use translations in components
 * @returns Translation context with language, setLanguage, and t function
 */
export function useTranslation() {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useTranslation must be used within I18nProvider')
  }
  return context
}

/**
 * Hook to get current language only (for components that don't need translation)
 */
export function useLanguage() {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useLanguage must be used within I18nProvider')
  }
  return { language: context.language, setLanguage: context.setLanguage, isRTL: context.isRTL }
}
