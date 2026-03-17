import * as Sentry from "@sentry/browser"
import { Component, ReactNode } from 'react'
import { libraryConfig } from '../config/library'
import { RefreshCw, Home, Info, Shield, BookOpen } from 'lucide-react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

/**
 * Enhanced Error Boundary with neurodivergent-friendly messaging
 * - Clear, supportive language
 * - Specific recovery steps
 * - Reassurance about data safety
 * - Common causes explanation
 */
// ErrorBoundary renders outside I18nProvider when the provider itself crashes,
// so we can't use useTranslation(). Use plain English strings instead.
function ErrorBoundaryFallbackContent({ error, onReset, onRefresh }: { error: Error | null; onReset: () => void; onRefresh: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-cream dark:bg-brand-dark p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg p-8 max-w-2xl w-full">
        {/* Icon and Title */}
        <div className="text-center mb-6">
          <div className="mb-4 flex justify-center">
            <BookOpen className="w-16 h-16 text-brand-accent" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-3">
            Something unexpected happened
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 text-lg">
            Don't worry - this happens sometimes, and we're here to help you get back on track.
          </p>
        </div>

        {/* Data Safety Reassurance */}
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-semibold text-green-900 dark:text-green-100 mb-1">Your data is safe</h2>
              <p className="text-sm text-green-800 dark:text-green-200">
                Any information you've entered has been saved. You won't lose your work.
              </p>
            </div>
          </div>
        </div>

        {/* Recovery Steps */}
        <div className="bg-brand-cream dark:bg-brand-dark/50 rounded-xl p-5 mb-6">
          <h2 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
            <Info className="w-5 h-5" aria-hidden="true" />
            Here's what you can try:
          </h2>
          <ol className="space-y-2 text-sm text-brand-dark/80 dark:text-brand-cream/80 list-decimal list-inside">
            <li className="pl-2">
              <strong>Try again</strong> - Click the "Try Again" button below. This often fixes temporary glitches.
            </li>
            <li className="pl-2">
              <strong>Refresh the page</strong> - Use the refresh button or press F5 on your keyboard.
            </li>
            <li className="pl-2">
              <strong>Go back home</strong> - Return to the homepage and navigate to where you were.
            </li>
            <li className="pl-2">
              <strong>Clear your browser cache</strong> - Sometimes old data causes conflicts. Try clearing your cache and cookies.
            </li>
            <li className="pl-2">
              <strong>Contact us</strong> - If the problem continues, please email{' '}
              <a
                href={`mailto:${libraryConfig.email}`}
                className="text-brand-accent dark:text-brand-accent-light hover:underline font-medium"
              >
                {libraryConfig.email}
              </a>
            </li>
          </ol>
        </div>

        {/* Common Causes */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-4 mb-6">
          <h2 className="font-semibold text-earth-900 dark:text-earth-200 mb-2">Common causes:</h2>
          <ul className="text-sm text-earth-800 dark:text-brand-accent-light/80 space-y-1 list-disc list-inside">
            <li>Your internet connection was interrupted</li>
            <li>The page took too long to load</li>
            <li>Your browser needs to be updated</li>
            <li>A temporary server issue occurred</li>
          </ul>
        </div>

        {/* Error Details (Expandable) */}
        {error && (
          <details className="mb-6 p-4 bg-brand-cream dark:bg-brand-dark/50 rounded-xl text-sm">
            <summary className="cursor-pointer text-brand-dark/70 dark:text-brand-cream/70 font-medium hover:text-brand-accent dark:hover:text-brand-accent">
              Technical details (for advanced users)
            </summary>
            <pre className="mt-3 text-red-600 dark:text-red-400 whitespace-pre-wrap break-words p-3 bg-white dark:bg-earth-900 rounded border border-red-200 dark:border-red-800">
              {error.message}
            </pre>
          </details>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onReset}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            aria-label="Try again to recover from the error"
          >
            <RefreshCw className="w-5 h-5" aria-hidden="true" />
            Try Again
          </button>
          <button
            onClick={onRefresh}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-earth-600 hover:bg-earth-700 dark:bg-earth-500 dark:hover:bg-earth-400 text-white dark:text-earth-950 rounded-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-earth-500"
            aria-label="Refresh the entire page"
          >
            <RefreshCw className="w-5 h-5" aria-hidden="true" />
            Refresh Page
          </button>
          <button
            onClick={() => { window.location.href = '/' }}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-brand-surface text-brand-surface dark:text-brand-accent-light dark:border-brand-accent-light hover:bg-brand-surface/5 dark:hover:bg-brand-accent/10 rounded-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-surface"
            aria-label="Return to home page"
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            Go Home
          </button>
        </div>
      </div>
    </div>
  )
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    Sentry.captureException(error)
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null })
  }

  handleRefresh = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <ErrorBoundaryFallbackContent
          error={this.state.error}
          onReset={this.handleReset}
          onRefresh={this.handleRefresh}
        />
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
