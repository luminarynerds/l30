import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Clock,
  Loader2,
  BookOpen,
  Trophy,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Star,
  Sparkles,
  Timer,
  PenLine,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import {
  getReadingMinutesStatus,
  logReadingTime,
  getReadingLeaderboard,
  type ReadingMinutesStatus,
  type LeaderboardEntry,
} from '@/api/reading-minutes-api'
import { useTranslation } from '@/i18n'

type ViewTab = 'status' | 'log' | 'leaderboard'

export default function ReadingMinutesPage(): React.ReactElement {
  const { t } = useTranslation()
  const { token, isAuthenticated, user } = useAuth()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<ViewTab>('status')
  const [minutes, setMinutes] = useState<number>(15)
  const [note, setNote] = useState<string>('')

  // Fetch reading minutes status
  const {
    data: status,
    isLoading: isLoadingStatus,
    error: statusError,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: ['reading-minutes-status'],
    queryFn: () => (token ? getReadingMinutesStatus(token) : Promise.reject('No token')),
    enabled: isAuthenticated && !!token,
  })

  // Fetch leaderboard
  const {
    data: leaderboard,
    isLoading: isLoadingLeaderboard,
    error: leaderboardError,
  } = useQuery({
    queryKey: ['reading-minutes-leaderboard'],
    queryFn: () => (token ? getReadingLeaderboard(token) : Promise.reject('No token')),
    enabled: isAuthenticated && !!token && activeTab === 'leaderboard',
  })

  // Log reading mutation
  const logMutation = useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Not authenticated')
      return logReadingTime(token, { minutes, note: note.trim() || undefined })
    },
    onSuccess: (data) => {
      toast.success(data.message)
      queryClient.invalidateQueries({ queryKey: ['reading-minutes-status'] })
      queryClient.invalidateQueries({ queryKey: ['reading-minutes-leaderboard'] })
      setMinutes(15)
      setNote('')
      setActiveTab('status')
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // Not authenticated view
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-brand-dark dark:via-earth-800 dark:to-brand-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Clock className="w-16 h-16 text-brand-dark/70 dark:text-brand-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2">
            Reading Minutes
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Please log in to view and track your reading minutes.
          </p>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'status' as const, label: 'My Status', icon: TrendingUp },
    { id: 'log' as const, label: 'Log Reading', icon: PenLine },
    { id: 'leaderboard' as const, label: 'Leaderboard', icon: Trophy },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-brand-accent/10 via-brand-cream to-brand-accent/5 dark:from-brand-surface/50 dark:via-earth-800 dark:to-brand-surface/30 rounded-xl p-6 md:p-8">
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
                Reading Minutes
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 max-w-xl">
                Track your reading time to clear any owed minutes. Read, log, and climb the leaderboard!
              </p>
            </div>

            {/* Quick stats */}
            {status && !status.is_clear && (
              <div className="flex gap-3">
                <div className="bg-brand-white/80 dark:bg-earth-800/80 backdrop-blur-sm rounded-xl p-3 text-center min-w-[80px]">
                  <div className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
                    {status.minutes_remaining}
                  </div>
                  <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Remaining</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Decorative elements */}
        <div
          className="absolute top-0 right-0 w-64 h-64 bg-brand-accent/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-0 left-0 w-48 h-48 bg-brand-accent/5 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"
          aria-hidden="true"
        />
      </div>

      {/* Info banner */}
      <div className="bg-brand-cream dark:bg-brand-surface/30 border border-brand-border dark:border-brand-surface rounded-xl p-4 flex gap-3">
        <AlertCircle
          className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
          <p className="font-medium text-brand-dark dark:text-brand-cream mb-1">How it works:</p>
          <ul className="space-y-1 text-xs list-disc list-inside">
            <li>{t('readingMinutes.insteadOfFinesYoungReaders')}</li>
            <li>{t('readingMinutes.logYourReadingTimeMinutes')}</li>
            <li>{t('readingMinutes.trackYourProgressAndSee')}</li>
            <li>{t('readingMinutes.onceYouVeLoggedEnough')}</li>
          </ul>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-brand-cream dark:bg-earth-800 rounded-xl">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
                isActive
                  ? 'bg-brand-accent text-white shadow-md'
                  : 'text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-white dark:hover:bg-brand-surface'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Content */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
        {/* Status Tab */}
        {activeTab === 'status' && (
          <StatusView
            status={status}
            isLoading={isLoadingStatus}
            error={statusError}
            onRefresh={refetchStatus}
            onLogReading={() => setActiveTab('log')}
          />
        )}

        {/* Log Reading Tab */}
        {activeTab === 'log' && (
          <LogReadingView
            status={status}
            minutes={minutes}
            setMinutes={setMinutes}
            note={note}
            setNote={setNote}
            isSubmitting={logMutation.isPending}
            onSubmit={() => logMutation.mutate()}
          />
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <LeaderboardView
            leaderboard={leaderboard}
            isLoading={isLoadingLeaderboard}
            error={leaderboardError}
            currentUserId={user?.id}
          />
        )}
      </div>
    </div>
  )
}

