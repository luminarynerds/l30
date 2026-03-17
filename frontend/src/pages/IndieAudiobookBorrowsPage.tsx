/**
 * Indie Audiobook Borrows Page
 * Display active audiobook borrows with embedded players
 */

import React, { useState, FC } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, AlertCircle, Music, Star, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { API_BASE } from '@/api/types';
import {
  getActiveAudiobookBorrows,
  returnAudiobook,
  AudiobookBorrow,
  formatDuration,
} from '@/api/indie-audiobook-api'
import { AudiobookPlayerComponent } from '@/components/indie/AudiobookPlayerComponent'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Modal } from '@/components/ui/Modal'
import { EmptyStateCard } from '@/components/ui/EmptyState'
import { useTranslation } from '@/i18n'

interface BorrowWithPlayer extends AudiobookBorrow {
  showPlayer: boolean
}

interface BorrowCardProps {
  borrow: AudiobookBorrow
  isExpanded: boolean
  onTogglePlayer: (borrowId: number) => void
  onReturn: (borrowId: number) => void
  timeUntilDue: ReturnType<typeof getTimeUntilDue>
}

interface ReturnModalProps {
  borrowId: number
  isOpen: boolean
  isLoading: boolean
  onClose: () => void
  onConfirm: (borrowId: number) => void
  rating: number
  onRatingChange: (rating: number) => void
  review: string
  onReviewChange: (review: string) => void
}

