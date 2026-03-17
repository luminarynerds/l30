/**
 * Digital Content Section
 * Directs users to Palace Project, Indie Authors, and open content alternatives
 */
import React from 'react'
import {
  BookOpen,
  PenLine,
  ExternalLink,
  Library,
} from 'lucide-react'

interface DigitalContentSectionProps {
  token: string
  onAuthRequired?: () => void
}

export const DigitalContentSection: React.FC<DigitalContentSectionProps> = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100">Digital Library</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href="/palace"
          className="flex items-start gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
        >
          <Library className="w-8 h-8 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-sm">Palace Project</h3>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              eBooks & audiobooks from an open-source platform built by libraries.
            </p>
          </div>
        </a>
        <a
          href="/indie/discover"
          className="flex items-start gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
        >
          <PenLine className="w-8 h-8 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-sm">Indie Authors</h3>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              Staff-vetted independent writers. Your reads support real authors directly.
            </p>
          </div>
        </a>
        <a
          href="/gutenberg"
          className="flex items-start gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
        >
          <BookOpen className="w-8 h-8 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-sm">Project Gutenberg</h3>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              75,000+ free eBooks. No due dates, no waitlists. Yours to keep forever.
            </p>
          </div>
        </a>
        <a
          href="/digital"
          className="flex items-start gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
        >
          <ExternalLink className="w-8 h-8 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-sm">All Digital Resources</h3>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              Palace Project, Kanopy, Freegal, PressReader, and more - all free with your library card.
            </p>
          </div>
        </a>
      </div>
    </div>
  )
}
