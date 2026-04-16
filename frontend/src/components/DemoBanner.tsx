import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Monitor, BookOpen, Users } from 'lucide-react'

export default function DemoBanner() {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  return (
    <div className="bg-[#F5E0E0] dark:bg-[#3D2A2A] border-b border-[#C88080]/20">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
              You're touring a demo library.
            </p>
            <p className="text-sm text-earth-700 dark:text-earth-300 mb-3">
              The software is real and production-ready. The community is fictional. Everything you see here works today — catalog, circulation, ebook lending, indie author platform, room booking, staff tools. Fork it, deploy it, you're live.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C88080] hover:text-[#B87070] bg-white dark:bg-earth-800 border border-[#C88080]/30 rounded-lg px-3 py-1.5 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Explore as a patron
              </Link>
              <Link
                to="/demo/walkthrough"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C88080] hover:text-[#B87070] bg-white dark:bg-earth-800 border border-[#C88080]/30 rounded-lg px-3 py-1.5 transition-colors"
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                See the walkthrough
              </Link>
              <Link
                to="/demo/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-[#C88080] hover:bg-[#B87070] rounded-lg px-3 py-1.5 transition-colors"
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                I'm a library director
              </Link>
            </div>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="flex-shrink-0 p-1.5 rounded-lg text-earth-500 hover:text-earth-700 dark:hover:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
            aria-label="Dismiss demo banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
