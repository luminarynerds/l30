/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Absolute site origin for canonical links, og:url and JSON-LD.
 *
 * Branding stores the domain as an admin typed it, with or without a scheme
 * ("l30.org" or "https://l30.org"). A bare host written into an href is a
 * relative URL, so the browser resolves it against the current page
 * (/blog -> https://l30.org/l30.org/blog).
 */
export function siteOrigin(domain: string | null | undefined): string {
  const raw = (domain ?? '').trim().replace(/\/+$/, '')
  if (!raw) return typeof window === 'undefined' ? '' : window.location.origin
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
}
