/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Patron-facing topical shelf.
 *
 * Renders a single shelf from GET /home/page (PR #670). The backend already
 * suppresses empty shelves, so we assume `items` has length >= 1.
 */
import { Link } from 'react-router-dom'
import type { PublicShelfRead } from '@/api/home'
import { coverProxyUrl, buildCoverAlt } from '@/pages/catalog/utils/catalogHelpers'
import { useTranslation } from '@/i18n/I18nContext'

interface TopicalShelfProps {
  shelf: PublicShelfRead
}

export default function TopicalShelf({ shelf }: TopicalShelfProps): React.ReactElement {
  const { t } = useTranslation()
  const headingId = `home-shelf-${shelf.slug || shelf.id}`

  return (
    <section aria-labelledby={headingId} className="space-y-6">
      <div className="space-y-2">
        <h2
          id={headingId}
          className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream leading-tight"
        >
          {shelf.heading}
        </h2>
        {shelf.description && (
          <p className="text-base text-earth-700 dark:text-earth-300 max-w-3xl">
            {shelf.description}
          </p>
        )}
      </div>

      <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6 list-none p-0 m-0">
        {shelf.items.map((item) => (
          <li key={item.id}>
            <Link
              to={`/catalog/items/${item.id}`}
              className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2 rounded-xl"
            >
              <div className="aspect-[2/3] rounded-xl overflow-hidden bg-lsc-cream dark:bg-earth-800 border border-lsc-border dark:border-earth-700 shadow-sm motion-safe:group-hover:scale-[1.02] motion-safe:transition-transform">
                <img
                  src={coverProxyUrl(item.id)}
                  alt={buildCoverAlt(item.title, item.author, item.item_type)}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="pt-3 space-y-1">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream line-clamp-2 leading-snug">
                  {item.title}
                </p>
                {item.author && (
                  <p className="text-xs text-earth-600 dark:text-earth-400 line-clamp-1">
                    {item.author}
                  </p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {shelf.view_all_href && (
        <div>
          <Link
            to={shelf.view_all_href}
            className="inline-flex items-center gap-2 text-sm font-bold text-sage-600 dark:text-lsc-rose hover:text-sage-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2 rounded-sm"
          >
            {t('home.shelves.seeMore', 'See more')} <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </section>
  )
}
