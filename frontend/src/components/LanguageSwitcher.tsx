/**
 * Language Switcher Component
 * Allows users to change the interface language
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { Globe, Check, ChevronDown } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext'
import { languages, Language } from '../i18n/translations'
import { clsx } from '../utils/helpers'

// Primary languages shown by default, others in collapsible section
const PRIMARY_LANGUAGES: Language[] = ['en', 'es', 'fr']
const SECONDARY_LANGUAGES: Language[] = ['de', 'zh', 'ar', 'ru']

interface LanguageSwitcherProps {
  inline?: boolean
}

export default function LanguageSwitcher({ inline = false }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [showMoreLanguages, setShowMoreLanguages] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Handle keyboard navigation for dropdown menu
  const handleMenuKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (!isOpen) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setIsOpen(true)
      }
      return
    }

    const items = menuRef.current?.querySelectorAll('[role="menuitem"]') as NodeListOf<HTMLElement> | undefined
    if (!items?.length) return

    const currentIndex = Array.from(items).indexOf(document.activeElement as HTMLElement)

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        items[(currentIndex + 1) % items.length]!.focus()
        break
      case 'ArrowUp':
        event.preventDefault()
        items[(currentIndex - 1 + items.length) % items.length]!.focus()
        break
      case 'Home':
        event.preventDefault()
        items[0]!.focus()
        break
      case 'End':
        event.preventDefault()
        items[items.length - 1]!.focus()
        break
      case 'Escape':
        event.preventDefault()
        setIsOpen(false)
        setShowMoreLanguages(false)
        buttonRef.current?.focus()
        break
    }
  }, [isOpen])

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

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang)
    setIsOpen(false)
    setShowMoreLanguages(false)
  }

  const renderLanguageButton = (lang: Language) => {
    const langInfo = languages[lang]
    const isActive = language === lang

    return (
      <button
        key={lang}
        onClick={() => handleLanguageChange(lang)}
        className={clsx(
          'w-full px-3 py-2 text-left flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:bg-brand-accent/10',
          isActive
            ? 'bg-brand-accent/10 text-brand-accent dark:text-brand-accent-light'
            : 'text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-dark/50'
        )}
        role="menuitem"
        tabIndex={-1}
        aria-current={isActive ? 'true' : undefined}
      >
        <span className="text-2xl" aria-hidden="true">
          {langInfo.flag}
        </span>
        <div className="flex-1">
          <div className="font-medium">{langInfo.nativeName}</div>
          <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
            {langInfo.name}
          </div>
        </div>
        {isActive && (
          <Check className="w-5 h-5 text-brand-accent" aria-hidden="true" />
        )}
      </button>
    )
  }

  // Inline mode - just render the language buttons directly
  if (inline) {
    return (
      <div className="flex flex-col" role="group" aria-label={t('header.languageSelector')}>
        {PRIMARY_LANGUAGES.map((lang) => {
          const langInfo = languages[lang]
          const isActive = language === lang

          return (
            <button
              key={lang}
              onClick={() => handleLanguageChange(lang)}
              className={clsx(
                'w-full px-2 py-2 text-left flex items-center gap-3 transition-colors rounded-lg text-sm',
                isActive
                  ? 'bg-brand-accent/10 text-brand-accent dark:text-brand-accent-light'
                  : 'text-brand-dark dark:text-brand-cream hover:bg-brand-accent/10 dark:hover:bg-brand-accent/20'
              )}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className="text-lg" aria-hidden="true">
                {langInfo.flag}
              </span>
              <span className="flex-1 font-medium">{langInfo.nativeName}</span>
              {isActive && (
                <Check className="w-4 h-4 text-brand-accent" aria-hidden="true" />
              )}
            </button>
          )
        })}

        {SECONDARY_LANGUAGES.length > 0 && (
          <div className="pt-2 border-t border-brand-border dark:border-brand-dark/30">
            <button
              onClick={() => setShowMoreLanguages(!showMoreLanguages)}
              className="w-full px-2 py-2 text-left flex items-center gap-2 transition-colors rounded-lg text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-accent/10 dark:hover:bg-brand-accent/20"
              aria-expanded={showMoreLanguages}
            >
              <span className="flex-1 font-medium text-xs uppercase tracking-wider">More languages</span>
              <ChevronDown
                className={clsx('w-4 h-4 transition-transform', {
                  'rotate-180': showMoreLanguages,
                })}
                aria-hidden="true"
              />
            </button>

            {showMoreLanguages && (
              <div className="pt-2 space-y-1">
                {SECONDARY_LANGUAGES.map((lang) => {
                  const langInfo = languages[lang]
                  const isActive = language === lang

                  return (
                    <button
                      key={lang}
                      onClick={() => handleLanguageChange(lang)}
                      className={clsx(
                        'w-full px-2 py-2 text-left flex items-center gap-3 transition-colors rounded-lg text-sm',
                        isActive
                          ? 'bg-brand-accent/10 text-brand-accent dark:text-brand-accent-light'
                          : 'text-brand-dark dark:text-brand-cream hover:bg-brand-accent/10 dark:hover:bg-brand-accent/20'
                      )}
                      aria-current={isActive ? 'true' : undefined}
                    >
                      <span className="text-lg" aria-hidden="true">
                        {langInfo.flag}
                      </span>
                      <span className="flex-1 font-medium">{langInfo.nativeName}</span>
                      {isActive && (
                        <Check className="w-4 h-4 text-brand-accent" aria-hidden="true" />
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div ref={dropdownRef} className="relative" onKeyDown={handleMenuKeyDown}>
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-xl hover:bg-[#F5F5F0] dark:bg-earth-800/20 dark:hover:bg-earth-800/40 text-[#4D4D4A] dark:text-[#A8A8A2] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A86060]"
        aria-label={t('header.languageSelector')}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <Globe className="w-5 h-5" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className="absolute right-0 mt-2 w-64 bg-white dark:bg-brand-dark rounded-xl shadow-lg border border-brand-border dark:border-brand-dark/30 py-2 z-50"
          role="menu"
          aria-label={t('header.languageSelector')}
        >
          <div className="px-3 py-2 text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
            {t('accessibility.language')}
          </div>

          {PRIMARY_LANGUAGES.map((lang) => renderLanguageButton(lang))}

          {SECONDARY_LANGUAGES.length > 0 && (
            <>
              <div className="my-1 border-t border-brand-border dark:border-brand-dark/30" />

              <button
                onClick={() => setShowMoreLanguages(!showMoreLanguages)}
                className="w-full px-3 py-2 text-left flex items-center gap-3 transition-colors text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-dark/50 focus-visible:outline-none focus-visible:bg-brand-accent/10"
                role="menuitem"
                tabIndex={-1}
                aria-expanded={showMoreLanguages}
              >
                <span className="text-lg">+</span>
                <span className="flex-1 font-medium">{showMoreLanguages ? 'Hide more' : 'More languages'}</span>
                <ChevronDown
                  className={clsx('w-4 h-4 transition-transform', {
                    'rotate-180': showMoreLanguages,
                  })}
                  aria-hidden="true"
                />
              </button>

              {showMoreLanguages && (
                <>
                  {SECONDARY_LANGUAGES.map((lang) => renderLanguageButton(lang))}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
