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
        className="inline-flex items-center gap-2 text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Digital Resources
      </Link>

      {/* Status banner */}
      <div className="flex items-start gap-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
        <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-green-800 dark:text-green-300">Transition completed March 2026</p>
          <p className="text-sm text-green-700 dark:text-green-400/80">All services are live. OverDrive and Hoopla contracts have ended.</p>
        </div>
      </div>

      {/* Summary */}
      <section className="space-y-3">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Why We Made This Change
        </h2>
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
          The costs of commercial digital media platforms were unsustainable and the value kept shrinking. OverDrive's private equity ownership meant rising prices and less control. Hoopla's pay-per-use model made budgeting unpredictable. Rather than keep paying more for less, we reinvested those dollars in the Palace Project, our Indie Author program, and MakerSpace 3.0.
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
              OverDrive + Hoopla cost $38,000/year. Palace Project consortium fee is $4,200/year. Net savings: <strong>$33,800/year</strong> redirected to Indie Authors program, MakerSpace equipment, and programming.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Timeline</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              <strong>Month 1-2 (Jan-Feb 2026):</strong> Palace Project deployed, staff trained. <strong>Month 3 (Mar):</strong> OverDrive contract non-renewed. <strong>Month 4 (Apr):</strong> Hoopla suspended. <strong>Month 6 (Jun):</strong> Full transition complete with patron feedback review.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Rollback Plan</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              Both OverDrive and Hoopla offer month-to-month reactivation. If patron satisfaction drops below 70% in quarterly surveys, the board can vote to restore either service within 30 days. No data is lost during transition.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Risk Mitigation</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              State consortium guarantees Palace Project availability. Gutenberg titles are public domain (zero vendor risk). Kanopy and Freegal contracts are independent and unaffected. Staff handles transition support via Ask a Librarian.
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
              <p><strong>OverDrive / Libby</strong> (eBooks, audiobooks)</p>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">Replaced by <strong>Palace Project</strong> (open-source, library-built), <strong>Project Gutenberg</strong> (75,000+ free classics), and our <strong>Indie Authors</strong> catalog.</p>
            </div>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl flex items-start gap-3">
            <div className="flex-1">
              <p><strong>Hoopla</strong> (movies, music, eBooks)</p>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">Replaced by <strong>Kanopy</strong> (indie films, documentaries) and <strong>Freegal</strong> (music streaming + downloads you keep).</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-4 flex gap-3">
        <AlertCircle className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
          Questions about this transition? Contact the director's office or review the full cost analysis in the March 2026 board packet.
        </p>
      </div>
    </StandardPageLayout>
  )
}