// Status View Component
function StatusView({
  status,
  isLoading,
  error,
  onRefresh,
  onLogReading,
}: {
  status?: ReadingMinutesStatus
  isLoading: boolean
  error: Error | null
  onRefresh: () => void
  onLogReading: () => void
}): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent mb-4" />
        <p className="text-brand-dark/70 dark:text-brand-cream/80">Loading your status...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" aria-hidden="true" />
        <p className="text-red-600 dark:text-red-400 mb-4">{t('readingMinutes.failedToLoadReadingMinutes')}</p>
        <button
          onClick={onRefresh}
          className="px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
        >
          Try Again
        </button>
      </div>
    )
  }

  if (!status) {
    return (
      <div className="text-center py-12">
        <Clock className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" aria-hidden="true" />
        <p className="text-brand-dark/70 dark:text-brand-cream/80">No status available</p>
      </div>
    )
  }

  // All caught up view
  if (status.is_clear) {
    return (
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full mb-6">
          <Sparkles className="w-10 h-10 text-green-600 dark:text-green-400" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">
          You're All Caught Up!
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6 max-w-md mx-auto">
          {status.message}
        </p>

        {status.minutes_logged > 0 && (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-cream dark:bg-brand-surface/30 rounded-full text-sm">
            <BookOpen className="w-4 h-4 text-brand-accent" aria-hidden="true" />
            <span className="text-brand-dark dark:text-brand-cream">
              Total logged: <strong>{status.minutes_logged} minutes</strong>
            </span>
          </div>
        )}
      </div>
    )
  }

  // Has minutes to pay off
  const progressPercent = Math.min(
    100,
    status.minutes_owed > 0 ? (status.minutes_logged / status.minutes_owed) * 100 : 0
  )

  return (
    <div className="space-y-6">
      {/* Progress card */}
      <div className="bg-gradient-to-br from-brand-accent/5 to-brand-cream dark:from-brand-surface/30 dark:to-earth-700 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Timer className="w-6 h-6 text-brand-accent" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">Your Progress</h2>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-3 bg-brand-white/50 dark:bg-earth-800/50 rounded-xl">
            <div className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
              {status.minutes_owed}
            </div>
            <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Minutes Owed</div>
          </div>
          <div className="text-center p-3 bg-brand-white/50 dark:bg-earth-800/50 rounded-xl">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {status.minutes_logged}
            </div>
            <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Minutes Logged</div>
          </div>
          <div className="text-center p-3 bg-brand-white/50 dark:bg-earth-800/50 rounded-xl">
            <div className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
              {status.minutes_remaining}
            </div>
            <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Remaining</div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-brand-dark/70 dark:text-brand-cream/70">Progress</span>
            <span className="font-medium text-brand-dark dark:text-brand-cream">
              {progressPercent.toFixed(0)}%
            </span>
          </div>
          <div className="h-4 bg-brand-cream dark:bg-brand-surface/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-accent to-brand-accent-light rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${progressPercent.toFixed(0)}% of reading minutes completed`}
            />
          </div>
        </div>
      </div>

      {/* Message */}
      <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl">
        <p className="text-brand-dark dark:text-brand-cream">{status.message}</p>
      </div>

      {/* CTA */}
      <button
        onClick={onLogReading}
        className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-semibold transition-colors shadow-md hover:shadow-lg"
      >
        <BookOpen className="w-5 h-5" aria-hidden="true" />
        Log Reading Time
      </button>
    </div>
  )
}