const getTimeUntilDue = (dueAt: string): { days: number; hours: number; isOverdue: boolean } => {
  const { t } = useTranslation()
  const now = new Date()
  const due = new Date(dueAt)
  const diff = due.getTime() - now.getTime()
  const isOverdue = diff < 0
  const absDiff = Math.abs(diff)
  const days = Math.floor(absDiff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((absDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

  return { days, hours, isOverdue }
}

const BorrowCard: FC<BorrowCardProps> = ({
  borrow,
  isExpanded,
  onTogglePlayer,
  onReturn,
  timeUntilDue,
}) => (
  <Card className="overflow-hidden">
    <div
      className="p-6 cursor-pointer hover:bg-brand-cream/50 dark:hover:bg-earth-800/50 transition-colors"
      onClick={() => onTogglePlayer(borrow.id)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => onTogglePlayer(borrow.id))(); } }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-start">
        <div className="sm:col-span-1">
          <div className="aspect-square rounded-lg overflow-hidden bg-brand-dark/5 dark:bg-earth-700">
            {borrow.audiobook_cover_url ? (
              <img
                src={borrow.audiobook_cover_url}
                alt={borrow.audiobook_title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-accent/20 to-brand-dark/10 dark:from-brand-accent/10 dark:to-earth-700">
                <Music className="w-8 h-8 text-brand-accent/40" />
              </div>
            )}
          </div>
        </div>

        <div className="sm:col-span-3 space-y-4">
          <div>
            <h3 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">
              {borrow.audiobook_title}
            </h3>
            {borrow.narrator_name && (
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-1">
                Narrated by {borrow.narrator_name}
              </p>
            )}
            {borrow.author_pen_name && (
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                by {borrow.author_pen_name}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                  Progress
                </span>
                <span className="text-xs font-semibold text-brand-dark dark:text-brand-cream">
                  {Math.round(borrow.completion_percentage)}%
                </span>
              </div>
              <div className="w-full bg-brand-dark/10 dark:bg-earth-700 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-brand-accent h-full transition-all duration-300"
                  style={{ width: `${borrow.completion_percentage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-brand-border dark:border-earth-700">
              <div>
                <div className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                  Time Left
                </div>
                <div
                  className={`text-sm font-semibold ${
                    timeUntilDue.isOverdue
                      ? 'text-red-600 dark:text-red-400'
                      : timeUntilDue.days <= 3
                        ? 'text-orange-600 dark:text-orange-400'
                        : 'text-brand-dark dark:text-brand-cream'
                  }`}
                >
                  {timeUntilDue.isOverdue
                    ? `Overdue ${timeUntilDue.days}d`
                    : `${timeUntilDue.days}d ${timeUntilDue.hours}h`}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                  Position
                </div>
                <div className="text-sm font-semibold text-brand-dark dark:text-brand-cream">
                  {formatDuration(borrow.playback_position_seconds)}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                  Downloads
                </div>
                <div className="text-sm font-semibold text-brand-dark dark:text-brand-cream">
                  {borrow.download_count} / {borrow.max_downloads}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              onClick={() => onTogglePlayer(borrow.id)}
              variant={isExpanded ? 'primary' : 'secondary'}
              className="flex-1"
            >
              {isExpanded ? 'Hide Player' : 'Play'}
            </Button>
            <a
              href={`/indie/audiobooks/download/${borrow.access_token}`}
              download
              className="inline-flex items-center justify-center px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-800 transition-colors text-sm font-medium text-brand-dark dark:text-brand-cream"
              title={t('indieAudiobookBorrows.downloadLimitedToPerBorrow')}
            >
              Download
            </a>
            <Button
              onClick={() => onReturn(borrow.id)}
              variant="danger"
              className="flex-1"
            >
              Return
            </Button>
          </div>
        </div>
      </div>
    </div>

    {isExpanded && (
      <div className="border-t border-brand-border dark:border-earth-700 p-6 bg-brand-cream/30 dark:bg-earth-800/50">
        <AudiobookPlayerComponent
          borrowId={borrow.id}
          streamUrl={`${API_BASE}/indie/audiobooks/stream/${borrow.access_token}`}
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

const ReturnModal: FC<ReturnModalProps> = ({
  borrowId,
  isOpen,
  isLoading,
  onClose,
  onConfirm,
  rating,
  onRatingChange,
  review,
  onReviewChange,
}) => {
  if (!isOpen) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Return Audiobook">
      <div className="space-y-4">
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
          Leave a rating and review (optional)
        </p>

        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Rating
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => onRatingChange(star)}
                className="p-2 hover:bg-brand-cream dark:hover:bg-earth-800 rounded transition-colors"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= rating
                      ? 'fill-yellow-500 text-yellow-500'
                      : 'text-brand-dark/20 dark:text-brand-cream/20'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Review
          </label>
          <textarea
            value={review}
            onChange={(e) => onReviewChange(e.target.value)}
            placeholder={t('indieAudiobookBorrows.shareYourThoughtsAboutThis')}
            maxLength={500}
            className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent resize-none h-24"
          />
          <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-1">
            {review.length} / 500
          </div>
        </div>

        <div className="flex gap-2 pt-4 border-t border-brand-border dark:border-earth-700">
          <Button
            onClick={onClose}
            variant="secondary"
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(borrowId)}
            disabled={isLoading}
            variant="primary"
            className="flex-1"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2 inline" />
                Returning...
              </>
            ) : (
              'Return Book'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export function IndieAudiobookBorrowsPage() {
  const queryClient = useQueryClient()
  const [expandedBorrows, setExpandedBorrows] = useState<Record<number, boolean>>({})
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
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-white dark:bg-brand-dark flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-accent mx-auto mb-4" />
          <p className="text-brand-dark/60 dark:text-brand-cream/70">Loading your audiobooks...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-brand-white dark:bg-brand-dark">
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
    <div className="min-h-screen bg-brand-white dark:bg-brand-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-brand-dark dark:text-brand-cream mb-2">
            My Audiobooks
          </h1>
          <p className="text-brand-dark/60 dark:text-brand-cream/70">
            {borrows && borrows.length > 0
              ? `You have ${borrows.length} active audiobook${borrows.length !== 1 ? 's' : ''}`
              : 'No active audiobooks'}
          </p>
        </div>

        {/* Empty State */}
        {borrows && borrows.length === 0 && (
          <EmptyStateCard
            icon={Music}
            title="No Borrowed Audiobooks"
            description="You don't have any borrowed audiobooks yet. Browse our collection to get started."
            primaryAction={{
              label: 'Browse Audiobooks',
              href: '/indie/audiobooks',
            }}
          />
        )}

        {/* Audiobook List */}
        {borrows && borrows.length > 0 && (
          <div className="space-y-4">
            {borrows.map((borrow) => {
              const timeUntilDue = getTimeUntilDue(borrow.due_at)
              const isExpanded = expandedBorrows[borrow.id]

              return (
                <BorrowCard
                  key={borrow.id}
                  borrow={borrow}
                  isExpanded={isExpanded}
                  onTogglePlayer={togglePlayer}
                  onReturn={(borrowId) => setShowReturnModal(borrowId)}
                  timeUntilDue={timeUntilDue}
                />
              )
            })}
          </div>
        )}

        {/* Return Modal */}
        <ReturnModal
          borrowId={showReturnModal || 0}
          isOpen={showReturnModal !== null}
          isLoading={returnMutation.isPending}
          onClose={() => {
            setShowReturnModal(null)
            setReturnRating(5)
            setReturnReview('')
          }}
          onConfirm={handleReturnConfirm}
          rating={returnRating}
          onRatingChange={setReturnRating}
          review={returnReview}
          onReviewChange={setReturnReview}
        />
      </div>
    </div>
  )
}

export default IndieAudiobookBorrowsPage