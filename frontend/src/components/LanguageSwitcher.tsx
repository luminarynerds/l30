/**
 * Language Switcher Component
 * Allows users to change the interface language
 */

import { useState, useRef, useEffect } from 'react'
import { Globe, Check } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext'
import { languages, Language } from '../i18n/translations'
import { clsx } from '../utils/helpers'

interface LanguageSwitcherProps {
  inline?: boolean
}

export default function LanguageSwitcher({ inline = false }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Close on escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen])

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang)
    setIsOpen(false)
  }

  const currentLanguage = languages[language]

  // Inline mode - just render the language buttons directly
  if (inline) {
    return (
      <div className="flex flex-col" role="group" aria-label={t('header.languageSelector')}>
        {(Object.keys(languages) as Language[]).map((lang) => {
          const langInfo = languages[lang]
          const isActive = language === lang

          return (
            <button
              key={lang}
              onClick={() => handleLanguageChange(lang)}
              className={clsx(
                'w-full px-2 py-2 text-left flex items-center gap-3 transition-colors rounded-lg text-sm',
                isActive
                  ? 'bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light'
                  : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20'
              )}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className="text-lg" aria-hidden="true">
                {langInfo.flag}
              </span>
              <span className="flex-1 font-medium">{langInfo.nativeName}</span>
              {isActive && (
                <Check className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-2xl bg-lsc-brown/80 hover:bg-lsc-brown text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-cream"
        aria-label={t('header.languageSelector')}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Globe className="w-5 h-5" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-64 bg-white dark:bg-lsc-dark rounded-2xl shadow-2xl border border-lsc-border dark:border-lsc-dark/30 py-2 z-50"
          role="menu"
          aria-label={t('header.languageSelector')}
        >
          <div className="px-3 py-2 text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wider">
            {t('accessibility.language')}
          </div>
          {(Object.keys(languages) as Language[]).map((lang) => {
            const langInfo = languages[lang]
            const isActive = language === lang

            return (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                className={clsx(
                  'w-full px-3 py-2 text-left flex items-center gap-3 transition-colors',
                  isActive
                    ? 'bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light'
                    : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-dark/50'
                )}
                role="menuitem"
                aria-current={isActive ? 'true' : undefined}
              >
                <span className="text-2xl" aria-hidden="true">
                  {langInfo.flag}
                </span>
                <div className="flex-1">
                  <div className="font-medium">{langInfo.nativeName}</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                    {langInfo.name}
                  </div>
                </div>
                {isActive && (
                  <Check className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
