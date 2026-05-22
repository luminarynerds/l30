/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ExternalLink, Wifi, Laptop, BookOpen, Printer } from 'lucide-react'
import type { QuickAccessSection } from '@/api/tech-support-api'

/**
 * Demoted external-resources section.
 *
 * Same data source (`getQuickAccessSections()`) but rendered with a
 * quieter, smaller heading and below-the-fold styling. Patrons who
 * came here for an ISP or device-vendor link can still get there;
 * they're just no longer competing for attention with triage tiles.
 */
interface ExternalResourcesSectionProps {
  sections: QuickAccessSection[]
}

// TODO(Agent 3 / I7): drop the title-keyed icon map in favor of a
// stable `icon` field on QuickAccessSection (the type already has
// an optional `icon?: string` — wire it up server-side).
const sectionIconMap: Record<string, React.ReactNode> = {
  'Internet & WiFi': <Wifi aria-hidden="true" className="w-4 h-4 text-lsc-rose/80 dark:text-lsc-rose-light/80" />,
  'Devices': <Laptop aria-hidden="true" className="w-4 h-4 text-lsc-rose/80 dark:text-lsc-rose-light/80" />,
  'Learning': <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-rose/80 dark:text-lsc-rose-light/80" />,
  'Printing & Scanning': <Printer aria-hidden="true" className="w-4 h-4 text-lsc-rose/80 dark:text-lsc-rose-light/80" />,
}

export default function ExternalResourcesSection({
  sections,
}: ExternalResourcesSectionProps): React.ReactElement | null {
  if (!sections || sections.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="tech-external-resources-heading"
      className="mb-10"
    >
      <div className="flex items-center gap-2 mb-3">
        <ExternalLink
          aria-hidden="true"
          className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60"
        />
        <h2
          id="tech-external-resources-heading"
          className="font-serif text-base font-semibold text-lsc-dark/80 dark:text-lsc-cream/80"
        >
          Outside resources
        </h2>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {sections.map((section) => (
          <div
            key={section.title}
            className="bg-lsc-white/60 dark:bg-earth-800/60 rounded-lg p-3 border border-lsc-border/60 dark:border-earth-700/60"
          >
            <div className="flex items-center gap-1.5 mb-2">
              {sectionIconMap[section.title]}
              <h3 className="text-sm font-medium text-lsc-dark/80 dark:text-earth-50/80">
                {section.title}
              </h3>
            </div>
            <ul className="space-y-1">
              {(section.links || []).map((link) => (
                <li key={link.name}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${link.name} (opens in a new tab)`}
                    className="text-xs text-earth-700 dark:text-lsc-cream/80 underline hover:text-earth-900 dark:hover:text-white inline-flex items-center gap-1"
                  >
                    {link.name}
                    <ExternalLink aria-hidden="true" className="w-3 h-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
