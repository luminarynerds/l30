import { Link } from 'react-router-dom'
import { ChevronRight, ArrowLeft } from 'lucide-react'
import { useBreadcrumbs } from '../hooks/useBreadcrumbs'

/**
 * Breadcrumb navigation component
 * WCAG 2.4.8 Location (AAA) - Helps users understand their location
 * Implements WAI-ARIA breadcrumb pattern:
 * - nav with aria-label="Breadcrumb"
 * - ol element with appropriate structure
 * - aria-current="page" on current page
 * - "Back to [Parent]" shortcut for deep pages (3+ levels)
 */
export default function Breadcrumbs(): React.ReactElement | null {
  const breadcrumbs = useBreadcrumbs()

  // Don't show breadcrumbs on home page
  if (breadcrumbs.length <= 1) {
    return null
  }

  // For pages 3+ levels deep, show a "Back to [Parent]" shortcut
  const parentCrumb = breadcrumbs.length >= 3 ? breadcrumbs[breadcrumbs.length - 2] : null

  return (
    <nav aria-label="Breadcrumb" className="mb-6 py-2">
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {breadcrumbs.map((crumb, index) => (
          <li key={crumb.path} className="flex items-center gap-2">
            {index > 0 && (
              <ChevronRight
                className="w-4 h-4 text-brand-dark/25 dark:text-brand-cream/25"
                aria-hidden="true"
              />
            )}
            {crumb.isCurrentPage ? (
              <span
                className="text-brand-dark dark:text-brand-cream font-semibold"
                aria-current="page"
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                to={crumb.path}
                className="text-brand-accent dark:text-brand-accent-light hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded"
              >
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
      {parentCrumb && (
        <Link
          to={parentCrumb.path}
          className="inline-flex items-center gap-1.5 mt-1 text-xs text-brand-dark/50 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded"
        >
          <ArrowLeft aria-hidden="true" className="w-3 h-3" />
          Back to {parentCrumb.label}
        </Link>
      )}
    </nav>
  )
}
