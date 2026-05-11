/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { CheckCircle2, Shield, Bot } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'

export default function AboutApproachContent(): React.ReactElement {
  return (
    <StandardPageLayout
      title="How We're Different"
      subtitle="Our approach to digital collections and technology."
      icon={Shield}
    >
      {/* Digital Transition */}
      <section className="space-y-6">
        <div className="flex items-start gap-3 p-4 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl">
          <CheckCircle2 className="w-5 h-5 text-status-success-600 dark:text-status-success-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-status-success-800 dark:text-status-success-300">Transition completed March 2026</p>
            <p className="text-sm text-status-success-700 dark:text-status-success-400/80">All services are live. Commercial vendor contracts have ended.</p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Why We Made This Change
          </h2>
          <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 mt-2">
            The costs of commercial digital platforms were unsustainable and the value kept shrinking. Vendor consolidation meant rising prices and less control. Pay-per-use models made budgeting unpredictable. Rather than keep paying more for less, we reinvested those dollars in our own platform.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Annual Savings</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              <strong>$33,800/year</strong> redirected to indie collections, makerspace equipment, and programming.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Timeline</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              Jan-Feb 2026: deployed. March: contracts ended. June: full transition complete.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-2">Rollback Plan</p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              If patron satisfaction drops below 70%, the board can restore commercial services within 30 days.
            </p>
          </div>
        </div>
      </section>

      {/* Divider */}
      <hr className="border-lsc-border dark:border-earth-700 my-8" />

      {/* AI Policy */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <Bot className="w-6 h-6 text-lsc-dark dark:text-lsc-cream" aria-hidden="true" />
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Our Position on AI Content
          </h2>
        </div>

        <div className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 space-y-3">
          <p>
            We believe human creativity deserves human voices. Our Indie Author catalog is curated by real library staff — not algorithms, not AI recommendation engines. We advocate for clear labeling of AI-generated content and prioritize human-narrated audiobooks.
          </p>
          <p>
            This isn't anti-technology. We offer AI-powered writing tools, homework help, and research assistants. But there's a difference between <em>using</em> AI as a tool and letting AI <em>replace</em> human creative work in our collections.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">What This Means in Practice</h3>
            <ul className="space-y-2 text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              <li className="flex gap-2"><span className="text-status-success-600 font-bold">✓</span> Every indie submission reviewed by staff, not filters</li>
              <li className="flex gap-2"><span className="text-status-success-600 font-bold">✓</span> Human-narrated audiobooks prioritized</li>
              <li className="flex gap-2"><span className="text-status-success-600 font-bold">✓</span> Clear labeling of AI-generated content</li>
              <li className="flex gap-2"><span className="text-status-success-600 font-bold">✓</span> Reading recommendations from librarians</li>
            </ul>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Where We DO Use AI</h3>
            <ul className="space-y-2 text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              <li>Writing tools for staff documentation</li>
              <li>Homework help and research assistants</li>
              <li>Search improvements and catalog enrichment</li>
              <li>Accessibility features (alt text, plain-language summaries)</li>
            </ul>
          </div>
        </div>
      </section>
    </StandardPageLayout>
  );
}
