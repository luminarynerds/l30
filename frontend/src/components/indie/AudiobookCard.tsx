import * as Sentry from "@sentry/browser"
/**
 * Audiobook Card Component
 * Reusable grid card for displaying audiobooks in catalog
 */

import React, { useState } from 'react'
import { Star, Clock, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import toast from 'react-hot-toast'
import { formatDurationFriendly } from '@/api/indie-audiobook-api'

interface AudiobookCardProps {
  id: number
  title: string
  narrator_name?: string
  cover_url?: string
  duration_seconds?: number
  genre?: string
  average_rating?: number
  rating_count: number
  available_copies: number
  total_copies: number
  onBorrow: (id: number) => void
  onWaitlist: (id: number) => void
  isLoading?: boolean
}

export function AudiobookCard({
  id,
  title,
  narrator_name,
  cover_url,
  duration_seconds,
  genre,
  average_rating,
  rating_count,
  available_copies,
  total_copies,
  onBorrow,
  onWaitlist,
  isLoading = false,
}: AudiobookCardProps) {
  const [actionLoading, setActionLoading] = useState(false)
  const isAvailable = available_copies > 0

  const handleBorrow = async () => {
    setActionLoading(true)
    try {
      onBorrow(id)
    } catch (error) {
      if (import.meta.env.DEV) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleWaitlist = async () => {
    setActionLoading(true)
    try {
      onWaitlist(id)
    } catch (error) {
      if (import.meta.env.DEV) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      }
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="bg-brand-cream dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 overflow-hidden hover:shadow-lg transition-shadow h-full flex flex-col">
      {/* Cover Image */}
      <div className="relative w-full aspect-square bg-brand-dark/5 dark:bg-earth-700 overflow-hidden">
        {cover_url ? (
          <img
            src={cover_url}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-accent/20 to-brand-dark/10 dark:from-brand-accent/10 dark:to-earth-700">
            <Music className="w-12 h-12 text-brand-accent/40" />
          </div>
        )}

        {/* Availability Badge */}
        <div className="absolute top-2 right-2">
          {isAvailable ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-500 text-white text-xs font-semibold rounded-full">
              <span className="w-2 h-2 bg-white dark:bg-earth-800 rounded-full" />
              Available
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-orange-500 text-white text-xs font-semibold rounded-full">
              <span className="w-2 h-2 bg-white dark:bg-earth-800 rounded-full animate-pulse" />
              {available_copies === 0 ? 'Waitlist' : 'Limited'}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col space-y-3">
        {/* Title */}
        <div>
          <h3 className="text-sm font-semibold text-brand-dark dark:text-brand-cream line-clamp-2 hover:line-clamp-none">
            {title}
          </h3>
          {narrator_name && (
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-1">
              Narrated by {narrator_name}
            </p>
          )}
        </div>

        {/* Genre Badge */}
        {genre && (
          <div className="inline-block">
            <span className="inline-block px-2 py-1 bg-brand-accent/10 dark:bg-brand-accent/20 text-brand-accent text-xs font-medium rounded">
              {genre}
            </span>
          </div>
        )}

        {/* Stats Row */}
        <div className="flex items-center justify-between text-xs text-brand-dark/70 dark:text-brand-cream/70 pt-2 border-t border-brand-border dark:border-earth-700">
          {/* Duration */}
          {duration_seconds && (
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatDurationFriendly(duration_seconds)}</span>
            </div>
          )}

          {/* Rating */}
          <div className="flex items-center gap-1">
            {average_rating ? (
              <>
                <Star className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
                <span className="font-semibold text-brand-dark dark:text-brand-cream">
                  {average_rating.toFixed(1)}
                </span>
                {rating_count > 0 && (
                  <span className="text-brand-dark/50 dark:text-brand-cream/70">
                    ({rating_count})
                  </span>
                )}
              </>
            ) : (
              <span className="text-brand-dark/50 dark:text-brand-cream/70">No ratings</span>
            )}
          </div>
        </div>

        {/* Availability Info */}
        <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 flex items-center gap-1">
          <span>
            {available_copies} of {total_copies} available
          </span>
        </div>

        {/* Action Button */}
        <Button
          onClick={isAvailable ? handleBorrow : handleWaitlist}
          disabled={actionLoading}
          variant={isAvailable ? 'default' : 'outline'}
          className={`w-full mt-auto ${
            isAvailable
              ? 'bg-brand-accent hover:bg-brand-accent/90 text-white'
              : 'border-brand-accent text-brand-accent hover:bg-brand-accent/10'
          }`}
        >
          {actionLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              Loading...
            </>
          ) : isAvailable ? (
            'Borrow'
          ) : (
            'Join Waitlist'
          )}
        </Button>
      </div>
    </div>
  )
}

// Icon import from lucide-react
import { Music } from 'lucide-react'