// Log Reading View Component
function LogReadingView({
  status,
  minutes,
  setMinutes,
  note,
  setNote,
  isSubmitting,
  onSubmit,
}: {
  status?: ReadingMinutesStatus
  minutes: number
  setMinutes: (m: number) => void
  note: string
  setNote: (n: string) => void
  isSubmitting: boolean
  onSubmit: () => void
}): React.ReactElement {
  const canLog = status && !status.is_clear && status.minutes_remaining > 0

  // Quick select options
  const quickMinutes = [5, 15, 30, 45, 60, 90, 120]

  if (!canLog) {
    return (
      <div className="text-center py-12">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" aria-hidden="true" />
        <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">
          Nothing to Log
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          You don't have any reading minutes to pay off. You're all caught up!
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-2">
          Log Your Reading Time
        </h2>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
          How many minutes did you read? Be honest - this is based on the honor system.
        </p>
      </div>

      {/* Quick select buttons */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
          Quick Select
        </label>
        <div className="flex flex-wrap gap-2">
          {quickMinutes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMinutes(m)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                minutes === m
                  ? 'bg-brand-accent text-white shadow-md'
                  : 'bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream hover:bg-brand-border dark:hover:bg-brand-surface/80'
              }`}
            >
              {m} min
            </button>
          ))}
        </div>
      </div>

      {/* Custom minutes input */}
      <div className="space-y-2">
        <label
          htmlFor="minutes-input"
          className="block text-sm font-medium text-brand-dark dark:text-brand-cream"
        >
          Or enter custom minutes (5-120)
        </label>
        <input
          id="minutes-input"
          type="number"
          min={5}
          max={120}
          value={minutes}
          onChange={(e) => setMinutes(Math.min(120, Math.max(5, parseInt(e.target.value) || 5)))}
          className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
        />
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
          You have {status?.minutes_remaining} minutes remaining. Logging {minutes} minutes.
        </p>
      </div>

      {/* Note input */}
      <div className="space-y-2">
        <label
          htmlFor="note-input"
          className="block text-sm font-medium text-brand-dark dark:text-brand-cream"
        >
          Note (optional)
        </label>
        <textarea
          id="note-input"
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 200))}
          placeholder={t('readingMinutes.whatDidYouReadAny')}
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
        />
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 text-right">
          {note.length}/200 characters
        </p>
      </div>

      {/* Submit button */}
      <button
        onClick={onSubmit}
        disabled={isSubmitting || minutes < 5 || minutes > 120}
        className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-semibold transition-colors shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
            Logging...
          </>
        ) : (
          <>
            <CheckCircle className="w-5 h-5" aria-hidden="true" />
            Log {minutes} Minutes
          </>
        )}
      </button>

      {/* Honor system reminder */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
        <p className="text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2">
          <Star className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Honor System:</strong> We trust you to log your actual reading time. Reading is
            its own reward - enjoy your books!
          </span>
        </p>
      </div>
    </div>
  )
}

// Leaderboard View Component
function LeaderboardView({
  leaderboard,
  isLoading,
  error,
  currentUserId,
}: {
  leaderboard?: LeaderboardEntry[]
  isLoading: boolean
  error: Error | null
  currentUserId?: number
}): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent mb-4" />
        <p className="text-brand-dark/70 dark:text-brand-cream/80">Loading leaderboard...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" aria-hidden="true" />
        <p className="text-red-600 dark:text-red-400">{t('readingMinutes.failedToLoadLeaderboard')}</p>
      </div>
    )
  }

  if (!leaderboard || leaderboard.length === 0) {
    return (
      <div className="text-center py-12">
        <Trophy className="w-16 h-16 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" aria-hidden="true" />
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-2">
          No Readers Yet
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          Be the first to log reading minutes and appear on the leaderboard!
        </p>
      </div>
    )
  }

  const getMedalColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-yellow-400 text-yellow-900 dark:text-yellow-200'
      case 2:
        return 'bg-earth-300 text-earth-700 dark:text-earth-200'
      case 3:
        return 'bg-amber-600 text-amber-100'
      default:
        return 'bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-1">
          Top Readers
        </h2>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
          See who's reading the most in our community
        </p>
      </div>

      {/* Top 3 podium */}
      {leaderboard.length >= 3 && (
        <div className="flex justify-center items-end gap-4 pb-4">
          {/* 2nd place */}
          <div className="text-center">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-2 ${getMedalColor(
                2
              )}`}
            >
              2
            </div>
            <p className="text-sm font-medium text-brand-dark dark:text-brand-cream truncate max-w-[80px]">
              {leaderboard[1]!.name}
            </p>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
              {leaderboard[1]!.minutes_logged} min
            </p>
          </div>

          {/* 1st place */}
          <div className="text-center -mt-4">
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-2 shadow-lg ${getMedalColor(
                1
              )}`}
            >
              <Trophy className="w-8 h-8" />
            </div>
            <p className="text-sm font-bold text-brand-dark dark:text-brand-cream truncate max-w-[100px]">
              {leaderboard[0]!.name}
            </p>
            <p className="text-xs text-brand-accent font-medium">
              {leaderboard[0]!.minutes_logged} min
            </p>
          </div>

          {/* 3rd place */}
          <div className="text-center">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-2 ${getMedalColor(
                3
              )}`}
            >
              3
            </div>
            <p className="text-sm font-medium text-brand-dark dark:text-brand-cream truncate max-w-[80px]">
              {leaderboard[2]!.name}
            </p>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
              {leaderboard[2]!.minutes_logged} min
            </p>
          </div>
        </div>
      )}

      {/* Full list */}
      <div className="space-y-2">
        {leaderboard.map((entry) => (
          <div
            key={entry.rank}
            className={`flex items-center gap-4 p-4 rounded-xl transition-colors ${
              entry.is_you
                ? 'bg-brand-accent/10 dark:bg-brand-accent/20 border-2 border-brand-accent'
                : 'bg-brand-cream dark:bg-brand-surface/30 hover:bg-brand-border dark:hover:bg-brand-surface/50'
            }`}
          >
            {/* Rank */}
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${getMedalColor(
                entry.rank
              )}`}
            >
              {entry.rank <= 3 ? (
                entry.rank === 1 ? (
                  <Trophy className="w-5 h-5" />
                ) : (
                  entry.rank
                )
              ) : (
                entry.rank
              )}
            </div>

            {/* Name */}
            <div className="flex-1 min-w-0">
              <p
                className={`font-medium truncate ${
                  entry.is_you
                    ? 'text-brand-accent dark:text-brand-accent-light'
                    : 'text-brand-dark dark:text-brand-cream'
                }`}
              >
                {entry.name}
                {entry.is_you && (
                  <span className="ml-2 text-xs bg-brand-accent text-white px-2 py-0.5 rounded-full">
                    You
                  </span>
                )}
              </p>
            </div>

            {/* Minutes */}
            <div className="text-right">
              <p className="font-bold text-brand-dark dark:text-brand-cream">
                {entry.minutes_logged.toLocaleString()}
              </p>
              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">minutes</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
