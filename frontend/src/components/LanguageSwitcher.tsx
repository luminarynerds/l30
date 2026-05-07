/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Language Switcher Component
 * Allows users to change the interface language
 */

import { useState, useRef, useEffect } from 'react'
import { Globe } from 'lucide-react'
import { languages, type Language } from '../i18n/translations'
import { useTranslation} from '../i18n/I18nContext'
import { clsx } from '../utils/helpers'
import { t } from '@/i18n'

const LANGUAGE_LIST = Object.entries(languages) as [Language, typeof languages[Language]][]

interface LanguageSwitcherProps {
  inline?: boolean
}

export default function LanguageSwitcher({ inline = false }: LanguageSwitcherProps) {
  const { language, setLanguage } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  // Inline mode: render buttons directly (used in mobile menu)
  if (inline) {
    return (
      <div className="flex flex-wrap gap-2">
        {LANGUAGE_LIST.map(([code, info]) => (
          <button
            key={code}
            onClick={() => setLanguage(code)}
            className={clsx(
              'px-3 py-2 min-h-[44px] rounded-lg text-sm font-medium transition-colors touch-manipulation',
              code === language
                ? 'bg-lsc-orange/10 text-lsc-orange border border-lsc-orange/30'
                : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10'
            )}
            aria-pressed={code === language}
          >
            {info.flag && <span className="mr-1.5">{info.flag}</span>}
            {info.nativeName}
          </button>
        ))}
      </div>
    )
  }

  // Desktop: compact dropdown
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2 py-2 rounded-lg text-sm text-[#4D4D4A] dark:text-[#A8A8A2] hover:bg-[#F5F5F0] dark:hover:bg-earth-800/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t('aria.languageSwitcher.changeLanguage')}
      >
        <Globe className="w-4 h-4" aria-hidden="true" />
        <span className="hidden xl:inline uppercase font-medium">{language}</span>
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-1 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 py-1 min-w-[160px] z-50"
          role="listbox"
          aria-label={t('aria.languageSwitcher.selectLanguage')}
        >
          {LANGUAGE_LIST.map(([code, info]) => (
            <button
              key={code}
              onClick={() => {
                setLanguage(code)
                setOpen(false)
              }}
              role="option"
              aria-selected={code === language}
              className={clsx(
                'w-full flex items-center gap-2.5 px-3 py-2.5 text-sm transition-colors text-left',
                code === language
                  ? 'bg-lsc-orange/10 text-lsc-orange font-medium'
                  : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-50 dark:hover:bg-earth-700/50'
              )}
            >
              {info.flag && <span>{info.flag}</span>}
              <span>{info.nativeName}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
