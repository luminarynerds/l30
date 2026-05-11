/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ExternalLink, MapPin, Phone, Scale } from 'lucide-react'
import type { LegalProviderSummary } from '@/api/legal-api'

interface QuickAccessProvidersProps {
  providers: LegalProviderSummary[]
}

export default function QuickAccessProviders({ providers }: QuickAccessProvidersProps): React.ReactElement | null {
  if (providers.length === 0) return null

  return (
    <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
      <div className="flex items-center gap-2 mb-6">
        <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
          Quick Access to Legal Help
        </h2>
      </div>
      <ul className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 list-none p-0 m-0" role="list" aria-label="Legal service providers">
        {providers.slice(0, 4).map((provider) => (
          <li
            key={provider.id}
            className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
          >
            <div className="flex items-center gap-2 mb-3">
              <Scale aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-medium text-lsc-dark dark:text-earth-50 truncate" title={provider.name}>{provider.name}</h3>
            </div>
            <div className="space-y-2 text-sm">
              {provider.phone && (
                <a
                  href={`tel:${provider.phone.replace(/[^\d+]/g, '')}`}
                  className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
                >
                  <Phone aria-hidden="true" className="w-4 h-4" />
                  {provider.phone}
                </a>
              )}
              {provider.city && (
                <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                  <MapPin aria-hidden="true" className="w-4 h-4" />
                  {provider.city}, {provider.state}
                </p>
              )}
              {provider.virtual_services && (
                <span className="inline-block px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs" title="Phone and video consultations available">
                  Phone & Video Available
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
