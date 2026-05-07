/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { clsx } from '@/utils/helpers'
import type { CatalogItem } from '@/api/api'
import { getStatusConfig, formatItemType } from './ItemOverview'

interface ItemDetailsTableProps {
  item: CatalogItem
  compact?: boolean
}

export function ItemDetailsTable({ item, compact = false }: ItemDetailsTableProps): React.ReactElement {
  const statusConfig = getStatusConfig(item.status)

  return (
    <dl className={clsx(compact ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4')}>
      {item.isbn && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">ISBN</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.isbn}</dd>
        </div>
      )}
      {item.publisher && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Publisher</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.publisher}</dd>
        </div>
      )}
      {item.publication_year && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
            Publication Year
          </dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.publication_year}</dd>
        </div>
      )}
      {item.page_count && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Pages</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.page_count}</dd>
        </div>
      )}
      {item.location && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Location</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.location}</dd>
        </div>
      )}
      {item.barcode && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Barcode</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream font-mono text-sm">{item.barcode}</dd>
        </div>
      )}
      <div>
        <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Format</dt>
        <dd className="text-lsc-dark dark:text-lsc-cream">{formatItemType(item.item_type)}</dd>
      </div>
      <div>
        <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Status</dt>
        <dd className={clsx('inline-block text-sm px-2 py-1 rounded', statusConfig.className)}>
          {statusConfig.label}
        </dd>
      </div>

      {/* Multimedia fields - DVD/Blu-ray */}
      {item.director && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Director</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.director}</dd>
        </div>
      )}
      {item.actors && (
        <div className={clsx(!compact && 'sm:col-span-2')}>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Cast</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.actors}</dd>
        </div>
      )}
      {item.runtime_minutes && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Runtime</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">
            {Math.floor(item.runtime_minutes / 60)}h {item.runtime_minutes % 60}m
          </dd>
        </div>
      )}
      {item.studio && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Studio</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.studio}</dd>
        </div>
      )}
      {item.content_rating && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Rating</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.content_rating}</dd>
        </div>
      )}
      {item.disc_count && item.disc_count > 1 && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Discs</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.disc_count}</dd>
        </div>
      )}
      {item.media_format && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Media Format</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream capitalize">{item.media_format.replace('_', ' ')}</dd>
        </div>
      )}

      {/* Multimedia fields - CD/Vinyl */}
      {item.artist && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Artist</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.artist}</dd>
        </div>
      )}
      {item.track_count && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Tracks</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.track_count}</dd>
        </div>
      )}
      {item.music_genre && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Genre</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.music_genre}</dd>
        </div>
      )}

      {/* Multimedia fields - Games */}
      {item.platform && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Platform</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.platform}</dd>
        </div>
      )}
      {item.player_count && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Players</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.player_count}</dd>
        </div>
      )}
      {item.game_genre && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Game Genre</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.game_genre}</dd>
        </div>
      )}

      {/* Multimedia fields - Equipment/Kits */}
      {item.brand && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Brand</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.brand}</dd>
        </div>
      )}
      {item.model_number && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Model</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.model_number}</dd>
        </div>
      )}
      {item.dimensions && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Dimensions</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.dimensions}</dd>
        </div>
      )}
      {item.material && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Material</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.material}</dd>
        </div>
      )}
      {item.kit_contents && (
        <div className={clsx(!compact && 'sm:col-span-2 lg:col-span-3')}>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Kit Contents</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream whitespace-pre-line">{item.kit_contents}</dd>
        </div>
      )}
    </dl>
  )
}
