/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Intellectual Freedom & Book Challenges
 */
import { Link } from 'react-router-dom'
import { Scale } from 'lucide-react'
import type { FAQCategory } from './types'

export const intellectualFreedomCategory: FAQCategory = {
  id: 'intellectual-freedom',
  title: 'Intellectual Freedom & Book Challenges',
  icon: <Scale className="w-5 h-5" aria-hidden="true" />,
  description: 'Our stance on challenged books and how the review process works',
  featureFlag: 'banned_books_tracking_enabled',
  items: [
    {
      question: "What is the library's policy on challenged books?",
      quickAnswer: 'We support free access to all viewpoints. Challenged materials stay available while under review.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-category-100 dark:bg-category-900/30 rounded-lg text-category-800 dark:text-category-200">
            <strong>We are committed to intellectual freedom.</strong> Our collection represents a wide range of ideas, perspectives, and viewpoints.
          </p>
          <p className="font-medium mt-4">Our principles:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>We follow the <strong>ALA Library Bill of Rights</strong></li>
            <li>Challenged materials <strong>remain available</strong> during the review process</li>
            <li>Every challenge is reviewed by a <strong>Materials Review Committee</strong></li>
            <li>Decisions are made based on professional library standards</li>
          </ul>
          <p className="mt-4 text-sm">We celebrate <strong>Banned Books Week</strong> every year during the last week of September to highlight the importance of free access to ideas.</p>
        </div>
      ),
    },
    {
      question: 'How do I submit a concern about a specific book?',
      quickAnswer: "Fill out a 'Request for Reconsideration' form at the circulation desk.",
      answer: (
        <div className="space-y-3">
          <p>We welcome community feedback on our collection through our formal <strong>Request for Reconsideration</strong> process.</p>
          <p className="font-medium mt-4">Steps:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li><strong>Read or view</strong> the material in its entirety first</li>
            <li><strong>Pick up the form</strong> at the circulation desk</li>
            <li><strong>Complete and return</strong> the form to the Library Director</li>
            <li>The <strong>Materials Review Committee</strong> reviews the material</li>
            <li>You'll receive a <strong>written response within 30 days</strong></li>
          </ol>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Note:</strong> The challenged material remains on shelves and available throughout the review period.
          </p>
        </div>
      ),
    },
    {
      question: 'Where can I find challenged or banned books?',
      quickAnswer: "We keep them on our shelves! Ask staff or check our Banned Books display.",
      answer: (
        <div className="space-y-3">
          <p><strong>Challenged and banned books are available in our regular collection.</strong> We do not remove books simply because they have been challenged elsewhere.</p>
          <p className="font-medium mt-4">How to find them:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Search our <Link to="/catalog" className="text-lsc-rose hover:underline">catalog</Link> as usual</li>
            <li>Look for our <strong>Banned Books display</strong> (especially prominent in September)</li>
            <li>Ask any staff member for recommendations</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Want to learn more?</strong> Our collection includes educational resources on censorship and intellectual freedom from the American Library Association.
          </p>
        </div>
      ),
    },
  ],
}
