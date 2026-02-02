import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Loader2, CheckCircle, BookOpen, Clock, Award } from 'lucide-react'
import { createLogEntry, type ReadingRegistration, type ReadingProgram } from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'

interface ReadingLogEntryFormProps {
  registration: ReadingRegistration
  program: ReadingProgram
  onSuccess?: () => void
  onCancel?: () => void
}

type EntryMode = 'quick' | 'detailed'

export default function ReadingLogEntryForm({
  registration,
  program,
  onSuccess,
  onCancel,
}: ReadingLogEntryFormProps): React.ReactElement {
  const { token } = useAuth()
  const [mode, setMode] = useState<EntryMode>('quick')
  const [success, setSuccess] = useState(false)
  const [successData, setSuccessData] = useState<Record<string, unknown> | null>(null)

  // Quick entry fields
  const [minutesRead, setMinutesRead] = useState<string>('')

  // Detailed entry fields
  const [booksRead, setBooksRead] = useState<string>('')
  const [pagesRead, setPagesRead] = useState<string>('')
  const [title, setTitle] = useState<string>('')
  const [author, setAuthor] = useState<string>('')
  const [rating, setRating] = useState<string>('')
  const [notes, setNotes] = useState<string>('')

  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => createLogEntry(token!, data),
    onSuccess: (data) => {
      setSuccessData(data)
      setSuccess(true)
    },
  })

  const handleQuickEntry = (e: React.FormEvent) => {
    e.preventDefault()
    if (!minutesRead) return

    mutation.mutate({
      registration_id: registration.id,
      minutes_read: parseInt(minutesRead, 10),
    })
  }

  const handleDetailedEntry = (e: React.FormEvent) => {
    e.preventDefault()

    const hasAnyReading =
      parseInt(minutesRead || '0', 10) > 0 ||
      parseInt(booksRead || '0', 10) > 0 ||
      parseInt(pagesRead || '0', 10) > 0

    if (!hasAnyReading) {
      toast.error('Please enter at least one type of reading (minutes, books, or pages)')
      return
    }

    mutation.mutate({
      registration_id: registration.id,
      minutes_read: parseInt(minutesRead || '0', 10),
      books_read: parseInt(booksRead || '0', 10),
      pages_read: parseInt(pagesRead || '0', 10),
      title: title || undefined,
      author: author || undefined,
      rating: rating ? parseInt(rating, 10) : undefined,
      notes: notes || undefined,
    })
  }

  if (success) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl p-6 shadow-sm border border-lsc-border dark:border-earth-700 text-center space-y-4">
        <CheckCircle className="w-16 h-16 text-lsc-orange dark:text-lsc-orange-light mx-auto" aria-hidden="true" />
        <h3 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          Reading logged!
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Great job! You've added {successData?.minutes_read}
          {successData?.minutes_read ? ' minutes' : ''}
          {successData?.books_read && successData?.minutes_read ? ', ' : ''}
          {successData?.books_read ? `${successData.books_read} book${successData.books_read > 1 ? 's' : ''}` : ''}
          {successData?.pages_read && (successData?.minutes_read || successData?.books_read) ? ', ' : ''}
          {successData?.pages_read ? `${successData.pages_read} pages` : ''} to {program.name}.
        </p>

        <div className="bg-lsc-cream dark:bg-lsc-brown/30 p-4 rounded-lg space-y-2">
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">What's next?</p>
          <ul className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 space-y-1 list-disc list-inside">
            <li>Your progress has been updated</li>
            <li>Keep logging to reach your goal</li>
            <li>You may earn badges as you progress!</li>
          </ul>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            onClick={() => {
              // Reset form for next entry
              setSuccess(false)
              setMinutesRead('')
              setBooksRead('')
              setPagesRead('')
              setTitle('')
              setAuthor('')
              setRating('')
              setNotes('')
            }}
            className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl transition-colors font-medium"
          >
            Log More Reading
          </button>
          {onSuccess && (
            <button
              onClick={() => {
                onSuccess()
              }}
              className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl p-6 shadow-sm border border-lsc-border dark:border-earth-700 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
          Log Your Reading
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
          for {program.name}
        </p>
      </div>

      {/* Progress indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Your Progress</span>
          <span className="text-sm text-lsc-orange dark:text-lsc-orange-light font-medium">
            {registration.progress_percentage?.toFixed(1) || '0'}%
          </span>
        </div>
        <div className="w-full bg-lsc-cream dark:bg-lsc-brown/30 rounded-full h-3 overflow-hidden">
          <div
            className="bg-lsc-orange h-full transition-all duration-300 rounded-full"
            style={{ width: `${Math.min(registration.progress_percentage || 0, 100)}%` }}
            role="progressbar"
            aria-valuenow={Math.min(registration.progress_percentage || 0, 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${(registration.progress_percentage || 0).toFixed(1)}% toward goal`}
          />
        </div>
        {registration.goal_target && (
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
            {registration.total_minutes} / {registration.goal_target} {program.reading_goal_type}
          </p>
        )}
      </div>

      {/* Mode selector */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">How much did you read?</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              setMode('quick')
              setBooksRead('')
              setPagesRead('')
              setTitle('')
              setAuthor('')
              setRating('')
              setNotes('')
            }}
            className={`p-3 rounded-lg border-2 transition-colors ${
              mode === 'quick'
                ? 'bg-lsc-orange text-white border-lsc-orange'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream border-lsc-border dark:border-earth-700 hover:border-lsc-orange'
            }`}
          >
            <Clock className="w-5 h-5 mx-auto mb-1" aria-hidden="true" />
            <div className="text-sm font-medium">Quick Entry</div>
            <div className="text-xs opacity-75">Minutes only</div>
          </button>

          <button
            onClick={() => setMode('detailed')}
            className={`p-3 rounded-lg border-2 transition-colors ${
              mode === 'detailed'
                ? 'bg-lsc-orange text-white border-lsc-orange'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream border-lsc-border dark:border-earth-700 hover:border-lsc-orange'
            }`}
          >
            <BookOpen className="w-5 h-5 mx-auto mb-1" aria-hidden="true" />
            <div className="text-sm font-medium">Detailed Entry</div>
            <div className="text-xs opacity-75">Add book info</div>
          </button>
        </div>
      </div>

      {/* Quick Entry Form */}
      {mode === 'quick' && (
        <form onSubmit={handleQuickEntry} className="space-y-4">
          <div>
            <label htmlFor="quick_minutes" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              <div>Minutes Read *</div>
              <div className="text-xs font-normal text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                How many minutes did you read today?
              </div>
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                id="quick_minutes"
                value={minutesRead}
                onChange={(e) => setMinutesRead(e.target.value)}
                min="1"
                max="1440"
                required
                className="flex-1 px-4 py-3 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                placeholder="30"
              />
              <div className="flex items-center px-4 py-3 bg-lsc-cream dark:bg-lsc-brown rounded-2xl text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">
                min
              </div>
            </div>
          </div>

          {mutation.isError && (
            <div
              role="alert"
              aria-live="polite"
              className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-2xl text-sm"
            >
              {mutation.error?.message || 'Failed to log reading'}
            </div>
          )}

          <div className="flex gap-3">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={mutation.isPending || !minutesRead}
              className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange disabled:opacity-50 text-white rounded-2xl transition-colors flex items-center justify-center gap-2 font-medium"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  Logging...
                </>
              ) : (
                'Log Reading'
              )}
            </button>
          </div>
        </form>
      )}

      {/* Detailed Entry Form */}
      {mode === 'detailed' && (
        <form onSubmit={handleDetailedEntry} className="space-y-4">
          {/* Reading amounts grid */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="det_minutes" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                <Clock className="w-4 h-4 inline mr-1" aria-hidden="true" />
                Minutes
              </label>
              <input
                type="number"
                id="det_minutes"
                value={minutesRead}
                onChange={(e) => setMinutesRead(e.target.value)}
                min="0"
                max="1440"
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm"
                placeholder="0"
              />
            </div>

            <div>
              <label htmlFor="det_books" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                <BookOpen className="w-4 h-4 inline mr-1" aria-hidden="true" />
                Books
              </label>
              <input
                type="number"
                id="det_books"
                value={booksRead}
                onChange={(e) => setBooksRead(e.target.value)}
                min="0"
                max="100"
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm"
                placeholder="0"
              />
            </div>

            <div>
              <label htmlFor="det_pages" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                <Award className="w-4 h-4 inline mr-1" aria-hidden="true" />
                Pages
              </label>
              <input
                type="number"
                id="det_pages"
                value={pagesRead}
                onChange={(e) => setPagesRead(e.target.value)}
                min="0"
                max="10000"
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm"
                placeholder="0"
              />
            </div>
          </div>

          {/* Book details */}
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 p-4 rounded-lg space-y-3">
            <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Book Details (optional)</h4>

            <div>
              <label htmlFor="title" className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Book Title
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm"
                placeholder="e.g., The Great Gatsby"
              />
            </div>

            <div>
              <label htmlFor="author" className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Author
              </label>
              <input
                type="text"
                id="author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm"
                placeholder="e.g., F. Scott Fitzgerald"
              />
            </div>

            <div>
              <label htmlFor="rating" className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Rating (1-5 stars)
              </label>
              <select
                id="rating"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm"
              >
                <option value="">No rating</option>
                <option value="1">1 star - Not my thing</option>
                <option value="2">2 stars - Okay</option>
                <option value="3">3 stars - Good</option>
                <option value="4">4 stars - Really good</option>
                <option value="5">5 stars - Loved it!</option>
              </select>
            </div>

            <div>
              <label htmlFor="notes" className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                Notes
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm resize-none"
                placeholder="What did you think? Any favorites?"
                rows={2}
              />
            </div>
          </div>

          {mutation.isError && (
            <div
              role="alert"
              aria-live="polite"
              className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-2xl text-sm"
            >
              {mutation.error?.message || 'Failed to log reading'}
            </div>
          )}

          <div className="flex gap-3">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange disabled:opacity-50 text-white rounded-2xl transition-colors flex items-center justify-center gap-2 font-medium"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  Logging...
                </>
              ) : (
                'Log Reading'
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
