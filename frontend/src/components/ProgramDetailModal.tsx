import { useEffect } from 'react'
import { BookOpen, Clock, TrendingUp, Users, X } from 'lucide-react'
import { ReadingProgram, ReadingRegistration } from '@/api/api'
import { getProgramTypeConfig } from '@/config/program-types'

interface ProgramDetailModalProps {
  program: ReadingProgram
  registration?: ReadingRegistration
  onClose: () => void
  onRegister: (program: ReadingProgram) => void
  isRegistered: boolean
}

export default function ProgramDetailModal({
  program,
  registration,
  onClose,
  onRegister,
  isRegistered,
}: ProgramDetailModalProps): React.ReactElement {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  const getDaysRemaining = () => {
    const now = new Date()
    const end = new Date(program.end_date)
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return diff
  }

  const daysRemaining = getDaysRemaining()
  const isEndingSoon = daysRemaining > 0 && daysRemaining <= 7

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700 p-4 flex items-center justify-between">
          <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
            {program.name}
          </h2>
          <button
            onClick={onClose}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full transition-colors touch-manipulation"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isEndingSoon && program.is_active && (
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-sm font-medium rounded-xl flex items-center gap-2">
              <Clock className="w-4 h-4" aria-hidden="true" />
              {daysRemaining === 1 ? 'This program ends tomorrow!' : `Only ${daysRemaining} days left to join!`}
            </div>
          )}

          {isRegistered && registration && (
            <div className="bg-gradient-to-r from-brand-accent/10 to-brand-cream dark:from-brand-surface/50 dark:to-earth-700 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-brand-dark dark:text-brand-cream">
                <TrendingUp className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                Your Progress
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="h-3 bg-brand-cream dark:bg-brand-surface/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-accent to-brand-accent-light rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(registration.progress_percentage, 100)}%` }}
                    />
                  </div>
                </div>
                <div className="text-lg font-bold text-brand-dark dark:text-brand-cream">
                  {Math.round(registration.progress_percentage)}%
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="text-center">
                  <div className="text-xl font-bold text-brand-dark dark:text-brand-cream">{registration.total_books}</div>
                  <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Books</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-brand-dark dark:text-brand-cream">{registration.total_minutes}</div>
                  <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Minutes</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-brand-dark dark:text-brand-cream">{registration.total_pages}</div>
                  <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Pages</div>
                </div>
              </div>
            </div>
          )}

          {program.description && (
            <div>
              <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">About this program</h3>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">{program.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
              <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Program Type</div>
              <div className="font-medium text-brand-dark dark:text-brand-cream">
                {getProgramTypeConfig(program.program_type).label}
              </div>
            </div>
            <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
              <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Age Group</div>
              <div className="font-medium text-brand-dark dark:text-brand-cream">
                {program.target_age_min && program.target_age_max
                  ? `${program.target_age_min}–${program.target_age_max} years`
                  : program.age_group || 'All ages'}
              </div>
            </div>
            <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
              <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Duration</div>
              <div className="font-medium text-brand-dark dark:text-brand-cream">
                {new Date(program.start_date).toLocaleDateString()} –{' '}
                {new Date(program.end_date).toLocaleDateString()}
              </div>
            </div>
            <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg">
              <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Reading Goal</div>
              <div className="font-medium text-brand-dark dark:text-brand-cream">
                {program.reading_goal_value && program.reading_goal_type
                  ? `${program.reading_goal_value} ${program.reading_goal_type}`
                  : 'No set goal'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 py-3 px-4 bg-brand-cream/50 dark:bg-brand-surface/20 rounded-xl">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              <span className="text-sm text-brand-dark dark:text-brand-cream">
                <strong>{program.registration_count}</strong> participants
              </span>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              <span className="text-sm text-brand-dark dark:text-brand-cream">
                <strong>{program.total_books_read}</strong> books read
              </span>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 min-h-[48px] border-2 border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-all font-medium shadow-sm hover:shadow touch-manipulation"
            >
              Close
            </button>
            {!isRegistered && program.is_active && (() => {
              const now = new Date()
              const start = new Date(program.start_date)
              const hasStarted = now >= start
              return hasStarted ? (
                <button
                  onClick={() => onRegister(program)}
                  className="flex-1 px-4 py-3 min-h-[48px] bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl shadow-md hover:shadow-lg active:shadow-sm transition-all font-semibold touch-manipulation"
                >
                  Join Program
                </button>
              ) : (
                <div className="flex-1 px-4 py-3 min-h-[48px] bg-brand-cream dark:bg-brand-surface/30 text-brand-dark/70 dark:text-brand-cream/70 rounded-xl text-center font-medium flex items-center justify-center">
                  Registration opens {start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              )
            })()}
          </div>
        </div>
      </div>
    </div>
  )
}
