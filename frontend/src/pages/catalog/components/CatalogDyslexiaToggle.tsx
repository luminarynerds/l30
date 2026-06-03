/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { useTranslation } from '@/i18n/I18nContext'

const STORAGE_KEY = 'catalog-dyslexia-mode'
const ROOT_ATTR = 'data-dyslexia-mode'

function readInitial(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function CatalogDyslexiaToggle(): JSX.Element {
  const { t } = useTranslation()
  const [on, setOn] = useState<boolean>(readInitial)

  useEffect(() => {
    try {
      // CSS (styles/dyslexia-friendly.css) matches [data-dyslexia-mode="true"];
      // set the literal "true" when on and remove the attribute when off.
      if (on) {
        document.documentElement.setAttribute(ROOT_ATTR, 'true')
      } else {
        document.documentElement.removeAttribute(ROOT_ATTR)
      }
    } catch {
      // noop in non-DOM env
    }
    return () => {
      try {
        document.documentElement.removeAttribute(ROOT_ATTR)
      } catch {
        // noop
      }
    }
  }, [on])

  const onClick = () => {
    setOn((prev) => {
      const next = !prev
      try { localStorage.setItem(STORAGE_KEY, String(next)) } catch {}
      return next
    })
  }

  const label = t('catalog.dyslexiaMode.toggle', 'Dyslexia-friendly text')
  const announce = on
    ? t('catalog.dyslexiaMode.announceOn', 'Dyslexia-friendly text on')
    : t('catalog.dyslexiaMode.announceOff', 'Dyslexia-friendly text off')

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        className={[
          'min-h-[44px] px-3 py-2 text-sm rounded-full border-2 transition-colors',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose',
          on
            ? 'bg-lsc-rose/15 border-lsc-rose text-lsc-dark dark:text-lsc-cream font-semibold'
            : 'bg-lsc-white dark:bg-earth-800 border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:border-lsc-rose/60',
        ].join(' ')}
      >
        {label}
      </button>
      <span role="status" aria-live="polite" className="sr-only">{announce}</span>
    </>
  )
}
