import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { BookOpen, Loader2, Info } from 'lucide-react'
import { getReadingPrograms, type ReadingProgramFilters } from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import ProgramCard from '@/components/ProgramCard'
import ProgramFilters from '@/components/ProgramFilters'
import ProgramRegistrationModal from '@/components/ProgramRegistrationModal'
import { getMyRegistrations, type ReadingProgram } from '@/services/api'
import { ProgramCardSkeletonGrid } from '@/components/skeletons/ProgramCardSkeleton'

export default function ReadingProgramsPage(): React.ReactElement {
  const { token, isAuthenticated } = useAuth()
  const [filters, setFilters] = useState<ReadingProgramFilters>({ active_only: true })
  const [selectedProgram, setSelectedProgram] = useState<ReadingProgram | null>(null)
  const [detailProgram, setDetailProgram] = useState<ReadingProgram | null>(null)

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

  const registeredProgramIds = new Set((myRegistrations || []).map((reg) => reg.program_id))
  const programs = Array.isArray(programsData) ? programsData.map((program) => ({
    ...program,
    isUserRegistered: registeredProgramIds.has(program.id),
  })) : []

  const activePrograms = programs.filter((p) => !p.isUserRegistered)
  const joinedPrograms = programs.filter((p) => p.isUserRegistered)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Reading Programs
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Join challenges and track your reading progress with our library programs
        </p>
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

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar filters */}
        <aside className="lg:col-span-1" aria-label="Program filters">
          <div className="sticky top-4 bg-lsc-white dark:bg-earth-800 rounded-2xl p-4 border border-lsc-border dark:border-earth-700">
            <ProgramFilters filters={filters} onChange={setFilters} />
          </div>
        </aside>

        {/* Programs grid */}
        <div className="lg:col-span-3">
          <div className="space-y-8">
            {/* Joined programs section */}
            {joinedPrograms.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <CheckIcon className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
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
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                  Available Programs {activePrograms.length > 0 && `(${activePrograms.length})`}
                </h2>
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
                  {activePrograms.map((program) => (
                    <ProgramCard
                      key={program.id}
                      program={program}
                      isRegistered={false}
                      onRegister={
                        isAuthenticated
                          ? setSelectedProgram
                          : () => {
                              // Redirect to login or show message
                              toast.error('Please log in to join a program')
                            }
                      }
                      onClick={() => setDetailProgram(program)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/80">
                  <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-50" aria-hidden="true" />
                  <p>No programs available matching your filters.</p>
                  <button
                    onClick={() => setFilters({ active_only: true })}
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

// Detail modal component
function ProgramDetailModal({
  program,
  onClose,
  onRegister,
  isRegistered,
}: {
  program: ReadingProgram
  onClose: () => void
  onRegister: (program: ReadingProgram) => void
  isRegistered: boolean
}): React.ReactElement {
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
            <XIcon className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4">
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

          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 min-h-[48px] border-2 border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-all font-medium shadow-sm hover:shadow touch-manipulation"
            >
              Close
            </button>
            {!isRegistered && (
              <button
                onClick={() => onRegister(program)}
                className="flex-1 px-4 py-3 min-h-[48px] bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl shadow-md hover:shadow-lg active:shadow-sm transition-all font-semibold touch-manipulation"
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

// Icon components
function CheckIcon({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      className={className}
      fill="currentColor"
      viewBox="0 0 24 24"
      {...props}
    >
      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
    </svg>
  )
}

function XIcon({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      {...props}
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}
