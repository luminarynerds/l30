/**
 * Indie Audiobook Borrows Page
 * Display active audiobook borrows with embedded players
 */

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, AlertCircle, Calendar, RotateCcw, X } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getActiveAudiobookBorrows,
  returnAudiobook,
  AudiobookBorrow,
} from '@/api/indie-audiobook-api'
import { AudiobookPlayerComponent } from '@/components/indie/AudiobookPlayerComponent'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDuration } from '@/api/indie-audiobook-api'

interface BorrowWithPlayer extends AudiobookBorrow {
  showPlayer: boolean
}

export function IndieAudiobookBorrowsPage() {
  const queryClient = useQueryClient()
  const [expandedBorrows, setExpandedBorrows] = useState<Record<number, boolean>>({})
  const [returningBorrowId, setReturningBorrowId] = useState<number | null>(null)
  const [showReturnModal, setShowReturnModal] = useState<number | null>(null)
  const [returnRating, setReturnRating] = useState<number>(5)
  const [returnReview, setReturnReview] = useState('')

  // Fetch active borrows
  const { data: borrows, isLoading, error } = useQuery({
    queryKey: ['audiobooks-borrows'],
    queryFn: getActiveAudiobookBorrows,
    refetchInterval: 1000 * 60 * 5, // Refresh every 5 minutes
  })

  // Return mutation
  const returnMutation = useMutation({
    mutationFn: (data: { borrowId: number; rating?: number; review?: string }) =>
      returnAudiobook(data.borrowId, data.rating, data.review),
    onSuccess: () => {
      toast.success('Audiobook returned successfully!')
      setShowReturnModal(null)
      setReturnRating(5)
      setReturnReview('')
      queryClient.invalidateQueries({ queryKey: ['audiobooks-borrows'] })
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to return audiobook')
    },
  })

  const togglePlayer = (borrowId: number) => {
    setExpandedBorrows((prev) => ({
      ...prev,
      [borrowId]: !prev[borrowId],
    }))
  }

  const handleReturnConfirm = (borrowId: number) => {
    returnMutation.mutate({
      borrowId,
      rating: returnRating > 0 ? returnRating : undefined,
      review: returnReview || undefined,
    })
    setReturningBorrowId(null)
  }

  const getTimeUntilDue = (dueAt: string): { days: number; hours: number; isOverdue: boolean } => {
    const now = new Date()
    const due = new Date(dueAt)
    const diff = due.getTime() - now.getTime()
    const isOverdue = diff < 0
    const absDiff = Math.abs(diff)
    const days = Math.floor(absDiff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((absDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

    return { days, hours, isOverdue }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-lsc-white dark:bg-lsc-dark flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-lsc-orange mx-auto mb-4" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/60">Loading your audiobooks...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-lsc-white dark:bg-lsc-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 flex gap-4">
            <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold text-red-800 dark:text-red-200">Error loading audiobooks</h2>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                {error instanceof Error ? error.message : 'An unexpected error occurred'}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-lsc-white dark:bg-lsc-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            My Audiobooks
          </h1>
          <p className="text-lsc-dark/60 dark:text-lsc-cream/60">
            {borrows && borrows.length > 0
              ? `You have ${borrows.length} active audiobook${borrows.length !== 1 ? 's' : ''}`
              : 'No active audiobooks'}
          </p>
        </div>

        {/* Empty State */}
        {borrows && borrows.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
                You don't have any borrowed audiobooks yet.
              </p>
              <a
                href="/indie/audiobooks"
                className="inline-block px-6 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors"
              >
                Browse Audiobooks
              </a>
            </CardContent>
          </Card>
        )}

        {/* Audiobook List */}
        {borrows && borrows.length > 0 && (
          <div className="space-y-4">
            {borrows.map((borrow) => {
              const timeUntilDue = getTimeUntilDue(borrow.due_at)
              const isExpanded = expandedBorrows[borrow.id]

              return (
                <Card key={borrow.id} className="overflow-hidden">
                  {/* Card Header */}
                  <div
                    className="p-6 cursor-pointer hover:bg-lsc-cream/50 dark:hover:bg-earth-800/50 transition-colors"
                    onClick={() => togglePlayer(borrow.id)}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-start">
                      {/* Cover */}
                      <div className="sm:col-span-1">
                        <div className="aspect-square rounded-lg overflow-hidden bg-lsc-dark/5 dark:bg-earth-700">
                          {borrow.audiobook_cover_url ? (
                            <img
                              src={borrow.audiobook_cover_url}
                              alt={borrow.audiobook_title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-lsc-orange/20 to-lsc-dark/10 dark:from-lsc-orange/10 dark:to-earth-700">
                              <Music className="w-8 h-8 text-lsc-orange/40" />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Info */}
                      <div className="sm:col-span-3 space-y-4">
                        {/* Title and Narrator */}
                        <div>
                          <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                            {borrow.audiobook_title}
                          </h3>
                          {borrow.narrator_name && (
                            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                              Narrated by {borrow.narrator_name}
                            </p>
                          )}
                          {borrow.author_pen_name && (
                            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                              by {borrow.author_pen_name}
                            </p>
                          )}
                        </div>

                        {/* Progress and Stats */}
                        <div className="space-y-3">
                          {/* Progress Bar */}
                          <div>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                                Progress
                              </span>
                              <span className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream">
                                {Math.round(borrow.completion_percentage)}%
                              </span>
                            </div>
                            <div className="w-full bg-lsc-dark/10 dark:bg-earth-700 h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-lsc-orange h-full transition-all duration-300"
                                style={{ width: `${borrow.completion_percentage}%` }}
                              />
                            </div>
                          </div>

                          {/* Time Info */}
                          <div className="grid grid-cols-3 gap-4 pt-2 border-t border-lsc-border dark:border-earth-700">
                            <div>
                              <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                                Time Left
                              </div>
                              <div
                                className={`text-sm font-semibold ${
                                  timeUntilDue.isOverdue
                                    ? 'text-red-600 dark:text-red-400'
                                    : timeUntilDue.days <= 3
                                      ? 'text-orange-600 dark:text-orange-400'
                                      : 'text-lsc-dark dark:text-lsc-cream'
                                }`}
                              >
                                {timeUntilDue.isOverdue
                                  ? `Overdue ${timeUntilDue.days}d`
                                  : `${timeUntilDue.days}d ${timeUntilDue.hours}h`}
                              </div>
                            </div>

                            <div>
                              <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                                Position
                              </div>
                              <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                                {formatDuration(borrow.playback_position_seconds)}
                              </div>
                            </div>

                            <div>
                              <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                                Downloads
                              </div>
                              <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                                {borrow.download_count} / {borrow.max_downloads}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 pt-2">
                          <Button
                            onClick={() => togglePlayer(borrow.id)}
                            variant={isExpanded ? 'default' : 'outline'}
                            className="flex-1"
                          >
                            {isExpanded ? 'Hide Player' : 'Play'}
                          </Button>
                          <a
                            href={`/indie/audiobooks/download/${borrow.access_token}`}
                            download
                            className="inline-flex items-center justify-center px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors text-sm font-medium text-lsc-dark dark:text-lsc-cream"
                            title="Download (limited to 3 per borrow)"
                          >
                            Download
                          </a>
                          <Button
                            onClick={() => setShowReturnModal(borrow.id)}
                            variant="outline"
                            className="text-red-600 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            Return
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Player */}
                  {isExpanded && (
                    <div className="border-t border-lsc-border dark:border-earth-700 p-6 bg-lsc-cream/30 dark:bg-earth-800/50">
                      <AudiobookPlayerComponent
                        borrowId={borrow.id}
                        streamUrl={`/api/v1/indie/audiobooks/stream/${borrow.access_token}`}
                        initialPosition={borrow.playback_position_seconds}
                        duration={borrow.audiobook_duration_seconds}
                        onComplete={() => {
                          toast.success('Audiobook completed!')
                        }}
                      />
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        )}

        {/* Return Modal */}
        {showReturnModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle>Return Audiobook</CardTitle>
                <button
                  onClick={() => setShowReturnModal(null)}
                  className="text-lsc-dark/40 hover:text-lsc-dark/60 dark:text-lsc-cream/40 dark:hover:text-lsc-cream/60"
                >
                  <X className="w-6 h-6" />
                </button>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Leave a rating and review (optional)
                </p>

                {/* Rating */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Rating
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setReturnRating(star)}
                        className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-800 rounded transition-colors"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= returnRating
                              ? 'fill-yellow-500 text-yellow-500'
                              : 'text-lsc-dark/20 dark:text-lsc-cream/20'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Review */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Review
                  </label>
                  <textarea
                    value={returnReview}
                    onChange={(e) => setReturnReview(e.target.value)}
                    placeholder="Share your thoughts about this audiobook..."
                    maxLength={500}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange resize-none h-24"
                  />
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                    {returnReview.length} / 500
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-4 border-t border-lsc-border dark:border-earth-700">
                  <Button
                    onClick={() => setShowReturnModal(null)}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleReturnConfirm(showReturnModal)}
                    disabled={returnMutation.isPending}
                    className="flex-1 bg-lsc-orange hover:bg-lsc-orange/90 text-white"
                  >
                    {returnMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2 inline" />
                        Returning...
                      </>
                    ) : (
                      'Return Book'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

import { Music } from 'lucide-react'

export default IndieAudiobookBorrowsPage
