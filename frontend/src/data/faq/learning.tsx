/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Learning & Courses
 */
import { Link } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import type { FAQCategory } from './types'

export const learningCategory: FAQCategory = {
  id: 'learning',
  title: 'Learning & Courses',
  icon: <GraduationCap className="w-5 h-5" aria-hidden="true" />,
  description: 'Online courses, certificates, and educational resources',
  featureFlag: 'learning_platform_enabled',
  items: [
    {
      question: 'Does the library offer online courses?',
      quickAnswer: 'Yes! Free courses on many topics with your library card.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> We offer free online courses through our Learn portal.</p>
          <p className="font-medium mt-4">Course topics include:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Digital literacy and computer skills</li>
            <li>Professional development</li>
            <li>Creative skills</li>
            <li>And more!</li>
          </ul>
          <p className="font-medium mt-4">Also available:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><strong>Mango Languages</strong> - learn 70+ languages</li>
          </ul>
          <p className="text-sm mt-3">
            Visit our <Link to="/learn" className="text-lsc-orange hover:underline">Learn page</Link> to browse courses.
          </p>
        </div>
      ),
    },
    {
      question: 'How do I earn certificates?',
      quickAnswer: 'Complete a course and download your certificate!',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">To earn a certificate:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Enroll in a course</li>
            <li>Complete all lessons and quizzes</li>
            <li>Download your certificate</li>
          </ol>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Certificates are verifiable!</strong> Share your certificate link with employers or schools.
          </p>
        </div>
      ),
    },
    {
      question: 'What are the AI Labs?',
      quickAnswer: 'Fun interactive activities to learn about AI and misinformation.',
      answer: (
        <div className="space-y-3">
          <p>Our <strong>AI Labs</strong> are interactive learning experiences:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>"AI Said What"</strong> - Learn how AI generates text
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>"Who Wrote This"</strong> - Guess if text is AI or human
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>"Real or Fake"</strong> - Spot misinformation
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>"Fix This Prompt"</strong> - Learn prompt engineering
            </div>
          </div>
          <p className="text-sm mt-3">
            Try them in our <Link to="/learn" className="text-lsc-orange hover:underline">Learn section</Link>!
          </p>
        </div>
      ),
    },
  ],
}
