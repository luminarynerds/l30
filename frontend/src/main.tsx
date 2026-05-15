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
