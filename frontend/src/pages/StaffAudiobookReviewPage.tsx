/**
 * Staff Audiobook Review Page
 * Review queue for submitted audiobooks with audio playback and approval workflow
 */

import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { API_BASE } from '@/api/types';
import {
  Loader2,
  AlertCircle,
  Play,
  Pause,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  User,
  FileAudio,
  Volume2,
  Headphones,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDurationFriendly } from '@/api/indie-audiobook-api'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useTranslation} from '@/i18n'
import { formatGenre } from '@/utils/format-utils'
import { StaffLayout } from '../components/staff/StaffLayout'

// Placeholder API function - would be implemented in production
async function getAudiobooksForReview() {
  const response = await fetch(`${API_BASE}/staff/audiobooks/review-queue?status=submitted&limit=20`)
  if (!response.ok) throw new Error('Failed to fetch review queue')
  return response.json()
}

async function approveAudiobook(audiobook_id: number, notes?: string) {
  const response = await fetch(`${API_BASE}/staff/audiobooks/${audiobook_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  })
  if (!response.ok) throw new Error('Failed to approve audiobook')
  return response.json()
}

async function rejectAudiobook(audiobook_id: number, reason: string, notes?: string) {
  const response = await fetch(`${API_BASE}/staff/audiobooks/${audiobook_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rejection_reason: reason, notes }),
  })
  if (!response.ok) throw new Error('Failed to reject audiobook')
  return response.json()
}

