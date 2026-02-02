import { BookOpen, Calendar, Target, Users, CheckCircle, Sun, Snowflake, PartyPopper, Pause, Clock, TrendingUp, Flame, type LucideIcon } from 'lucide-react'
import { ReadingProgram, ReadingRegistration } from '@/services/api'

interface ProgramCardProps {
  program: ReadingProgram
  isRegistered?: boolean
  registration?: ReadingRegistration
  onRegister: (program: ReadingProgram) => void
  onClick: () => void
  isFeatured?: boolean
}

export default function ProgramCard({
  program,
  isRegistered = false,
  registration,
  onRegister,
  onClick,
  isFeatured = false,
}: ProgramCardProps): React.ReactElement {
  // Format date range
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  // Calculate days remaining
  const getDaysRemaining = () => {
    const now = new Date()
    const end = new Date(program.end_date)
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return diff
  }

  const daysRemaining = getDaysRemaining()
  const isEndingSoon = daysRemaining > 0 && daysRemaining <= 7
  const hasEnded = daysRemaining <= 0

  // Program type icon mapping with colors
  const programTypeIcons: Record<string, { icon: LucideIcon; label: string; bgColor: string; textColor: string }> = {
    summer: { icon: Sun, label: 'Summer Reading', bgColor: 'bg-amber-100 dark:bg-amber-900/30', textColor: 'text-amber-600 dark:text-amber-400' },
    winter: { icon: Snowflake, label: 'Winter Reading', bgColor: 'bg-blue-100 dark:bg-blue-900/30', textColor: 'text-blue-600 dark:text-blue-400' },
    year_round: { icon: BookOpen, label: 'Year-Round', bgColor: 'bg-green-100 dark:bg-green-900/30', textColor: 'text-green-600 dark:text-green-400' },
    special: { icon: PartyPopper, label: 'Special Challenge', bgColor: 'bg-purple-100 dark:bg-purple-900/30', textColor: 'text-purple-600 dark:text-purple-400' },
  }

  const programTypeInfo = programTypeIcons[program.program_type] || { icon: BookOpen, label: program.program_type, bgColor: 'bg-lsc-cream dark:bg-lsc-brown/30', textColor: 'text-lsc-orange dark:text-lsc-orange-light' }
  const ProgramTypeIcon = programTypeInfo.icon

  // Format goal display
  const goalDisplay = program.reading_goal_type && program.reading_goal_value
    ? `${program.reading_goal_value} ${program.reading_goal_type}`
    : 'No set goal'

  // Age range display
  const ageDisplay = program.target_age_min && program.target_age_max
    ? `${program.target_age_min}–${program.target_age_max} years`
    : program.age_group || 'All ages'

  // Progress percentage
  const progressPercentage = registration?.progress_percentage ?? 0

  return (
    <div
      className={`bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm p-5 hover:shadow-md transition-all cursor-pointer border ${
        isFeatured
          ? 'border-lsc-orange dark:border-lsc-orange-light ring-2 ring-lsc-orange/20 dark:ring-lsc-orange-light/20'
          : 'border-lsc-border dark:border-earth-700'
      } ${isEndingSoon && !hasEnded ? 'border-l-4 border-l-amber-500' : ''}`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick?.()
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="space-y-4">
        {/* Featured badge */}
        {isFeatured && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-lsc-orange dark:text-lsc-orange-light">
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            Popular Program
          </div>
        )}

        {/* Header with type and badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className={`text-xs font-medium mb-1.5 flex items-center gap-1.5 w-fit px-2 py-0.5 rounded-full ${programTypeInfo.bgColor} ${programTypeInfo.textColor}`}>
              <ProgramTypeIcon className="w-3 h-3" aria-hidden="true" />
              {programTypeInfo.label}
            </div>
            <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-lsc-cream line-clamp-2">
              {program.name}
            </h3>
          </div>
          {isRegistered && (
            <div className="flex-shrink-0">
              {/* WCAG AA: bg-green-100 + text-green-700 = 4.79:1 contrast ratio */}
              <div className="flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 rounded-full">
                <CheckCircle className="w-4 h-4 text-green-700 dark:text-green-400" aria-hidden="true" />
                <span className="text-xs font-medium text-green-700 dark:text-green-400">Joined</span>
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        {program.description && (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 line-clamp-2">
            {program.description}
          </p>
        )}

        {/* Progress bar for registered users */}
        {isRegistered && registration && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              {/* WCAG AA: dark:text-lsc-cream/80 = 10.63:1 contrast on dark bg (was 4.28:1 with /60) */}
              <span className="text-lsc-dark/60 dark:text-lsc-cream/80 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                Your Progress
              </span>
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream">{Math.round(progressPercentage)}%</span>
            </div>
            <div className="h-2.5 bg-lsc-cream dark:bg-lsc-brown/50 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-lsc-orange to-lsc-orange-light rounded-full transition-all duration-500"
                style={{ width: `${Math.min(progressPercentage, 100)}%` }}
              />
            </div>
            {registration.total_books > 0 && (
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/75">
                {/* WCAG AA: dark:text-lsc-cream/75 = better contrast than /60 */}
                {registration.total_books} book{registration.total_books !== 1 ? 's' : ''} · {registration.total_minutes} min read
              </div>
            )}
          </div>
        )}

        {/* Urgency indicator */}
        {isEndingSoon && !hasEnded && program.is_active && (
          <div className="px-3 py-2 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs font-medium rounded-lg flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {daysRemaining === 1 ? 'Ends tomorrow!' : `Only ${daysRemaining} days left!`}
          </div>
        )}

        {/* Info grid - stack to single column on very small screens */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 py-3 px-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              {/* WCAG AA: dark:text-lsc-cream/70 = 8.46:1 contrast (improved from /60) */}
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">Duration</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream truncate">
                {formatDate(program.start_date)} – {formatDate(program.end_date)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              {/* WCAG AA: dark:text-lsc-cream/70 = 8.46:1 contrast (improved from /60) */}
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">Age Group</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream truncate">{ageDisplay}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              {/* WCAG AA: dark:text-lsc-cream/70 = 8.46:1 contrast (improved from /60) */}
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">Goal</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream truncate">{goalDisplay}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              {/* WCAG AA: dark:text-lsc-cream/70 = 8.46:1 contrast (improved from /60) */}
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">Participants</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream">
                {program.registration_count}
                {program.registration_count >= 10 && <span className="text-lsc-orange dark:text-lsc-orange-light ml-1">🔥</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Status indicator */}
        {!program.is_active && (
          <div className="px-3 py-2 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-dark/60 dark:text-lsc-cream/70 text-xs font-medium rounded-lg flex items-center gap-1">
            {/* WCAG AA: dark:text-lsc-cream/70 = better contrast than /60 */}
            <Pause className="w-3 h-3" aria-hidden="true" />
            Not currently active
          </div>
        )}

        {/* Action button */}
        {!isRegistered && program.is_active && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onRegister(program)
            }}
            className="w-full px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl transition-colors text-sm font-semibold shadow-sm hover:shadow"
          >
            Join Program
          </button>
        )}
      </div>
    </div>
  )
}
