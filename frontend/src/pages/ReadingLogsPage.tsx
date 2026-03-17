import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, Loader2, TrendingUp, Award, Calendar, Trophy, Star } from 'lucide-react'
import { getMyRegistrations, getProgramProgress } from '@/api/api'
import { useAuth } from '@/contexts/AuthContext'
import ReadingLogEntryForm from '@/components/ReadingLogEntryForm'
import { useTranslation } from '@/i18n'

export default function ReadingLogsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { token, isAuthenticated } = useAuth()
  const [selectedRegistrationId, setSelectedRegistrationId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)

  // Fetch user registrations
  const { data: registrations = [], isLoading: isLoadingRegistrations, error: registrationsError } = useQuery({
    queryKey: ['my-registrations'],
    queryFn: () => (token ? getMyRegistrations(token) : Promise.resolve([])),
    enabled: isAuthenticated && !!token,
  })

  // Fetch progress for selected registration
  const selectedReg = registrations.find((r) => r.id === selectedRegistrationId)
  const { data: progress, isLoading: isLoadingProgress } = useQuery({
    queryKey: ['program-progress', selectedRegistrationId],
    queryFn: () => (token && selectedRegistrationId ? getProgramProgress(token, selectedRegistrationId) : null),
    enabled: isAuthenticated && !!token && !!selectedRegistrationId,
  })

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-brand-dark dark:via-earth-800 dark:to-brand-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <BookOpen className="w-16 h-16 text-brand-dark/70 dark:text-brand-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2">Reading Logs</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Please log in to view and manage your reading logs.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">My Reading Logs</h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          Track your reading activity across all programs
        </p>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Programs list */}
        <div className="lg:col-span-1">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
            <h2 className="font-medium text-brand-dark dark:text-brand-cream mb-4">My Programs</h2>

            {isLoadingRegistrations ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
              </div>
            ) : registrationsError ? (
              <div className="text-red-500 text-sm">{t('readingLogs.failedToLoadPrograms')}</div>
            ) : registrations.length === 0 ? (
              <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">{t('readingLogs.noProgramsJoinedYet')}</p>
                <a
                  href="/programs"
                  className="mt-3 inline-block text-brand-accent hover:text-brand-accent/80 font-medium text-sm"
                >
                  Browse programs →
                </a>
              </div>
            ) : (
              <div className="space-y-2">
                {registrations.map((reg) => (
                  <button
                    key={reg.id}
                    onClick={() => {
                      setSelectedRegistrationId(reg.id)
                      setShowForm(false)
                    }}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedRegistrationId === reg.id
                        ? 'bg-brand-accent text-white'
                        : 'bg-brand-cream dark:bg-brand-surface hover:bg-brand-border dark:hover:bg-brand-surface/80 text-brand-dark dark:text-brand-cream'
                    }`}
                  >
                    <div className="text-sm font-medium">Program {reg.program_id}</div>
                    <div className="text-xs opacity-75 mt-1">
                      {reg.progress_percentage?.toFixed(0)}% complete
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detail and form area */}
        <div className="lg:col-span-2 space-y-6">
          {selectedRegistrationId && selectedReg && progress ? (
            <>
              {/* Program details card */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 space-y-4">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                    {progress.program.name}
                  </h2>
                  {progress.program.description && (
                    <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-2">{progress.program.description}</p>
                  )}
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
                    <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Progress</div>
                    <div className="text-xl font-bold text-brand-accent dark:text-brand-accent-light mt-1">
                      {progress.completion_percentage.toFixed(0)}%
                    </div>
                  </div>

                  {progress.program.reading_goal_type === 'minutes' && (
                    <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
                      <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Minutes</div>
                      <div className="text-xl font-bold text-brand-dark dark:text-brand-cream mt-1">
                        {progress.total_minutes}
                        <span className="text-xs font-normal opacity-75">/{progress.registration.goal_target}</span>
                      </div>
                    </div>
                  )}

                  {progress.program.reading_goal_type === 'books' && (
                    <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
                      <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Books</div>
                      <div className="text-xl font-bold text-brand-dark dark:text-brand-cream mt-1">
                        {progress.total_books}
                        <span className="text-xs font-normal opacity-75">/{progress.registration.goal_target}</span>
                      </div>
                    </div>
                  )}

                  {progress.program.reading_goal_type === 'pages' && (
                    <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
                      <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Pages</div>
                      <div className="text-xl font-bold text-brand-dark dark:text-brand-cream mt-1">
                        {progress.total_pages}
                        <span className="text-xs font-normal opacity-75">/{progress.registration.goal_target}</span>
                      </div>
                    </div>
                  )}

                  <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
                    <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Days Active</div>
                    <div className="text-xl font-bold text-brand-dark dark:text-brand-cream mt-1">
                      {progress.days_participated}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-2">
                  <div className="w-full bg-brand-cream dark:bg-brand-surface/30 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-brand-accent h-full transition-all duration-300 rounded-full"
                      style={{ width: `${Math.min(progress.completion_percentage, 100)}%` }}
                      role="progressbar"
                      aria-valuenow={Math.min(progress.completion_percentage, 100)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${progress.completion_percentage.toFixed(1)}% toward goal`}
                    />
                  </div>
                </div>

                {/* Achievements */}
                {progress.achievements && progress.achievements.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-brand-border dark:border-earth-700">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-brand-accent" aria-hidden="true" />
                      <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">Achievements</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {progress.achievements.map((badge) => (
                        <div
                          key={badge.id}
                          className="px-3 py-1 bg-brand-accent/20 text-brand-accent rounded-full text-xs font-medium flex items-center gap-1"
                          title={badge.badge_description || ''}
                        >
                          <Trophy className="w-3 h-3" aria-hidden="true" />
                          {badge.badge_name}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Form toggle */}
              {!showForm && (
                <button
                  onClick={() => setShowForm(true)}
                  className="w-full px-4 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-5 h-5" />
                  Log Reading
                </button>
              )}

              {/* Entry form */}
              {showForm && (
                <ReadingLogEntryForm
                  registration={selectedReg}
                  program={progress.program}
                  onSuccess={() => {
                    setShowForm(false)
                    // Refetch progress
                  }}
                  onCancel={() => setShowForm(false)}
                />
              )}

              {/* Recent logs */}
              {progress.log_entries && progress.log_entries.length > 0 && (
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 space-y-4">
                  <h3 className="font-medium text-brand-dark dark:text-brand-cream flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-brand-accent" aria-hidden="true" />
                    Recent Logs
                  </h3>

                  <div className="space-y-3">
                    {progress.log_entries.slice(0, 5).map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg space-y-2"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            {entry.title && (
                              <div className="font-medium text-brand-dark dark:text-brand-cream flex items-center gap-1">
                                {entry.title}
                                {entry.rating && (
                                  <span className="ml-2 inline-flex items-center">
                                    {Array.from({ length: entry.rating }).map((_, i) => (
                                      <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                                    ))}
                                  </span>
                                )}
                              </div>
                            )}
                            {entry.author && (
                              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">by {entry.author}</div>
                            )}
                          </div>
                          <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
                            {new Date(entry.logged_at).toLocaleDateString()}
                          </div>
                        </div>

                        <div className="flex gap-3 text-sm">
                          {entry.minutes_read > 0 && (
                            <span className="text-brand-accent dark:text-brand-accent-light font-medium">
                              {entry.minutes_read} min
                            </span>
                          )}
                          {entry.books_read > 0 && (
                            <span className="text-brand-accent dark:text-brand-accent-light font-medium">
                              {entry.books_read} book{entry.books_read > 1 ? 's' : ''}
                            </span>
                          )}
                          {entry.pages_read > 0 && (
                            <span className="text-brand-accent dark:text-brand-accent-light font-medium">
                              {entry.pages_read} pages
                            </span>
                          )}
                        </div>

                        {entry.notes && (
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 italic">"{entry.notes}"</p>
                        )}
                      </div>
                    ))}

                    {progress.log_entries.length > 5 && (
                      <div className="text-center pt-2">
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          +{progress.log_entries.length - 5} more entries
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : selectedRegistrationId && isLoadingProgress ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
            </div>
          ) : (
            <div className="text-center py-20 text-brand-dark/70 dark:text-brand-cream/80">
              <TrendingUp className="w-16 h-16 mx-auto mb-4 opacity-50" aria-hidden="true" />
              <p>{t('readingLogs.selectAProgramToView')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