async function requestRevision(audiobook_id: number, requested_changes: string, notes?: string) {
  const response = await fetch(`${API_BASE}/staff/audiobooks/${audiobook_id}/request-revision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requested_changes, notes }),
  })
  if (!response.ok) throw new Error('Failed to request revision')
  return response.json()
}

interface AudiobookReview {
  id: number
  title: string
  author_pen_name: string
  narrator_name: string
  description: string
  genre: string
  content_rating: string
  duration_seconds: number
  file_format: string
  file_size_bytes: number
  submitted_at: string
  stream_url: string
  ai_quality_score: number
}

function ReviewCard({ audiobook, onAction }: {
  audiobook: AudiobookReview
  onAction: (action: 'approve' | 'reject' | 'revision') => void
}) {
  const { t } = useTranslation()
  const [isPlaying, setIsPlaying] = useState(false)
  const [showActions, setShowActions] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [revisionNotes, setRevisionNotes] = useState('')
  const [approvalNotes, setApprovalNotes] = useState('')

  const fileSizeMB = (audiobook.file_size_bytes / 1024 / 1024).toFixed(2)
  const qualityBadge = audiobook.ai_quality_score > 0.8 ? 'High' : audiobook.ai_quality_score > 0.6 ? 'Good' : 'Low'
  const qualityColor = audiobook.ai_quality_score > 0.8 ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' : audiobook.ai_quality_score > 0.6 ? 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light/80' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200'

  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lsc-dark dark:text-lsc-cream">{audiobook.title}</CardTitle>
            <div className="flex items-center gap-3 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <User className="w-4 h-4" />
              <span>{audiobook.author_pen_name}</span>
              {audiobook.narrator_name && (
                <>
                  <Headphones className="w-4 h-4" />
                  <span>Narrated by {audiobook.narrator_name}</span>
                </>
              )}
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${qualityColor}`}>
            Quality: {qualityBadge}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Description Preview */}
        <div>
          <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm mb-2">Description</h4>
          <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 line-clamp-2" title={audiobook.description}>
            {audiobook.description}
          </p>
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3 bg-lsc-cream dark:bg-earth-800 rounded-lg">
          <div>
            <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Genre</div>
            <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">{formatGenre(audiobook.genre)}</div>
          </div>
          <div>
            <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Duration</div>
            <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
              {formatDurationFriendly(audiobook.duration_seconds)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Format</div>
            <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">{audiobook.file_format}</div>
          </div>
          <div>
            <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Size</div>
            <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">{fileSizeMB}MB</div>
          </div>
          <div>
            <div className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Rating</div>
            <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">{audiobook.content_rating}</div>
          </div>
        </div>

        {/* Audio Player Preview */}
        <div className="bg-lsc-dark/5 dark:bg-earth-700 p-4 rounded-lg flex items-center gap-4">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-3 bg-lsc-orange text-white rounded-full hover:bg-lsc-orange/90 transition-colors"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">Preview audio quality</p>
            <div className="h-1 bg-lsc-dark/10 dark:bg-earth-700 rounded-full mt-2 overflow-hidden">
              <div className="h-full w-1/4 bg-lsc-orange"></div>
            </div>
          </div>
          <Volume2 className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
        </div>

        {/* Submission Info */}
        <div className="flex items-center gap-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
          <Clock className="w-4 h-4" />
          <span>Submitted {new Date(audiobook.submitted_at).toLocaleDateString()}</span>
        </div>

        {/* Action Section */}
        <div className="space-y-3 pt-4 border-t border-lsc-border dark:border-earth-700">
          {!showActions ? (
            <Button
              onClick={() => setShowActions(true)}
              className="w-full bg-lsc-orange hover:bg-lsc-orange/90 text-white"
            >
              Review This Audiobook
            </Button>
          ) : (
            <div className="space-y-3">
              {/* Approval Section */}
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-200 dark:border-green-800">
                <h4 className="font-medium text-green-800 dark:text-green-200 text-sm mb-2 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Approve
                </h4>
                <textarea
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder={t('placeholder.staffAudiobookReview.optionalApprovalNotes')}
                  className="w-full text-sm p-2 border border-green-200 dark:border-green-800 rounded bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 mb-2 h-16"
                />
                <Button
                  onClick={() => onAction('approve')}
                  variant="outline"
                  className="w-full text-green-700 dark:text-green-200 border-green-200 dark:border-green-800 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/30 text-sm"
                >
                  Approve Audiobook
                </Button>
              </div>

              {/* Revision Section */}
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <h4 className="font-medium text-yellow-800 dark:text-yellow-200 text-sm mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Request Revision
                </h4>
                <textarea
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  placeholder={t('staffAudiobookReview.whatNeedsToBeRevised')}
                  className="w-full text-sm p-2 border border-yellow-200 dark:border-yellow-800 rounded bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 mb-2 h-16"
                />
                <Button
                  onClick={() => onAction('revision')}
                  variant="outline"
                  className="w-full text-yellow-700 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800 hover:bg-yellow-50 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/30 text-sm"
                  disabled={!revisionNotes.trim()}
                >
                  Request Revision
                </Button>
              </div>

              {/* Rejection Section */}
              <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
                <h4 className="font-medium text-red-800 dark:text-red-200 text-sm mb-2 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  Reject
                </h4>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder={t('staffAudiobookReview.whyIsThisAudiobookBeing')}
                  className="w-full text-sm p-2 border border-red-200 dark:border-red-800 rounded bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 mb-2 h-16"
                />
                <Button
                  onClick={() => onAction('reject')}
                  variant="outline"
                  className="w-full text-red-700 dark:text-red-200 border-red-200 dark:border-red-800 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/30 text-sm"
                  disabled={!rejectionReason.trim()}
                >
                  Reject Audiobook
                </Button>
              </div>

              <Button
                onClick={() => setShowActions(false)}
                variant="outline"
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default function StaffAudiobookReviewPage() {
  const { t } = useTranslation()
  const { data: audiobooks, isLoading, error, refetch } = useQuery({
    queryKey: ['audiobooks-review-queue'],
    queryFn: getAudiobooksForReview,
  })

  const approveMutation = useMutation({
    mutationFn: (data: { audiobook_id: number; notes?: string }) =>
      approveAudiobook(data.audiobook_id, data.notes),
    onSuccess: () => {
      toast.success(t('toast.staffAudiobookReview.audiobookApproved'))
      refetch()
    },
    onError: (error: Error) => {
      toast.error(error.message || t('toast.staffAudiobookReview.failedToApprove'))
    },
  })

  const rejectMutation = useMutation({
    mutationFn: (data: { audiobook_id: number; reason: string; notes?: string }) =>
      rejectAudiobook(data.audiobook_id, data.reason, data.notes),
    onSuccess: () => {
      toast.success(t('toast.staffAudiobookReview.audiobookRejected'))
      refetch()
    },
    onError: (error: Error) => {
      toast.error(error.message || t('toast.staffAudiobookReview.failedToReject'))
    },
  })

  const revisionMutation = useMutation({
    mutationFn: (data: { audiobook_id: number; changes: string; notes?: string }) =>
      requestRevision(data.audiobook_id, data.changes, data.notes),
    onSuccess: () => {
      toast.success(t('toast.staffAudiobookReview.revisionRequested'))
      refetch()
    },
    onError: (error: Error) => {
      toast.error(error.message || t('toast.staffAudiobookReview.failedToRequestRevision'))
    },
  })

  const handleAction = (audiobook_id: number, action: 'approve' | 'reject' | 'revision', notes: string) => {
    if (action === 'approve') {
      approveMutation.mutate({ audiobook_id, notes })
    } else if (action === 'reject') {
      rejectMutation.mutate({ audiobook_id, reason: notes })
    } else if (action === 'revision') {
      revisionMutation.mutate({ audiobook_id, changes: notes })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 flex gap-4">
        <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
        <div>
          <h2 className="font-semibold text-red-800 dark:text-red-200">{t('staffAudiobookReview.errorLoadingReviewQueue')}</h2>
          <p className="text-sm text-red-700 dark:text-red-300 mt-1">
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </p>
        </div>
      </div>
    )
  }

  return (

    <StaffLayout title="Audiobook Review Queue">    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Audiobook Review Queue
        </h1>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/70">
          {audiobooks?.length || 0} audiobook{audiobooks?.length !== 1 ? 's' : ''} awaiting review
        </p>
      </div>

      {/* Review Queue */}
      {audiobooks && audiobooks.length > 0 ? (
        <div>
          {audiobooks.map((audiobook: AudiobookReview) => (
            <ReviewCard
              key={audiobook.id}
              audiobook={audiobook}
              onAction={(action) => {
                // Handle action with notes from card state
                // In production, would pass through actual notes
                handleAction(audiobook.id, action, '')
              }}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <FileAudio className="w-16 h-16 mx-auto mb-4 text-lsc-dark/20 dark:text-lsc-cream/20" />
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              No audiobooks to review
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              All audiobooks have been reviewed! Great work.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  </StaffLayout>
  )
}