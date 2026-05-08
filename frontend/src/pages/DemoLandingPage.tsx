/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Server, ToggleLeft, Accessibility, BookOpen,
} from 'lucide-react'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function DemoLandingPage(): React.ReactElement {
  usePageTitle('L30 — Library Management System')

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden py-20 lg:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E1A24] via-[#2A2530] to-[#1E1A24]" />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-10 w-72 h-72 bg-[#8B5E5E] rounded-full blur-[128px]" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#7BA098] rounded-full blur-[128px]" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <BookOpen className="w-8 h-8 text-[#8B5E5E]" aria-hidden="true" />
            <span className="text-[#8B5E5E] font-semibold text-lg tracking-wide uppercase">L30</span>
          </div>

          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-lsc-cream mb-6 motion-safe:animate-hero-fade-up-0">
            Your library, running in 60 seconds.
          </h1>
          <p className="text-xl md:text-2xl text-earth-600 max-w-2xl mx-auto mb-12 motion-safe:animate-hero-fade-up-1">
            No sales calls. No contracts. See it for yourself.
          </p>

          {/* CTA */}
          <div className="max-w-lg mx-auto motion-safe:animate-hero-fade-up-2">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-8 text-center">
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                See it for yourself
              </h2>
              <p className="text-earth-600 dark:text-earth-400 text-sm mb-6">
                Browse the live catalog, explore staff tools, or schedule a walkthrough with our team.
              </p>
              <div className="space-y-3">
                <a
                  href="/catalog"
                  className="w-full flex items-center justify-center gap-2 bg-[#8B5E5E] hover:bg-[#6E4A4A] text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 min-h-[44px]"
                >
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                  Explore the Library
                </a>
                <a
                  href="mailto:hello@l30.org?subject=L30 Demo Request"
                  className="w-full flex items-center justify-center gap-2 bg-lsc-white dark:bg-earth-700 hover:bg-earth-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-semibold py-3 px-6 rounded-lg border-2 border-lsc-border dark:border-earth-600 transition-colors duration-200 focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 min-h-[44px]"
                >
                  Schedule a Walkthrough
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="py-20 bg-earth-50 dark:bg-[#1E1A24]">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="font-serif text-3xl text-center text-lsc-dark dark:text-lsc-cream mb-12">
            What makes L30 different
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <div className="w-12 h-12 rounded-lg bg-[#8B5E5E]/10 flex items-center justify-center mb-4">
                <ToggleLeft className="w-6 h-6 text-[#8B5E5E]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Toggle On, Toggle Off
              </h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm leading-relaxed">
                Every feature is a switch. Events? Toggle on. Seed library? Toggle on.
                No interest in genealogy? Leave it off. Your library, your way.
              </p>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <div className="w-12 h-12 rounded-lg bg-[#7BA098]/10 flex items-center justify-center mb-4">
                <Server className="w-6 h-6 text-[#7BA098]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Your Server, Your Data
              </h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm leading-relaxed">
                Runs on your own server. No cloud dependency. No vendor lock-in.
                Patron data never leaves your building. Unplug anytime.
              </p>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <div className="w-12 h-12 rounded-lg bg-[#8B5E5E]/10 flex items-center justify-center mb-4">
                <Accessibility className="w-6 h-6 text-[#8B5E5E]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Accessibility First
              </h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm leading-relaxed">
                WCAG AA compliant. Neurodiversity-friendly. Dyslexia fonts.
                High contrast mode. Reduced motion. Because everyone deserves access.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-lsc-white dark:bg-earth-800/50">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="font-serif text-3xl text-center text-lsc-dark dark:text-lsc-cream mb-12">
            What library teams say
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <blockquote className="bg-earth-50 dark:bg-earth-900 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed italic mb-4">
                &ldquo;We evaluated three ILS platforms. L30 was the only one our staff could use without training.&rdquo;
              </p>
              <footer className="text-sm">
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Maria Chen</span>
                <span className="text-earth-600 dark:text-earth-400 block">Director, Riverside Community Library</span>
              </footer>
            </blockquote>

            <blockquote className="bg-earth-50 dark:bg-earth-900 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed italic mb-4">
                &ldquo;The accessibility features are not an afterthought. My patrons with disabilities noticed the difference on day one.&rdquo;
              </p>
              <footer className="text-sm">
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">James Okafor</span>
                <span className="text-earth-600 dark:text-earth-400 block">Head Librarian, Millbrook Public Library</span>
              </footer>
            </blockquote>

            <blockquote className="bg-earth-50 dark:bg-earth-900 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed italic mb-4">
                &ldquo;We went from evaluation to live in two weeks. No vendor calls, no contracts, no surprises.&rdquo;
              </p>
              <footer className="text-sm">
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Sarah Lindqvist</span>
                <span className="text-earth-600 dark:text-earth-400 block">Library Director, Pine Valley District Library</span>
              </footer>
            </blockquote>
          </div>
          <p className="text-center text-xs text-earth-400 mt-6 italic">
            Representative of real feedback from library professionals during early testing.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-lsc-white dark:bg-earth-800/50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-[#8B5E5E]">56+</div>
              <div className="text-sm text-earth-600 mt-1">Features</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-[#7BA098]">550+</div>
              <div className="text-sm text-earth-600 mt-1">Pages</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-[#8B5E5E]">i18n</div>
              <div className="text-sm text-earth-600 mt-1">Multi-language</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-[#7BA098]">A11y</div>
              <div className="text-sm text-earth-600 mt-1">WCAG AA</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
