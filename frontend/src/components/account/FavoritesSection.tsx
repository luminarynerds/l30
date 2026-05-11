/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Favorites Tab
 * Displays user's favorite catalog items with removal functionality
 */
import React, { useState } from 'react'
import {
  RefreshCw,
  Loader2,
  Heart,
  Calendar,
  Trash2,
} from 'lucide-react'
import { Favorite } from '../../api/api'
import ConfirmDialog from '../ConfirmDialog'

interface FavoritesSectionProps {
  favorites: Favorite[]
  loading: boolean
  removingId: number | null
  onRefresh: () => void
  onRemove: (catalogItemId: number) => void
}

/**
 * Formats date to localized string
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const FavoritesSection: React.FC<FavoritesSectionProps> = ({
  favorites,
  loading,
  removingId,
  onRefresh,
  onRemove,
}) => {
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null)
  const favToRemove = favorites.find((f) => f.catalog_item_id === confirmRemoveId)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          My Favorites
        </h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : favorites.length === 0 ? (
        <div className="text-center py-12">
          <Heart className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No favorites yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {favorites.map((favorite) => (
            <div
              key={favorite.id}
              className="p-4 rounded-xl border-2 border-sage/20 dark:border-earth-700 bg-cream dark:bg-earth-800"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg">
                    {favorite.catalog_item.title}
                  </h3>
                  {favorite.catalog_item.author && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">
                      by {favorite.catalog_item.author}
                    </p>
                  )}
                  {favorite.catalog_item.item_type && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">
                      Type: {favorite.catalog_item.item_type}
                    </p>
                  )}
                  <div className="flex items-center gap-1 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <Calendar className="w-4 h-4" />
                    <span>Added: {formatDate(favorite.created_at)}</span>
                  </div>
                </div>
                <button
                  onClick={() => setConfirmRemoveId(favorite.catalog_item_id)}
                  disabled={removingId === favorite.catalog_item_id}
                  className="ml-4 px-4 py-2 bg-status-danger-600 text-white rounded-xl hover:bg-status-danger-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {removingId === favorite.catalog_item_id ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmRemoveId !== null}
        title="Remove from favorites?"
        message={
          favToRemove
            ? `Remove "${favToRemove.catalog_item.title}" from your favorites?`
            : 'Remove this item from your favorites?'
        }
        confirmText="Yes, remove"
        cancelText="Keep"
        confirmVariant="danger"
        onConfirm={() => {
          if (confirmRemoveId !== null) {
            onRemove(confirmRemoveId)
          }
          setConfirmRemoveId(null)
        }}
        onCancel={() => setConfirmRemoveId(null)}
      />
    </div>
  )
}
