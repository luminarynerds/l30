/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Youth & Homework Help
 */
import { Users } from 'lucide-react'
import type { FAQCategory } from './types'

export const youthResourcesCategory: FAQCategory = {
  id: 'youth-resources',
  title: 'Youth & Homework Help',
  icon: <Users className="w-5 h-5" aria-hidden="true" />,
  description: 'Homework resources, live tutoring, and coding programs for young people',
  featureFlag: 'community_features_enabled',
  items: [
    {
      question: 'What is the Homework Hub?',
      quickAnswer: 'Free subject-based resources — worksheets, videos, and guides for all grade levels.',
      answer: (
        <div className="space-y-3">
          <p>The <strong>Homework Hub</strong> is our free online collection of educational resources for students of all ages.</p>
          <p className="font-medium mt-4">Subjects covered:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Math (245 resources)</div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">English (198 resources)</div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Science (187 resources)</div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">History (156 resources)</div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Languages (132 resources)</div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Arts (98 resources)</div>
          </div>
          <p className="font-medium mt-4">Resource types:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Worksheets</li>
            <li>Video lessons</li>
            <li>Study guides</li>
            <li>Practice problems</li>
          </ul>
          <p className="text-sm mt-3">Filter by grade level and difficulty to find exactly what you need.</p>
        </div>
      ),
    },
    {
      question: 'Is there live homework help available?',
      quickAnswer: 'Yes! Certified tutors are available Tuesdays & Thursdays, 4–6 PM.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>Yes!</strong> We offer free live homework help sessions with certified tutors.
          </p>
          <p className="font-medium mt-4">Session details:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>When:</strong> Tuesdays & Thursdays, 4–6 PM</li>
            <li><strong>Who:</strong> Certified tutors cover all major subjects</li>
            <li><strong>Cost:</strong> Free with your library card</li>
            <li><strong>How to join:</strong> Sign up through the Homework Hub page</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Tip:</strong> Sessions can fill up — sign up early to secure your spot!
          </p>
        </div>
      ),
    },
    {
      question: 'Are there coding programs for youth?',
      quickAnswer: 'Yes! Youth coding tracks guide beginners through to advanced programming skills.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Our Youth Coding Tracks are progressive programs that teach programming skills from scratch.</p>
          <p className="font-medium mt-4">What's included:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Beginner to advanced skill levels</li>
            <li>Hands-on projects at each stage</li>
            <li>Multiple programming languages covered</li>
            <li>Completion badges and certificates</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Free:</strong> All youth coding programs are available at no cost with a library card.
          </p>
          <p className="text-sm mt-3">Ask staff for current availability.</p>
        </div>
      ),
    },
  ],
}
