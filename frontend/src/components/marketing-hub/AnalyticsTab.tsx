import { BarChart3, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function AnalyticsTab(_props: { token: string }): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
      <BarChart3 aria-hidden="true" className="w-12 h-12 text-lsc-orange mx-auto mb-4 opacity-90" />
      <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
        Marketing Analytics
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6 max-w-md mx-auto">
        View subscriber growth, email performance metrics, interest distribution, and sharing analytics.
      </p>
      <Link
        to="/staff/marketing"
        className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange"
      >
        <BarChart3 aria-hidden="true" className="w-5 h-5" />
        Campaign Analytics
        <ExternalLink aria-hidden="true" className="w-4 h-4" />
      </Link>
    </div>
  )
}
