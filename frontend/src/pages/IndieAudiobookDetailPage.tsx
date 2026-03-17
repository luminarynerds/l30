/**
 * Indie Audiobook Detail Page
 * Display audiobook details, borrow/waitlist options, and recommendations
 */

import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, AlertCircle, Star, Clock, Users, Download, Heart } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getAudiobookDetail,
  borrowAudiobook,
  joinAudiobookWaitlist,
} from '@/api/indie-audiobook-api'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { IndieAuthorProfileCard } from '@/components/indie/IndieAuthorProfileCard'
import { IndieRecommendationsSection } from '@/components/indie/IndieRecommendationsSection'
import { formatDurationFriendly, formatDuration } from '@/api/indie-audiobook-api'

export function IndieAudiobookDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [showFullDescription, setShowFullDescription] = useState(false)

  const audiobook_id = id ? parseInt(id) : null

  // Fetch audiobook details
  const { data: audiobook, isLoading, error } = useQuery({
    queryKey: ['audiobook-detail', audiobook_id],
    queryFn: () => getAudiobookDetail(audiobook_id!),
    enabled: !!audiobook_id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  // Borrow mutation
  const borrowMutation = useMutation({
    mutationFn: borrowAudiobook,
    onSuccess: () => {
      toast.success('Audiobook borrowed successfully!')
      queryClient.invalidateQueries({ queryKey: ['audiobooks-borrows'] })
      setTimeout(() => navigate('/indie/audiobooks/my-borrows'), 1500)
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to borrow audiobook')
    },
  })

  // Waitlist mutation
  const waitlistMutation = useMutation({
    mutationFn: joinAudiobookWaitlist,
    onSuccess: () => {
      toast.success('Added to waitlist!')
      queryClient.invalidateQueries({ queryKey: ['audiobook-detail', audiobook_id] })
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to join waitlist')
    },
  })

  const handleBorrow = () => {
    if (audiobook_id) {
      borrowMutation.mutate(audiobook_id)
    }
  }

  const handleWaitlist = () => {
    if (audiobook_id) {
      waitlistMutation.mutate(audiobook_id)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-white dark:bg-brand-dark flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-accent mx-auto mb-4" />
          <p className="text-brand-dark/60 dark:text-brand-cream/70">Loading audiobook details...</p>
        </div>
      </div>
    )
  }

  if (error || !audiobook) {
    return (
      <div className="min-h-screen bg-brand-white dark:bg-brand-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 flex gap-4">
            <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold text-red-800 dark:text-red-200">Error loading audiobook</h2>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                {error instanceof Error ? error.message : 'Audiobook not found'}
              </p>
              <Button
                onClick={() => navigate('/indie/audiobooks')}
                variant="outline"
                className="mt-4"
              >
                Back to Catalog
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const isAvailable = audiobook.available_copies > 0
  const shortDescription =
    audiobook.description.length > 300
      ? audiobook.description.substring(0, 300) + '...'
      : audiobook.description

  return (
    <div className="min-h-screen bg-brand-white dark:bg-brand-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/indie/audiobooks')}
          className="text-brand-accent hover:underline mb-6 flex items-center gap-1"
        >
          ← Back to Catalog
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Title and Quick Info */}
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-brand-dark dark:text-brand-cream mb-4">
                {audiobook.title}
              </h1>

              {/* Metadata */}
              <div className="flex flex-wrap gap-6 text-sm text-brand-dark/60 dark:text-brand-cream/70 mb-4">
                {audiobook.narrator_name && (
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Narrated by:</span>
                    <span>{audiobook.narrator_name}</span>
                  </div>
                )}
                {audiobook.duration_seconds && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{formatDurationFriendly(audiobook.duration_seconds)}</span>
                  </div>
                )}
                {audiobook.genre && (
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 bg-brand-accent/10 dark:bg-brand-accent/20 text-brand-accent text-xs font-medium rounded">
                      {audiobook.genre}
                    </span>
                  </div>
                )}
              </div>

              {/* Rating */}
              {audiobook.average_rating && (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-5 h-5 ${
                          i < Math.round(audiobook.average_rating!)
                            ? 'fill-yellow-500 text-yellow-500'
                            : 'text-brand-dark/20 dark:text-brand-cream/20'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                    {audiobook.average_rating.toFixed(1)}
                  </span>
                  <span className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                    ({audiobook.rating_count} ratings)
                  </span>
                </div>
              )}
            </div>

            {/* Cover and CTA */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
              {/* Cover */}
              <div className="sm:col-span-1">
                <div className="aspect-square rounded-lg overflow-hidden bg-brand-dark/5 dark:bg-earth-700 shadow-lg">
                  {audiobook.cover_url ? (
                    <img
                      src={audiobook.cover_url}
                      alt={audiobook.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-accent/20 to-brand-dark/10 dark:from-brand-accent/10 dark:to-earth-700">
                      <Music className="w-16 h-16 text-brand-accent/40" />
                    </div>
                  )}
                </div>
              </div>

              {/* Info and CTA */}
              <div className="sm:col-span-2 space-y-6">
                {/* Availability */}
                <Card className="bg-gradient-to-br from-brand-cream to-brand-cream/50 dark:from-earth-800 dark:to-earth-800/50">
                  <CardContent className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                          {audiobook.available_copies}
                        </div>
                        <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                          Available
                        </div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                          {audiobook.total_copies}
                        </div>
                        <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                          Total Copies
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-brand-dark/10 dark:border-earth-700">
                      <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        📅 Borrow period: {audiobook.borrow_duration_days} days
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <Button
                    onClick={handleBorrow}
                    disabled={!isAvailable || borrowMutation.isPending}
                    className={`w-full py-3 ${
                      isAvailable
                        ? 'bg-brand-accent hover:bg-brand-accent/90 text-white'
                        : 'bg-brand-dark/10 dark:bg-earth-700 text-brand-dark/50 dark:text-brand-cream/70 cursor-not-allowed'
                    }`}
                  >
                    {borrowMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2 inline" />
                        Borrowing...
                      </>
                    ) : isAvailable ? (
                      'Borrow Audiobook'
                    ) : (
                      'All Copies Borrowed'
                    )}
                  </Button>

                  {!isAvailable && (
                    <Button
                      onClick={handleWaitlist}
                      disabled={waitlistMutation.isPending}
                      variant="outline"
                      className="w-full"
                    >
                      {waitlistMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2 inline" />
                          Joining...
                        </>
                      ) : (
                        'Join Waitlist'
                      )}
                    </Button>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-brand-dark/10 dark:border-earth-700">
                  <div>
                    <div className="flex items-center gap-1 text-brand-dark dark:text-brand-cream font-semibold">
                      <Download className="w-4 h-4" />
                      {audiobook.total_borrows}
                    </div>
                    <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Total Borrows</div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-brand-dark dark:text-brand-cream font-semibold">
                      <Users className="w-4 h-4" />
                      {audiobook.total_borrows}
                    </div>
                    <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                      Total Listeners
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>About This Audiobook</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-brand-dark/80 dark:text-brand-cream/80 leading-relaxed whitespace-pre-wrap">
                  {showFullDescription ? audiobook.description : shortDescription}
                </p>
                {audiobook.description.length > 300 && (
                  <button
                    onClick={() => setShowFullDescription(!showFullDescription)}
                    className="text-brand-accent hover:underline mt-4 text-sm font-medium"
                  >
                    {showFullDescription ? 'Show less' : 'Show more'}
                  </button>
                )}
              </CardContent>
            </Card>

            {/* Content Info */}
            <Card>
              <CardHeader>
                <CardTitle>Content Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {audiobook.content_rating && (
                  <div className="flex justify-between items-center py-2 border-b border-brand-border dark:border-earth-700">
                    <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                      Content Rating
                    </span>
                    <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70 capitalize">
                      {audiobook.content_rating}
                    </span>
                  </div>
                )}
                {audiobook.content_warnings.length > 0 && (
                  <div className="py-2">
                    <span className="text-sm font-medium text-brand-dark dark:text-brand-cream block mb-2">
                      Content Warnings
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {audiobook.content_warnings.map((warning, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 text-xs rounded"
                        >
                          {warning}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Author Card */}
            <IndieAuthorProfileCard authorId={audiobook.author_id} />

            {/* Recommendations */}
            {audiobook.genre && (
              <IndieRecommendationsSection
                genre={audiobook.genre}
                excludeId={audiobook.id}
                title="Similar Audiobooks"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

import { Music } from 'lucide-react'

export default IndieAudiobookDetailPage
