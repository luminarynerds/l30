import { useNavigate } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

export interface BreadcrumbItem {
  label: string
  href?: string
  isCurrentPage?: boolean
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

export default function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  const navigate = useNavigate()

  const handleNavigate = (href?: string) => {
    if (href) {
      navigate(href)
    }
  }

  return (
    <nav
      className={`flex items-center gap-2 text-sm ${className}`}
      aria-label="Breadcrumb"
    >
      {/* Home link */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream transition-colors"
        aria-label="Home"
      >
        <Home className="w-4 h-4" />
      </button>

      {/* Breadcrumb items */}
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="flex items-center gap-2">
          <ChevronRight className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70" />

          {item.isCurrentPage ? (
            <span className="text-brand-dark dark:text-earth-50 font-medium">
              {item.label}
            </span>
          ) : (
            <button
              onClick={() => handleNavigate(item.href)}
              className="text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream hover:underline transition-colors"
            >
              {item.label}
            </button>
          )}
        </div>
      ))}
    </nav>
  )
}
