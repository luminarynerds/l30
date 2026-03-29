/**
 * AmaSubmitForm
 * Textarea with submit button for asking AMA questions.
 * Includes character counter, error display, and loading state.
 */
import { useState } from 'react'
import { Send, Loader } from 'lucide-react'
import { clsx } from '@/utils/helpers'

interface AmaSubmitFormProps {
  onSubmit: (text: string) => Promise<void>
  maxLength?: number
  disabled?: boolean
}

const MIN_LENGTH = 10

export default function AmaSubmitForm({
  onSubmit,
  maxLength = 500,
  disabled = false,
}: AmaSubmitFormProps): React.ReactElement {
  const [text, setText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const trimmedLength = text.trim().length
  const canSubmit = trimmedLength >= MIN_LENGTH && trimmedLength <= maxLength && !isSubmitting && !disabled

  const handleSubmit = async () => {
    if (!canSubmit) return
    setError(null)
    setIsSubmitting(true)
    try {
      await onSubmit(text.trim())
      setText('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit question. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && canSubmit) {
      e.preventDefault()
      void handleSubmit()
    }
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
      <label
        htmlFor="ama-question-input"
        className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream"
      >
        Ask a question
      </label>

      <textarea
        id="ama-question-input"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          if (error) setError(null)
        }}
        onKeyDown={handleKeyDown}
        placeholder="What would you like to ask the author? (min 10 characters)"
        disabled={disabled || isSubmitting}
        maxLength={maxLength}
        rows={3}
        className={clsx(
          'w-full resize-none rounded-lg border px-3 py-2 text-sm',
          'text-lsc-dark dark:text-lsc-cream',
          'bg-lsc-cream/30 dark:bg-earth-900/50',
          'placeholder-earth-500 dark:placeholder-earth-500',
          'focus:outline-none focus:border-lsc-orange',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error
            ? 'border-red-400 dark:border-red-500'
            : 'border-lsc-border dark:border-earth-700',
        )}
      />

      <div className="flex items-center justify-between">
        {/* Character counter */}
        <span
          className={clsx(
            'text-xs',
            trimmedLength > maxLength
              ? 'text-red-500'
              : trimmedLength >= MIN_LENGTH
                ? 'text-lsc-dark/40 dark:text-lsc-cream/50'
                : 'text-lsc-dark/30 dark:text-lsc-cream/40',
          )}
        >
          {trimmedLength}/{maxLength}
        </span>

        <button
          onClick={() => void handleSubmit()}
          disabled={!canSubmit}
          className={clsx(
            'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
            'flex items-center gap-1.5',
            'bg-lsc-orange text-white hover:bg-lsc-orange/90',
            'disabled:opacity-50 disabled:cursor-not-allowed',
          )}
        >
          {isSubmitting ? (
            <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4" aria-hidden="true" />
          )}
          Send
        </button>
      </div>

      {/* Error display */}
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60">
        Your question will be reviewed by staff before appearing publicly.
      </p>
    </div>
  )
}
