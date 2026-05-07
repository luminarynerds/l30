/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Breadcrumb Navigation Component
 *
 * Semantic breadcrumb nav for the StandardPageLayout system.
 * Provides clear wayfinding so patrons always know where they are.
 *
 * Accessibility:
 * - <nav> with aria-label={t('aria.breadcrumb.breadcrumb')}
 * - <ol> for semantic ordered list
 * - aria-current="page" on the current (last) item
 * - Focus rings provided by global CSS
 *
 * @example
 * <Breadcrumb items={[
 *   { label: 'Digital Resources', href: '/digital-resources' },
 *   { label: 'AI Tools' },
 * ]} />
 */

import { Link } from 'react-router-dom'
import { t } from '@/i18n'

export interface BreadcrumbItem {
  label: string
  href?: string
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
}

export default function Breadcrumb({ items }: BreadcrumbProps): React.ReactElement {
  // Always prepend Home as the first breadcrumb
  const allItems: BreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    ...items,
  ]

  return (
    <nav aria-label={t('aria.breadcrumb.breadcrumb')} className="text-sm mb-6">
      <ol className="flex flex-wrap items-center">
        {allItems.map((item, index) => {
          const isLast = index === allItems.length - 1
          const isCurrentPage = isLast && !item.href

          return (
            <li key={`${item.label}-${index}`} className="flex items-center">
              {index > 0 && (
                <span
                  className="mx-2 text-lsc-dark/70 dark:text-lsc-cream/70 select-none"
                  aria-hidden="true"
                >
                  &gt;
                </span>
              )}

              {isCurrentPage ? (
                <span
                  className="text-earth-700 dark:text-lsc-cream font-medium"
                  aria-current="page"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.href ?? '/'}
                  className="text-lsc-dark/70 dark:text-lsc-cream/70 underline hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
                >
                  {item.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
