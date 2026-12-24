/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { setCanonicalHref } from '@/utils/headLinks'

export default function ScrollToTop(): null {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    // Staff/admin routes use an overflow-auto container instead of window scroll
    const main = document.getElementById('main-content')
    if (main) main.scrollTop = 0

    // Keep <link rel="canonical"> and og:url synced to the current route. The
    // static shell ships no canonical (a fixed one made every route claim to be
    // the homepage); crawlers on the nginx bot allowlist get a server-injected
    // canonical, and everyone else gets this one. Pages that set a more specific
    // canonical via usePageMeta run their effect after this one, so their
    // value wins for the page's lifetime.
    const href = window.location.origin + (pathname === '/' ? '/' : pathname.replace(/\/+$/, ''))
    setCanonicalHref(href)
    const ogUrl = document.querySelector('meta[property="og:url"]')
    if (ogUrl) ogUrl.setAttribute('content', href)
  }, [pathname])

  return null
}
