/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'
import { t } from '@/i18n'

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
      aria-label={t('aria.breadcrumb.breadcrumb')}
    >
      {/* Home link */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
        aria-label={t('aria.__tests__.home')}
      >
        <Home className="w-4 h-4" />
      </button>

      {/* Breadcrumb items */}
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="flex items-center gap-2">
          <ChevronRight className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />

          {item.isCurrentPage ? (
            <span className="text-lsc-dark dark:text-earth-50 font-medium">
              {item.label}
            </span>
          ) : (
            <button
              onClick={() => handleNavigate(item.href)}
              className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:underline transition-colors"
            >
              {item.label}
            </button>
          )}
        </div>
      ))}
    </nav>
  )
}
