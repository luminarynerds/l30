/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import * as Sentry from "@/lib/sentry-lazy"
import App from './App'
import './index.css'
import { getInitialLanguage, loadLanguage } from './i18n/translations'

if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE || 'development',
    tracesSampleRate: import.meta.env.MODE === 'production' ? 0.1 : 1.0,
  })
}

// Auto-recover from stale dynamic-import chunks after a deploy. The user's
// open tab still references the old chunk hashes (e.g. LoginPage-XYZ.js)
// which are gone from the server. Reload once per session — if the chunk
// is still missing after the reload, the SDK captures it instead of looping.
// See: https://luminary-nerds.sentry.io/issues/L30-LIBRARY-2K
const VITE_PRELOAD_RELOAD_FLAG = '__l30_vite_preload_reload__'
window.addEventListener('vite:preloadError', (event) => {
  const e = event as Event & { payload?: unknown }
  if (sessionStorage.getItem(VITE_PRELOAD_RELOAD_FLAG) === '1') {
    Sentry.captureException(e.payload ?? new Error('vite preloadError after reload'), {
      tags: { trap: 'vite_preload_after_reload' },
    })
    return
  }
  sessionStorage.setItem(VITE_PRELOAD_RELOAD_FLAG, '1')
  window.location.reload()
})

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element not found')
}

// Await the initial locale before mounting so the index.html skeleton
// stays visible during the brief fetch instead of a blank flicker.
// English is always loaded (used as fallback for missing keys in other locales).
const initialLang = getInitialLanguage()
const loaders = initialLang === 'en'
  ? [loadLanguage('en')]
  : [loadLanguage('en'), loadLanguage(initialLang)]

void Promise.all(loaders).finally(() => {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
})
