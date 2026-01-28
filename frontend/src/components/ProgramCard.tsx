import { BookOpen, Calendar, Target, Users, CheckCircle, Sun, Snowflake, PartyPopper, Pause, type LucideIcon } from 'lucide-react'
import { ReadingProgram } from '@/services/api'

interface ProgramCardProps {
  program: ReadingProgram
  isRegistered?: boolean
  onRegister: (program: ReadingProgram) => void
  onClick: () => void
}

export default function ProgramCard({
  program,
  isRegistered = false,
  onRegister,
  onClick,
}: ProgramCardProps): React.ReactElement {
  // Format date range
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  // Program type icon mapping
  const programTypeIcons: Record<string, { icon: LucideIcon; label: string }> = {
    summer: { icon: Sun, label: 'Summer Reading' },
    winter: { icon: Snowflake, label: 'Winter Reading' },
    year_round: { icon: BookOpen, label: 'Year-Round' },
    special: { icon: PartyPopper, label: 'Special Challenge' },
  }

  const programTypeInfo = programTypeIcons[program.program_type] || { icon: BookOpen, label: program.program_type }
  const ProgramTypeIcon = programTypeInfo.icon

  // Format goal display
  const goalDisplay = program.reading_goal_type && program.reading_goal_value
    ? `${program.reading_goal_value} ${program.reading_goal_type}`
    : 'No set goal'

  // Age range display
  const ageDisplay = program.target_age_min && program.target_age_max
    ? `${program.target_age_min}–${program.target_age_max} years`
    : program.age_group || 'All ages'

  return (
    <div
      className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm p-5 hover:shadow-md transition-shadow cursor-pointer border border-lsc-border dark:border-earth-700"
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
        {/* Header with type and badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light mb-1 flex items-center gap-1">
              <ProgramTypeIcon className="w-3 h-3" aria-hidden="true" />
              {programTypeInfo.label}
            </div>
            <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-lsc-cream break-words">
              {program.name}
            </h3>
          </div>
          {isRegistered && (
            <div className="flex-shrink-0">
              <div className="flex items-center gap-1 px-2 py-1 bg-lsc-cream dark:bg-lsc-dark/30 rounded-full">
                <CheckCircle className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                <span className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light">Joined</span>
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

        {/* Info grid - stack to single column on very small screens */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 py-3 px-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Duration</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream truncate">
                {formatDate(program.start_date)} – {formatDate(program.end_date)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Age Group</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream truncate">{ageDisplay}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Goal</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream truncate">{goalDisplay}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
            <div className="text-sm min-w-0 flex-1">
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Participants</div>
              <div className="text-xs font-medium text-lsc-dark dark:text-lsc-cream">{program.registration_count}</div>
            </div>
          </div>
        </div>

        {/* Status indicator */}
        {!program.is_active && (
          <div className="px-3 py-2 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light text-xs font-medium rounded-lg flex items-center gap-1">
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
            className="w-full px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl transition-colors text-sm font-medium"
          >
            Join Program
          </button>
        )}
      </div>
    </div>
  )
}
