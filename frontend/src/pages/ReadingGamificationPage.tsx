import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Trophy,
  Award,
  Users,
  Clock,
  BookOpen,
  TrendingUp,
  Medal,
  Star,
  Flame,
  Target,
  ChevronRight,
  Loader2,
  Calendar,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getReadingBalance,
  getMyReadingStats,
  getReadingAchievements,
  getCommunityReadingData,
  getReadingLeaderboard,
  logReading,
  type ReadingBalance,
  type ReadingStats,
  type ReadingAchievement,
  type CommunityReadingData,
  type LeaderboardEntry,
} from '@/api/reading-gamification-api'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'

type TabType = 'overview' | 'leaderboard' | 'achievements' | 'community'
type LeaderboardPeriod = 'day' | 'week' | 'month' | 'year' | 'all'

export default function ReadingGamificationPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<LeaderboardPeriod>('month')
  const [showLogModal, setShowLogModal] = useState(false)
  const [logMinutes, setLogMinutes] = useState('')
  const [logBookTitle, setLogBookTitle] = useState('')
  const [logNotes, setLogNotes] = useState('')

  // Queries
  const { data: balance, isLoading: loadingBalance } = useQuery({
    queryKey: ['reading', 'balance'],
    queryFn: getReadingBalance,
    enabled: !!user,
  })

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['reading', 'my-stats'],
    queryFn: getMyReadingStats,
    enabled: !!user && activeTab === 'overview',
  })

  const { data: achievements, isLoading: loadingAchievements } = useQuery({
    queryKey: ['reading', 'achievements'],
    queryFn: getReadingAchievements,
    enabled: activeTab === 'achievements',
  })

  const { data: community, isLoading: loadingCommunity } = useQuery({
    queryKey: ['reading', 'community'],
    queryFn: getCommunityReadingData,
    enabled: activeTab === 'community',
  })

  const { data: leaderboard, isLoading: loadingLeaderboard } = useQuery({
    queryKey: ['reading', 'leaderboard', leaderboardPeriod],
    queryFn: () => getReadingLeaderboard({ period: leaderboardPeriod, limit: 20 }),
    enabled: activeTab === 'leaderboard',
  })

  // Mutations
  const logMutation = useMutation({
    mutationFn: logReading,
    onSuccess: () => {
      toast.success('Reading logged!')
      queryClient.invalidateQueries({ queryKey: ['reading'] })
      setShowLogModal(false)
      setLogMinutes('')
      setLogBookTitle('')
      setLogNotes('')
    },
    onError: () => toast.error(t('readingGamification.failedToLogReading')),
  })

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    logMutation.mutate({
      minutes: parseInt(logMinutes),
      ...(logBookTitle ? { book_title: logBookTitle } : {}),
      ...(logNotes ? { notes: logNotes } : {}),
    })
  }

  const getBadgeColor = (type: string) => {
    const colors: Record<string, string> = {
      bronze: 'bg-amber-700 text-amber-100',
      silver: 'bg-earth-400 text-earth-900 dark:text-earth-50',
      gold: 'bg-yellow-500 text-yellow-900 dark:text-yellow-200',
      platinum: 'bg-purple-400 text-purple-900 dark:text-purple-200',
    }
    return colors[type] || colors.bronze
  }

  const isLoading = loadingBalance || loadingStats || loadingAchievements || loadingCommunity || loadingLeaderboard

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-100 flex items-center justify-center gap-3">
            <Trophy className="w-8 h-8 text-lsc-orange" />
            Reading Challenge
          </h1>
          <p className="text-earth-600 dark:text-earth-300 mt-2">{t('readingGamification.trackYourReadingEarnAchievements')}</p>
        </div>

        {/* Quick Stats & Log Button */}
        {user && balance && (
          <div className="mb-8 bg-gradient-to-r from-lsc-orange to-orange-600 rounded-xl p-6 text-white">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-orange-200 text-sm">Total Minutes</p>
                  <p className="text-3xl font-bold">{balance.total_minutes.toLocaleString()}</p>
                </div>
                <div className="text-center">
                  <p className="text-orange-200 text-sm">Available</p>
                  <p className="text-3xl font-bold">{balance.available_minutes.toLocaleString()}</p>
                </div>
                {balance.fine_reduction_value > 0 && (
                  <div className="text-center">
                    <p className="text-orange-200 text-sm">Fine Credit</p>
                    <p className="text-3xl font-bold">${balance.fine_reduction_value.toFixed(2)}</p>
                  </div>
                )}
              </div>
              <button
                onClick={() => setShowLogModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-earth-800 text-lsc-orange rounded-lg font-semibold hover:bg-orange-100 transition-colors"
              >
                <Clock className="w-5 h-5" />
                Log Reading
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex justify-center gap-2 mb-8">
          {[
            { id: 'overview' as const, label: 'My Stats', icon: TrendingUp },
            { id: 'leaderboard' as const, label: 'Leaderboard', icon: Trophy },
            { id: 'achievements' as const, label: 'Achievements', icon: Award },
            { id: 'community' as const, label: 'Community', icon: Users },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-lsc-orange text-white'
                  : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {loadingStats ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : stats ? (
              <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-earth-100 dark:bg-earth-800/30">
                        <Clock className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                      </div>
                      <div>
                        <p className="text-sm text-earth-600 dark:text-earth-300">Total Minutes</p>
                        <p className="text-xl font-bold text-earth-900 dark:text-earth-100">{stats.total_minutes.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-green-100 dark:bg-green-900/30">
                        <BookOpen className="w-5 h-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <p className="text-sm text-earth-600 dark:text-earth-300">Books Read</p>
                        <p className="text-xl font-bold text-earth-900 dark:text-earth-100">{stats.total_books}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-orange-100 dark:bg-orange-900/30">
                        <Flame className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div>
                        <p className="text-sm text-earth-600 dark:text-earth-300">Current Streak</p>
                        <p className="text-xl font-bold text-earth-900 dark:text-earth-100">{stats.current_streak} days</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-purple-100 dark:bg-purple-900/30">
                        <Target className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <p className="text-sm text-earth-600 dark:text-earth-300">Avg/Day</p>
                        <p className="text-xl font-bold text-earth-900 dark:text-earth-100">{stats.avg_minutes_per_day.toFixed(0)} min</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Monthly Progress */}
                <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-6">
                  <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-lsc-orange" />
                    Reading by Month
                  </h3>
                  <div className="space-y-3">
                    {stats.reading_by_month?.slice(-6).map((month) => (
                      <div key={month.month} className="flex items-center gap-4">
                        <span className="w-20 text-sm text-earth-600 dark:text-earth-300">{month.month}</span>
                        <div className="flex-1 bg-earth-200 dark:bg-earth-700 rounded-full h-4">
                          <div
                            className="bg-lsc-orange h-4 rounded-full"
                            style={{ width: `${Math.min(100, (month.minutes / Math.max(...stats.reading_by_month.map(m => m.minutes))) * 100)}%` }}
                          />
                        </div>
                        <span className="w-20 text-right text-sm font-medium text-earth-900 dark:text-earth-100">
                          {month.minutes.toLocaleString()} min
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Favorite Genres */}
                {stats.favorite_genres && stats.favorite_genres.length > 0 && (
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-6">
                    <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-4">Favorite Genres</h3>
                    <div className="flex flex-wrap gap-2">
                      {stats.favorite_genres.map((genre) => (
                        <span key={genre} className="px-3 py-1 bg-lsc-orange/20 text-lsc-orange rounded-full text-sm">
                          {genre}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-earth-600 dark:text-earth-300">{t('readingGamification.logInToSeeYour')}</p>
              </div>
            )}
          </>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700">
            <div className="p-4 border-b border-earth-200 dark:border-earth-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100">Top Readers</h3>
              <select
                value={leaderboardPeriod}
                onChange={(e) => setLeaderboardPeriod(e.target.value as LeaderboardPeriod)}
                className="px-3 py-1.5 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100 text-sm"
              >
                <option value="day">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
                <option value="all">All Time</option>
              </select>
            </div>

            {loadingLeaderboard ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : (
              <div className="divide-y divide-earth-200 dark:divide-earth-700">
                {leaderboard?.map((entry, index) => (
                  <div
                    key={entry.user_id}
                    className={`p-4 flex items-center gap-4 ${entry.user_id === user?.id ? 'bg-lsc-orange/10' : ''}`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                      index === 0 ? 'bg-yellow-500 text-yellow-900 dark:text-yellow-200' :
                      index === 1 ? 'bg-earth-400 text-earth-900 dark:text-earth-50' :
                      index === 2 ? 'bg-amber-600 text-amber-100' :
                      'bg-earth-200 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
                    }`}>
                      {entry.rank}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-earth-900 dark:text-earth-100">{entry.user_name}</p>
                      <div className="flex items-center gap-3 text-sm text-earth-600 dark:text-earth-300">
                        <span>{entry.books_completed} books</span>
                        <span>{entry.achievements_count} badges</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-lsc-orange">{entry.minutes_read.toLocaleString()}</p>
                      <p className="text-xs text-earth-600 dark:text-earth-300">minutes</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Achievements Tab */}
        {activeTab === 'achievements' && (
          <>
            {loadingAchievements ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {achievements?.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`bg-white dark:bg-earth-800 rounded-lg shadow-sm border p-5 ${
                      achievement.earned_at
                        ? 'border-lsc-orange'
                        : 'border-earth-200 dark:border-earth-700 opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                        achievement.earned_at ? getBadgeColor(achievement.badge_type) : 'bg-earth-200 dark:bg-earth-700'
                      }`}>
                        <Medal className={`w-7 h-7 ${achievement.earned_at ? '' : 'text-earth-500 dark:text-earth-300'}`} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-earth-900 dark:text-earth-100">{achievement.name}</h4>
                        <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{achievement.description}</p>
                        {achievement.earned_at ? (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-2 flex items-center gap-1">
                            <Star className="w-3 h-3" />
                            Earned {new Date(achievement.earned_at).toLocaleDateString()}
                          </p>
                        ) : (
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-xs text-earth-600 dark:text-earth-300 mb-1">
                              <span>Progress</span>
                              <span>{achievement.progress_percentage}%</span>
                            </div>
                            <div className="bg-earth-200 dark:bg-earth-700 rounded-full h-2">
                              <div
                                className="bg-lsc-orange h-2 rounded-full"
                                style={{ width: `${achievement.progress_percentage}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Community Tab */}
        {activeTab === 'community' && (
          <>
            {loadingCommunity ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : community ? (
              <div className="space-y-6">
                {/* Community Goal Progress */}
                <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-6">
                  <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-4">Community Reading Goal</h3>
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-earth-600 dark:text-earth-300">
                        {community.community_progress.toLocaleString()} / {community.community_goal.toLocaleString()} minutes
                      </span>
                      <span className="font-medium text-earth-900 dark:text-earth-100">
                        {((community.community_progress / community.community_goal) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="bg-earth-200 dark:bg-earth-700 rounded-full h-4">
                      <div
                        className="bg-gradient-to-r from-lsc-orange to-orange-500 h-4 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (community.community_progress / community.community_goal) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Community Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5 text-center">
                    <div className="w-12 h-12 rounded-full bg-earth-100 dark:bg-earth-800/30 mx-auto mb-3 flex items-center justify-center">
                      <Clock className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
                    </div>
                    <p className="text-2xl font-bold text-earth-900 dark:text-earth-100">{community.total_community_minutes.toLocaleString()}</p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Total Minutes Read</p>
                  </div>
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5 text-center">
                    <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 mx-auto mb-3 flex items-center justify-center">
                      <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
                    </div>
                    <p className="text-2xl font-bold text-earth-900 dark:text-earth-100">{community.total_readers}</p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Total Readers</p>
                  </div>
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5 text-center">
                    <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900/30 mx-auto mb-3 flex items-center justify-center">
                      <Flame className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                    </div>
                    <p className="text-2xl font-bold text-earth-900 dark:text-earth-100">{community.active_readers_today}</p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Active Today</p>
                  </div>
                </div>

                {/* Recent Milestones */}
                {community.recent_milestones && community.recent_milestones.length > 0 && (
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-6">
                    <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-4 flex items-center gap-2">
                      <Star className="w-5 h-5 text-lsc-orange" />
                      Recent Achievements
                    </h3>
                    <div className="space-y-3">
                      {community.recent_milestones.map((milestone, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <Award className="w-5 h-5 text-lsc-orange" />
                            <div>
                              <p className="font-medium text-earth-900 dark:text-earth-100">{milestone.user_name}</p>
                              <p className="text-sm text-earth-600 dark:text-earth-300">{milestone.milestone}</p>
                            </div>
                          </div>
                          <span className="text-xs text-earth-500 dark:text-earth-300">{new Date(milestone.achieved_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </>
        )}

        {/* Log Reading Modal */}
        {showLogModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-earth-800 rounded-lg max-w-md w-full">
              <div className="p-4 border-b border-earth-200 dark:border-earth-700">
                <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100">Log Reading Time</h3>
              </div>
              <form onSubmit={handleLogSubmit} className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Minutes Read *</label>
                  <input
                    type="number"
                    value={logMinutes}
                    onChange={(e) => setLogMinutes(e.target.value)}
                    required
                    min="1"
                    placeholder="30"
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Book Title (optional)</label>
                  <input
                    type="text"
                    value={logBookTitle}
                    onChange={(e) => setLogBookTitle(e.target.value)}
                    placeholder={t('readingGamification.whatAreYouReading')}
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Notes (optional)</label>
                  <textarea
                    value={logNotes}
                    onChange={(e) => setLogNotes(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  />
                </div>
              </form>
              <div className="p-4 border-t border-earth-200 dark:border-earth-700 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 text-earth-700 dark:text-earth-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogSubmit}
                  disabled={logMutation.isPending || !logMinutes}
                  className="px-4 py-2 rounded-lg bg-lsc-orange text-white hover:bg-lsc-orange/90 disabled:opacity-50"
                >
                  {logMutation.isPending ? <Loader2 className="w-5 h-5 motion-safe:animate-spin" /> : 'Log Reading'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
