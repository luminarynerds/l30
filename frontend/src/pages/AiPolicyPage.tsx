/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ArrowLeft, Bot, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import StandardPageLayout from '@/components/StandardPageLayout'

export default function AiPolicyPage(): React.ReactElement {
  return (
    <StandardPageLayout
      title="Our Position on AI Content"
      subtitle="How we think about artificial intelligence in library collections and services."
      icon={Bot}
    >
      <Link
        to="/digital"
        className="inline-flex items-center gap-2 text-sm text-lsc-rose dark:text-lsc-rose-light hover:underline"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Digital Resources
      </Link>

      {/* Core position */}
      <section className="space-y-4">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Human Creativity Deserves Human Voices
        </h2>
        <div className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 space-y-3">
          <p>
            We believe human creativity deserves human voices. Our Indie Author catalog is curated by real library staff — not algorithms, not AI recommendation engines. We advocate for clear labeling of AI-generated content and prioritize human-narrated audiobooks across all our collections.
          </p>
          <p>
            This isn't anti-technology. We offer AI-powered writing tools, homework help, and research assistants in the library. But there's a difference between <em>using</em> AI as a tool and letting AI <em>replace</em> human creative work in our collections.
          </p>
        </div>
      </section>

      {/* What we do */}
      <section className="space-y-4">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          What This Means in Practice
        </h2>
        <div className="space-y-3">
          <div className="p-4 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-status-success-600 dark:text-status-success-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2 text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">Collection curation</p>
                <ul className="list-disc list-inside space-y-1 ml-1">
                  <li>Every indie author submission is reviewed by library staff, not automated filters</li>
                  <li>We prioritize human-narrated audiobooks over AI-narrated versions</li>
                  <li>We advocate for clear labeling when publishers use AI-generated content</li>
                  <li>Our reading lists and recommendations come from librarians, not algorithms</li>
                </ul>
              </div>
            </div>
          </div>
          <div className="p-4 bg-lsc-cream dark:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 rounded-xl">
            <div className="flex items-start gap-3">
              <Bot className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2 text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">AI tools we do offer</p>
                <ul className="list-disc list-inside space-y-1 ml-1">
                  <li>In-library AI writing assistant (runs locally, no data leaves the building)</li>
                  <li>AI-powered research help and homework assistance</li>
                  <li>Hands-on workshops teaching patrons to build their own AI tools</li>
                </ul>
                <p className="mt-2">
                  These tools run on our own infrastructure. Your conversations and data stay in the library.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ-style clarification */}
      <section className="space-y-4">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Common Questions
        </h2>
        <div className="space-y-3">
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Is the library using AI to pick my books?
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              No. Our Indie Author catalog is curated by real library staff. We believe human art deserves human voices and human curation. Our open content collections are selected by librarians, not algorithms.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Will you accept AI-generated books from indie authors?
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Our staff review process evaluates every submission. We expect transparency about AI involvement in the creative process. Works that are substantially AI-generated without meaningful human creative input are not accepted into the collection.
            </p>
          </div>
          <div className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Does the in-library AI assistant track what I write?
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              No. It runs locally on library hardware. Your conversations are not stored, sent to any cloud service, or used to train models. When your session ends, it's gone.
            </p>
          </div>
        </div>
      </section>
    </StandardPageLayout>
  )
}
