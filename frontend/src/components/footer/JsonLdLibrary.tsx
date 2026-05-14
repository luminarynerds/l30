/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { useBranding } from '@/contexts/BrandingContext'

export function JsonLdLibrary() {
  const branding = useBranding()

  const jsonLd = useMemo(() => {
    const sameAs = [branding.bluesky_url, branding.mastodon_url].filter(Boolean)
    const hasAddress = branding.address_line1 || branding.city
    return {
      '@context': 'https://schema.org',
      '@type': 'Library',
      name: branding.library_name,
      ...(branding.domain ? { url: branding.domain } : {}),
      ...(branding.phone ? { telephone: branding.phone } : {}),
      ...(branding.contact_email ? { email: branding.contact_email } : {}),
      ...(hasAddress
        ? {
            address: {
              '@type': 'PostalAddress',
              ...(branding.address_line1 ? { streetAddress: branding.address_line1 } : {}),
              ...(branding.city ? { addressLocality: branding.city } : {}),
              ...(branding.state ? { addressRegion: branding.state } : {}),
              ...(branding.zip_code ? { postalCode: branding.zip_code } : {}),
            },
          }
        : {}),
      ...(sameAs.length ? { sameAs } : {}),
    }
  }, [branding])

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
}
