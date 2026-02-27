/**
 * StandardPageLayout Component
 *
 * The shared page wrapper for all core landing pages. Provides a consistent
 * structural skeleton: breadcrumbs, header (icon + title + subtitle),
 * loading skeleton, empty state, and content area.
 *
 * Each page controls its own content via children; this component owns
 * the chrome so every page looks and feels the same.
 *
 * Accessibility:
 * - Single <main> landmark per page
 * - Single <h1> provided automatically
 * - Breadcrumb nav for wayfinding
 * - Loading skeleton during data fetches (no blank pages)
 * - Empty state when no data (no blank sections)
 * - All decorative icons have aria-hidden="true"
 * - Subtitle capped at max-w-2xl for readability
 *
 * @example
 * <StandardPageLayout
 *   title="Digital Resources"
 *   subtitle="Access thousands of digital materials from anywhere."
 *   icon={Globe}
 *   isLoading={isLoading}
 * >
 *   <section aria-labelledby="databases-heading">...</section>
 * </StandardPageLayout>
 */

import { useLocation, Link } from 'react-router-dom'
import { PackageOpen } from 'lucide-react'
import { type LucideIcon } from 'lucide-react'

import Breadcrumb, { type BreadcrumbItem } from '@/components/Breadcrumb'
import PageSkeleton from '@/components/PageSkeleton'

interface StandardPageLayoutProps {
  /** Page heading (rendered as h1) */
  title: string
  /** Page content */
  children: React.ReactNode
  /** Descriptive text below the heading */
  subtitle?: string
  /** Decorative icon next to the heading */
  icon?: LucideIcon
  /** Custom breadcrumb items (auto-generated from URL if omitted) */
  breadcrumbs?: BreadcrumbItem[]
  /** Show loading skeleton instead of content */
  isLoading?: boolean
  /** Show empty state instead of content */
  isEmpty?: boolean
  /** Custom empty state message (default: "Nothing here yet") */
  emptyMessage?: string
  /** CTA button in the empty state */
  emptyAction?: { label: string; href: string }
  /** Max width of the page container (default: '6xl') */
  maxWidth?: 'md' | 'lg' | 'xl' | '6xl' | '7xl'
}

const maxWidthMap: Record<string, string> = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '6xl': 'max-w-6xl',
  '7xl': 'max-w-7xl',
}

/**
 * Convert a URL path segment to title case.
 * "digital-resources" -> "Digital Resources"
 */
function segmentToLabel(segment: string): string {
  return segment
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Auto-generate breadcrumb items from the current URL path.
 * Always starts with Home -> /, then builds intermediate segments.
 * The last segment has no href (current page).
 */
function useAutoBreadcrumbs(): BreadcrumbItem[] {
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)

  if (segments.length === 0) return []

  return segments.map((segment, index) => {
    const isLast = index === segments.length - 1
    const label = segmentToLabel(segment)

    if (isLast) {
      return { label }
    }

    return {
      label,
      href: '/' + segments.slice(0, index + 1).join('/'),
    }
  })
}

export default function StandardPageLayout({
  title,
  children,
  subtitle,
  icon: Icon,
  breadcrumbs,
  isLoading = false,
  isEmpty = false,
  emptyMessage = 'Nothing here yet',
  emptyAction,
  maxWidth = '6xl',
}: StandardPageLayoutProps): React.ReactElement {
  const autoBreadcrumbs = useAutoBreadcrumbs()
  const resolvedBreadcrumbs = breadcrumbs ?? autoBreadcrumbs
  const containerClass = maxWidthMap[maxWidth] ?? maxWidthMap['6xl']

  return (
    <main className={`${containerClass} mx-auto px-4 sm:px-6 py-8`}>
      <Breadcrumb items={resolvedBreadcrumbs} />

      <header className="mb-10">
        <div className="flex items-center gap-3">
          {Icon && (
            <div className="w-10 h-10 rounded-lg bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center flex-shrink-0">
              <Icon
                className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light"
                aria-hidden="true"
              />
            </div>
          )}
          <h1 className="text-3xl md:text-4xl font-bold text-earth-700 dark:text-lsc-cream">
            {title}
          </h1>
        </div>
        {subtitle && (
          <p className="text-lg text-earth-600 dark:text-earth-300 mt-2 max-w-2xl">
            {subtitle}
          </p>
        )}
      </header>

      {isLoading ? (
        <PageSkeleton />
      ) : isEmpty ? (
        <div className="text-center py-16">
          <PackageOpen
            className="w-12 h-12 text-earth-300 dark:text-earth-600 mx-auto mb-4"
            aria-hidden="true"
          />
          <p className="text-earth-500 dark:text-earth-300 text-lg">
            {emptyMessage}
          </p>
          {emptyAction && (
            <Link
              to={emptyAction.href}
              className="text-lsc-orange dark:text-lsc-orange-light font-medium hover:underline mt-2 inline-block"
            >
              {emptyAction.label}
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-10">{children}</div>
      )}
    </main>
  )
}
