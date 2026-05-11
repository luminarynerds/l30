/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { AlertCircle, ArrowLeft, CheckCircle2, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import StandardPageLayout from '@/components/StandardPageLayout'

export default function DigitalTransitionPage(): React.ReactElement {
  return (
    <StandardPageLayout
      title="Digital Platform Transition Plan"
      subtitle="How and why we moved from commercial vendors to open-source and indie alternatives."
      icon={Shield}
    >
      <Link
        to="/digital"
        className="inline-flex items-center gap-2 text-sm text-lsc-rose dark:text-lsc-rose-light hover:underline"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Digital Resources
      </Link>

      {/* Empathy first */}
      <div className="p-5 bg-lsc-white dark:bg-earth-800 rounded-xl space-y-3">
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
          If you're here because you're looking for Libby or OverDrive, we understand. Those were good services and many of you relied on them. We made a difficult decision to move to new platforms, and we want to be honest about why and help you get settled.
        </p>
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
          If you had reading lists or holds in Libby, those are no longer accessible through us. Bring your list to the reference desk and we'll help you track down those books in our new services.
        </p>
      </div>

      {/* Status banner */}
      <div className="flex items-start gap-3 p-4 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl">
        <CheckCircle2 className="w-5 h-5 text-status-success-600 dark:text-status-success-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-status-success-800 dark:text-status-success-300">Transition completed March 2026</p>
          <p className="text-sm text-status-success-700 dark:text-status-success-400/80">All services are live. Commercial vendor contracts have ended.</p>
        </div>
      </div>

      {/* Summary */}
      <section className="space-y-3">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Why We Made This Change
        </h2>
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
          The costs of commercial digital platforms were unsustainable. Companies kept merging, which meant fewer choices and higher prices for us. Some services charged us every time a patron checked out a book, making budgets unpredictable. We reinvested the savings into MetisLibrary and expanded maker resources.
        </p>
      </section>

      {/* Financial details */}
      <section className="space-y-4">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Financial Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Annual Savings</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              Commercial vendor platforms cost $38,000/year. Palace Project consortium fee is $4,200/year. Net savings: <strong>$33,800/year</strong> redirected to MetisLibrary, MakerSpace equipment, and programming.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Timeline</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              <strong>Month 1-2 (Jan-Feb 2026):</strong> Palace Project deployed, staff trained. <strong>Month 3 (Mar):</strong> Commercial contracts non-renewed. <strong>Month 6 (Jun):</strong> Full transition complete with patron feedback review.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Rollback Plan</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              If patron satisfaction drops below 70% in quarterly surveys, the board can vote to restore commercial services within 30 days. No data is lost during transition.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Risk Mitigation</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              State consortium guarantees Palace Project availability. Gutenberg titles are public domain (zero vendor risk). Freegal contract is independent and unaffected. Staff handles transition support via Ask a Librarian.
            </p>
          </div>
        </div>
      </section>

      {/* What replaced what */}
      <section className="space-y-4">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          What Replaced What
        </h2>
        <div className="space-y-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl flex items-start gap-3">
            <div className="flex-1">
              <p><strong>Commercial eBook/audiobook platforms</strong></p>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">Replaced by <strong>Palace Project</strong> (open-source, library-built), <strong>Project Gutenberg</strong> (75,000+ free classics), and our indie author catalog through MetisLibrary.</p>
            </div>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl flex items-start gap-3">
            <div className="flex-1">
              <p><strong>Commercial streaming/media platforms</strong></p>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">Replaced by <strong>Palace Project</strong> (digital content) and <strong>Freegal</strong> (music streaming + downloads you keep).</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-800 rounded-xl p-4 flex gap-3">
        <AlertCircle className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
          Questions about this transition? Contact the director's office or review the full cost analysis in the March 2026 board packet.
        </p>
      </div>
    </StandardPageLayout>
  )
}
