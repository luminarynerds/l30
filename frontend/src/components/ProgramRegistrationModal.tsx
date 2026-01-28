import { useState, useId } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import FocusTrap from 'focus-trap-react'
import { X, Loader2, CheckCircle } from 'lucide-react'
import { registerForProgram, type ReadingProgram, type ReadingRegistrationCreate } from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'

interface ProgramRegistrationModalProps {
  program: ReadingProgram
  onClose: () => void
}

export default function ProgramRegistrationModal({
  program,
  onClose,
}: ProgramRegistrationModalProps): React.ReactElement {
  const titleId = useId()
  const { token } = useAuth()
  const queryClient = useQueryClient()
  const [success, setSuccess] = useState(false)
  const [goalTarget, setGoalTarget] = useState<string>('')

  const mutation = useMutation({
    mutationFn: (data: ReadingRegistrationCreate) =>
      registerForProgram(token!, data),
    onSuccess: () => {
      setSuccess(true)
      queryClient.invalidateQueries({ queryKey: ['reading-programs'] })
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: ReadingRegistrationCreate = {
      program_id: program.id,
    }
    if (goalTarget) {
      data.goal_target = parseInt(goalTarget, 10)
    }
    mutation.mutate(data)
  }

  return (
    <FocusTrap focusTrapOptions={{ allowOutsideClick: true }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      >
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-md w-full">
          <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
            <h2 id={titleId} className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {success ? 'Welcome to the Program!' : 'Join Program'}
            </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors"
            aria-label="Close"
          >
            <X aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
          </button>
        </div>

        <div className="p-4">
          {success ? (
            <div className="text-center py-6">
              <CheckCircle aria-hidden="true" className="w-16 h-16 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                You're all set!
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                You've successfully joined <strong>{program.name}</strong>. Start logging your reading to track your
                progress!
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {/* Program info */}
              <div className="mb-4 p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl">
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  {program.name}
                </h3>
                {program.description && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                    {program.description}
                  </p>
                )}
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 space-y-1">
                  {program.target_age_min && program.target_age_max && (
                    <p>Age: {program.target_age_min}–{program.target_age_max} years</p>
                  )}
                  {program.reading_goal_type && program.reading_goal_value && (
                    <p>
                      Program goal: <strong>{program.reading_goal_value} {program.reading_goal_type}</strong>
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="goal_target"
                    className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2"
                  >
                    <div>Personal Goal (optional)</div>
                    <div className="text-xs font-normal text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                      Set your own goal or leave blank to use the program default
                    </div>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      id="goal_target"
                      name="goal_target"
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      placeholder={program.reading_goal_value?.toString() || '100'}
                      min="1"
                    />
                    <div className="flex items-center px-3 py-2 bg-lsc-cream dark:bg-lsc-brown rounded-2xl text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
                      {program.reading_goal_type || 'units'}
                    </div>
                  </div>
                </div>

                {mutation.isError && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-2xl text-sm">
                    {mutation.error.message}
                  </div>
                )}

                <div className="bg-lsc-cream dark:bg-lsc-brown/30 p-3 rounded-2xl text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  <p className="mb-2 font-medium">What happens next:</p>
                  <ul className="space-y-1 text-xs list-disc list-inside">
                    <li>You'll join the program and start tracking your reading</li>
                    <li>Log your reading entries to track progress toward your goal</li>
                    <li>Earn badges and achievements as you reach milestones</li>
                    <li>Check your progress anytime from your dashboard</li>
                  </ul>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={mutation.isPending}
                    className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white rounded-2xl transition-colors flex items-center justify-center gap-2"
                  >
                    {mutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                        Joining...
                      </>
                    ) : (
                      'Join Program'
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
    </FocusTrap>
  )
}
