/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Keep a page out of search indexes while it is shown. The SPA answers every
 * path with HTTP 200, so the not-found page uses this to avoid being indexed
 * (and to stop naming itself canonical). Re-runs on path change because the
 * catch-all route stays mounted between two missing paths.
 */
export function useNoIndex(): void {
  const { pathname } = useLocation()

  useEffect(() => {
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const created = !robots
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.appendChild(robots)
    }
    const previous = robots.getAttribute('content')
    robots.setAttribute('content', 'noindex, follow')

    const canonical = document.querySelector('link[rel="canonical"]')
    canonical?.remove()

    return () => {
      if (created) robots?.remove()
      else if (previous !== null) robots?.setAttribute('content', previous)
      if (canonical) document.head.appendChild(canonical)
    }
  }, [pathname])
}
