/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Set <link rel="canonical">, creating it if needed. The static shell ships
 * without one: a fixed href there told every non-JS crawler that each route
 * was a copy of the homepage.
 */
export function setCanonicalHref(href: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}
