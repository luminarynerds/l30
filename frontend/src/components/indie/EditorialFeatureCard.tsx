/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Editorial Feature Card
 * Card component for displaying editorial features in grid layouts.
 * Cover image with overlay gradient, type badge, title, subtitle, linked author.
 */

import { Link } from 'react-router-dom'
import { BookOpen, User } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { EditorialFeatureResponse } from '@/api/indie-engagement-api'

interface EditorialFeatureCardProps {
  feature: EditorialFeatureResponse
  onClick?: (id: number) => void
}

const TYPE_COLORS: Record<string, string> = {
  author_spotlight: 'bg-category-600',
  staff_interview: 'bg-status-info-600',
  themed_collection: 'bg-emerald-600',
  new_author_welcome: 'bg-pink-600',
  seasonal_roundup: 'bg-status-warning-600',
}

export default function EditorialFeatureCard({
  feature,
  onClick,
}: EditorialFeatureCardProps): React.ReactElement {
  const typeSlug = feature.feature_type?.slug || ''
  const badgeColor = TYPE_COLORS[typeSlug] || 'bg-lsc-rose'

  const cardContent = (
    <>
      {/* Cover image with gradient overlay */}
      <div className="relative aspect-[16/10] bg-lsc-cream dark:bg-earth-700 overflow-hidden">
        {feature.cover_image_url ? (
          <img
            src={feature.cover_image_url}
            alt={`Cover image for ${feature.title}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-12 h-12 text-lsc-rose/20" aria-hidden="true" />
          </div>
        )}
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        {/* Type badge */}
        <span
          className={clsx(
            'absolute top-3 left-3 text-xs font-semibold text-white px-2.5 py-1 rounded-full',
            badgeColor
          )}
        >
          {feature.feature_type?.label || 'Feature'}
        </span>
        {/* Title overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="font-serif font-bold text-white text-lg leading-snug line-clamp-2" title={feature.title}>
            {feature.title}
          </h3>
          {feature.subtitle && (
            <p className="text-white/80 text-sm mt-1 line-clamp-1" title={feature.subtitle}>
              {feature.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Card footer */}
      <div className="p-3">
        {feature.linked_author_name && (
          <div className="flex items-center gap-1.5 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            <User className="w-3 h-3" aria-hidden="true" />
            <span>Featuring {feature.linked_author_name}</span>
          </div>
        )}
        {feature.published_at && (
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">
            {new Date(feature.published_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
        )}
      </div>
    </>
  )

  if (onClick) {
    return (
      <button
        onClick={() => onClick(feature.id)}
        className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-all overflow-hidden group text-left w-full"
        aria-label={`Read: ${feature.title}`}
      >
        {cardContent}
      </button>
    )
  }

  return (
    <Link
      to={`/indie/editorial/${feature.id}`}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-all overflow-hidden group block"
      aria-label={`Read: ${feature.title}`}
    >
      {cardContent}
    </Link>
  )
}
