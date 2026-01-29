import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { BookOpen, Loader2, Info, Trophy, Clock, Users, Filter, X, ChevronRight, Award, TrendingUp, Flame } from 'lucide-react'
import { getReadingPrograms, type ReadingProgramFilters } from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import ProgramCard from '@/components/ProgramCard'
import ProgramFilters, { type SortOption } from '@/components/ProgramFilters'
import ProgramRegistrationModal from '@/components/ProgramRegistrationModal'
import { getMyRegistrations, type ReadingProgram, type ReadingRegistration } from '@/services/api'
import { ProgramCardSkeletonGrid } from '@/components/skeletons/ProgramCardSkeleton'

export default function ReadingProgramsPage(): React.ReactElement {
  const { token, isAuthenticated, user } = useAuth()
  const [filters, setFilters] = useState<ReadingProgramFilters>({ active_only: true })
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('popular')
  const [selectedProgram, setSelectedProgram] = useState<ReadingProgram | null>(null)
  const [detailProgram, setDetailProgram] = useState<ReadingProgram | null>(null)
  const [showMobileFilters, setShowMobileFilters] = useState(false)

  // Fetch programs
  const { data: programsData, isLoading: isLoadingPrograms, error: programsError } = useQuery({
    queryKey: ['reading-programs', filters],
    queryFn: () => getReadingPrograms(filters),
  })

  // Fetch user registrations if authenticated
  const { data: myRegistrations = [] } = useQuery({
    queryKey: ['my-registrations'],
    queryFn: () => (token ? getMyRegistrations(token) : Promise.resolve([])),
    enabled: isAuthenticated && !!token,
  })

  // Create a map for quick registration lookup
  const registrationMap = useMemo(() => {
    const map = new Map<number, ReadingRegistration>()
    myRegistrations.forEach((reg) => map.set(reg.program_id, reg))
    return map
  }, [myRegistrations])

  const registeredProgramIds = new Set((myRegistrations || []).map((reg) => reg.program_id))

  // Filter and sort programs
  const programs = useMemo(() => {
    let filtered = Array.isArray(programsData) ? programsData.map((program) => ({
      ...program,
      isUserRegistered: registeredProgramIds.has(program.id),
    })) : []

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter((p) => p.name.toLowerCase().includes(query) || p.description?.toLowerCase().includes(query))
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'popular':
          return b.registration_count - a.registration_count
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        case 'ending_soon':
          return new Date(a.end_date).getTime() - new Date(b.end_date).getTime()
        case 'alphabetical':
          return a.name.localeCompare(b.name)
        default:
          return 0
      }
    })

    return filtered
  }, [programsData, registeredProgramIds, searchQuery, sortBy])

  const activePrograms = programs.filter((p) => !p.isUserRegistered)
  const joinedPrograms = programs.filter((p) => p.isUserRegistered)

  // Calculate user stats
  const userStats = useMemo(() => {
    const totalBooks = myRegistrations.reduce((sum, reg) => sum + reg.total_books, 0)
    const totalMinutes = myRegistrations.reduce((sum, reg) => sum + reg.total_minutes, 0)
    const totalPrograms = myRegistrations.length
    const avgProgress = totalPrograms > 0
      ? Math.round(myRegistrations.reduce((sum, reg) => sum + reg.progress_percentage, 0) / totalPrograms)
      : 0
    return { totalBooks, totalMinutes, totalPrograms, avgProgress }
  }, [myRegistrations])

  // Find featured program (most popular active one)
  const featuredProgram = useMemo(() => {
    const active = activePrograms.filter((p) => p.is_active && p.registration_count >= 5)
    return active.sort((a, b) => b.registration_count - a.registration_count)[0]
  }, [activePrograms])

  return (
    <div className="space-y-6">
      {/* Hero section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-lsc-orange/10 via-lsc-cream to-lsc-orange/5 dark:from-lsc-brown/50 dark:via-earth-800 dark:to-lsc-brown/30 rounded-3xl p-6 md:p-8">
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                Reading Programs
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-xl">
                Join reading challenges, track your progress, and earn achievements. Find the perfect program for your reading goals.
              </p>
            </div>

            {/* User stats (if logged in and has registrations) */}
            {isAuthenticated && userStats.totalPrograms > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-lsc-white/80 dark:bg-earth-800/80 backdrop-blur-sm rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{userStats.totalPrograms}</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Programs</div>
                </div>
                <div className="bg-lsc-white/80 dark:bg-earth-800/80 backdrop-blur-sm rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{userStats.totalBooks}</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Books Read</div>
                </div>
                <div className="bg-lsc-white/80 dark:bg-earth-800/80 backdrop-blur-sm rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{userStats.totalMinutes}</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Minutes</div>
                </div>
                <div className="bg-lsc-white/80 dark:bg-earth-800/80 backdrop-blur-sm rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{userStats.avgProgress}%</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Avg Progress</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-lsc-orange/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-lsc-orange/5 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" aria-hidden="true" />
      </div>

      {/* Info banner - Neurodivergent friendly */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/30 border border-lsc-border dark:border-lsc-brown rounded-2xl p-4 flex gap-3">
        <Info className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
          <p className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">How it works:</p>
          <ul className="space-y-1 text-xs list-disc list-inside">
            <li>Find a program that matches your interests and reading goals</li>
            <li>Join to start tracking your reading activity</li>
            <li>Log your reading entries to see progress and earn badges</li>
            <li>Compare your progress with other participants</li>
          </ul>
        </div>
      </div>

      {/* Featured program */}
      {featuredProgram && !joinedPrograms.some((p) => p.id === featuredProgram.id) && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Featured Program
            </h2>
          </div>
          <div className="max-w-2xl">
            <ProgramCard
              program={featuredProgram}
              isRegistered={false}
              onRegister={
                isAuthenticated
                  ? setSelectedProgram
                  : () => toast.error('Please log in to join a program')
              }
              onClick={() => setDetailProgram(featuredProgram)}
              isFeatured={true}
            />
          </div>
        </div>
      )}

      {/* Mobile filter toggle */}
      <div className="lg:hidden">
        <button
          onClick={() => setShowMobileFilters(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl text-sm font-medium text-lsc-dark dark:text-lsc-cream"
        >
          <Filter className="w-4 h-4" aria-hidden="true" />
          Filters & Search
          {(filters.program_type || searchQuery) && (
            <span className="ml-1 px-1.5 py-0.5 bg-lsc-orange text-white text-xs rounded-full">
              {[filters.program_type, searchQuery].filter(Boolean).length}
            </span>
          )}
        </button>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar filters - Desktop */}
        <aside className="hidden lg:block lg:col-span-1" aria-label="Program filters">
          <div className="sticky top-4 bg-lsc-white dark:bg-earth-800 rounded-2xl p-4 border border-lsc-border dark:border-earth-700">
            <ProgramFilters
              filters={filters}
              onChange={setFilters}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
            />
          </div>
        </aside>

        {/* Programs grid */}
        <div className="lg:col-span-3">
          <div className="space-y-8">
            {/* Joined programs section */}
            {joinedPrograms.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Trophy className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                    Your Programs ({joinedPrograms.length})
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {joinedPrograms.map((program) => (
                    <div key={program.id} className="relative">
                      <ProgramCard
                        program={program}
                        isRegistered={true}
                        registration={registrationMap.get(program.id)}
                        onRegister={() => {}}
                        onClick={() => setDetailProgram(program)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Available programs section */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                    Available Programs {activePrograms.length > 0 && `(${activePrograms.length})`}
                  </h2>
                </div>
                {searchQuery && (
                  <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                    Searching for "{searchQuery}"
                  </span>
                )}
              </div>

              {isLoadingPrograms ? (
                <div className="space-y-4">
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Loading programs...</p>
                  <ProgramCardSkeletonGrid count={4} />
                </div>
              ) : programsError ? (
                <div className="text-center text-red-500 dark:text-red-400 py-12">
                  <p className="mb-2">Unable to load reading programs right now.</p>
                  <p className="text-sm">Please refresh the page or try again in a few minutes.</p>
                </div>
              ) : activePrograms.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
                  {activePrograms
                    .filter((p) => p.id !== featuredProgram?.id) // Don't show featured twice
                    .map((program) => (
                      <ProgramCard
                        key={program.id}
                        program={program}
                        isRegistered={false}
                        onRegister={
                          isAuthenticated
                            ? setSelectedProgram
                            : () => toast.error('Please log in to join a program')
                        }
                        onClick={() => setDetailProgram(program)}
                      />
                    ))}
                </div>
              ) : (
                <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/80">
                  <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-50" aria-hidden="true" />
                  <p className="mb-2">
                    {searchQuery
                      ? `No programs found matching "${searchQuery}"`
                      : 'No programs available matching your filters.'}
                  </p>
                  <button
                    onClick={() => {
                      setFilters({ active_only: true })
                      setSearchQuery('')
                    }}
                    className="mt-4 text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange/80 dark:hover:text-lsc-orange/80 font-medium"
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile filter drawer */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowMobileFilters(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-lsc-white dark:bg-earth-800 shadow-xl overflow-y-auto">
            <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 p-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                Filters & Search
              </h2>
              <button
                onClick={() => setShowMobileFilters(false)}
                className="p-2 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors"
                aria-label="Close filters"
              >
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
              </button>
            </div>
            <div className="p-4">
              <ProgramFilters
                filters={filters}
                onChange={(f) => {
                  setFilters(f)
                }}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                sortBy={sortBy}
                onSortChange={setSortBy}
              />
              <button
                onClick={() => setShowMobileFilters(false)}
                className="w-full mt-6 px-4 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-semibold transition-colors"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Registration modal */}
      {selectedProgram && (
        <ProgramRegistrationModal
          program={selectedProgram}
          onClose={() => setSelectedProgram(null)}
        />
      )}

      {/* Detail modal */}
      {detailProgram && (
        <ProgramDetailModal
          program={detailProgram}
          registration={registrationMap.get(detailProgram.id)}
          onClose={() => setDetailProgram(null)}
          onRegister={(program) => {
            setDetailProgram(null)
            if (isAuthenticated) {
              setSelectedProgram(program)
            } else {
              toast.error('Please log in to join a program')
            }
          }}
          isRegistered={registeredProgramIds.has(detailProgram.id)}
        />
      )}
    </div>
  )
}

// Enhanced Detail modal component
function ProgramDetailModal({
  program,
  registration,
  onClose,
  onRegister,
  isRegistered,
}: {
  program: ReadingProgram
  registration?: ReadingRegistration
  onClose: () => void
  onRegister: (program: ReadingProgram) => void
  isRegistered: boolean
}): React.ReactElement {
  // Calculate days remaining
  const getDaysRemaining = () => {
    const now = new Date()
    const end = new Date(program.end_date)
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return diff
  }

  const daysRemaining = getDaysRemaining()
  const isEndingSoon = daysRemaining > 0 && daysRemaining <= 7

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 p-4 flex items-center justify-between">
          <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {program.name}
          </h2>
          <button
            onClick={onClose}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors touch-manipulation"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Urgency badge */}
          {isEndingSoon && program.is_active && (
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-sm font-medium rounded-xl flex items-center gap-2">
              <Clock className="w-4 h-4" aria-hidden="true" />
              {daysRemaining === 1 ? 'This program ends tomorrow!' : `Only ${daysRemaining} days left to join!`}
            </div>
          )}

          {/* Progress section for registered users */}
          {isRegistered && registration && (
            <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-cream dark:from-lsc-brown/50 dark:to-earth-700 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                <TrendingUp className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                Your Progress
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="h-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-lsc-orange to-lsc-orange-light rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(registration.progress_percentage, 100)}%` }}
                    />
                  </div>
                </div>
                <div className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                  {Math.round(registration.progress_percentage)}%
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="text-center">
                  <div className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{registration.total_books}</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Books</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{registration.total_minutes}</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Minutes</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{registration.total_pages}</div>
                  <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Pages</div>
                </div>
              </div>
            </div>
          )}

          {program.description && (
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">About this program</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{program.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Program Type</div>
              <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                {program.program_type === 'summer' ? 'Summer Reading'
                  : program.program_type === 'winter' ? 'Winter Reading'
                  : program.program_type === 'year_round' ? 'Year-Round'
                  : 'Special Challenge'}
              </div>
            </div>
            <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Age Group</div>
              <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                {program.target_age_min && program.target_age_max
                  ? `${program.target_age_min}–${program.target_age_max} years`
                  : program.age_group || 'All ages'}
              </div>
            </div>
            <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Duration</div>
              <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                {new Date(program.start_date).toLocaleDateString()} –{' '}
                {new Date(program.end_date).toLocaleDateString()}
              </div>
            </div>
            <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Reading Goal</div>
              <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                {program.reading_goal_value && program.reading_goal_type
                  ? `${program.reading_goal_value} ${program.reading_goal_type}`
                  : 'No set goal'}
              </div>
            </div>
          </div>

          {/* Program stats */}
          <div className="flex items-center gap-6 py-3 px-4 bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-xl">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                <strong>{program.registration_count}</strong> participants
              </span>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                <strong>{program.total_books_read}</strong> books read
              </span>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 min-h-[48px] border-2 border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-all font-medium shadow-sm hover:shadow touch-manipulation"
            >
              Close
            </button>
            {!isRegistered && program.is_active && (
              <button
                onClick={() => onRegister(program)}
                className="flex-1 px-4 py-3 min-h-[48px] bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl shadow-md hover:shadow-lg active:shadow-sm transition-all font-semibold touch-manipulation"
              >
                Join Program
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
