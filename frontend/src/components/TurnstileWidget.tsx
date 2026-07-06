/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Cloudflare Turnstile widget — vanilla integration, no npm dependency.
 * Loads the Turnstile script once globally, renders the widget into its mount
 * point, and calls onVerify with the token when verification succeeds (or with
 * an empty string when the widget expires / errors out).
 *
 * Requires VITE_TURNSTILE_SITE_KEY at build time. When the site key is empty
 * OR the literal "disabled" (a self-host escape hatch, since Docker's
 * empty-build-arg falls back to the baked default so "empty" can't be passed
 * that way), the widget short-circuits and immediately calls
 * onVerify("dev-bypass") so submission still succeeds against a backend running
 * with TURNSTILE_DISABLED=true.
 */
import { useEffect, useRef } from 'react'

const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js'

declare global {
  interface Window {
    turnstile?: {
      render: (
        target: HTMLElement,
        opts: {
          sitekey: string
          callback?: (token: string) => void
          'expired-callback'?: () => void
          'error-callback'?: () => void
          theme?: 'light' | 'dark' | 'auto'
          size?: 'normal' | 'compact'
          appearance?: 'always' | 'execute' | 'interaction-only'
        }
      ) => string
      remove: (widgetId: string) => void
      reset: (widgetId?: string) => void
    }
  }
}

function ensureScriptLoaded(): void {
  if (typeof document === 'undefined') return
  if (document.querySelector(`script[src="${TURNSTILE_SCRIPT_URL}"]`)) return
  const script = document.createElement('script')
  script.src = TURNSTILE_SCRIPT_URL
  script.async = true
  script.defer = true
  document.head.appendChild(script)
}

interface Props {
  onVerify: (token: string) => void
  theme?: 'light' | 'dark' | 'auto'
  className?: string
  appearance?: 'always' | 'interaction-only'
}

export function TurnstileWidget({ onVerify, theme = 'auto', className = '', appearance = 'interaction-only' }: Props): JSX.Element {
  const mountRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const onVerifyRef = useRef(onVerify)
  onVerifyRef.current = onVerify // eslint-disable-line react-hooks/refs

  useEffect(() => {
    const rawKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || ''
    const siteKey = rawKey.toLowerCase() === 'disabled' ? '' : rawKey
    if (!siteKey) {
      onVerifyRef.current('dev-bypass')
      return
    }

    ensureScriptLoaded()

    let cancelled = false
    const tryRender = () => {
      if (cancelled) return
      if (!mountRef.current) return
      if (widgetIdRef.current !== null) return
      const ts = window.turnstile
      if (!ts) {
        window.setTimeout(tryRender, 100)
        return
      }
      widgetIdRef.current = ts.render(mountRef.current, {
        sitekey: siteKey,
        theme,
        appearance,
        callback: (token) => onVerifyRef.current(token),
        'expired-callback': () => onVerifyRef.current(''),
        'error-callback': () => onVerifyRef.current(''),
      })
    }
    tryRender()

    return () => {
      cancelled = true
      const ts = window.turnstile
      if (widgetIdRef.current && ts) {
        ts.remove(widgetIdRef.current)
      }
      widgetIdRef.current = null
    }
  }, [theme, appearance])

  return <div ref={mountRef} className={className} />
}
