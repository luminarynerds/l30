/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Programs & Events
 */
import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import type { FAQCategory } from './types'

export const programsCategory: FAQCategory = {
  id: 'programs',
  title: 'Programs & Events',
  icon: <Calendar className="w-5 h-5" aria-hidden="true" />,
  description: 'Story times, workshops, and community events',
  featureFlag: 'events_enabled',
  items: [
    {
      question: 'How do I register for programs?',
      quickAnswer: 'Most: register online. Some (like Story Time): just show up.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Two types of programs:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Registration required:</strong> Sign up on our <Link to="/events" className="text-lsc-orange hover:underline">Events page</Link></li>
            <li><strong>Drop-in:</strong> Just show up! (Story Time, etc.)</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Tip:</strong> Programs fill up fast! Register as soon as registration opens.
          </p>
        </div>
      ),
    },
    {
      question: 'Are your programs free?',
      quickAnswer: 'Most are free! Special workshops may have a small fee.',
      answer: (
        <div className="space-y-3">
          <p><strong>Most programs:</strong> Completely free</p>
          <p className="font-medium mt-3">Some programs have a small fee:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Workshops with craft materials</li>
            <li>Events with visiting experts</li>
          </ul>
          <p className="text-sm mt-3">Any fee is always listed in the program description before you register.</p>
        </div>
      ),
    },
    {
      question: 'Do you have programs for children?',
      quickAnswer: 'Yes! Baby, toddler, preschool, and school-age programs.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Programs for every age:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Baby Bounce</strong> - Ages 0-18 months
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Toddler Time</strong> - Ages 18 months - 3 years
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Preschool Story Time</strong> - Ages 3-5 years
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Kids' Crafternoons</strong> - School-age
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Summer Reading Club</strong> - All ages
            </div>
          </div>
          <p className="text-sm mt-3">Check our <Link to="/events" className="text-lsc-orange hover:underline">Events page</Link> for the current schedule.</p>
        </div>
      ),
    },
    {
      question: 'Do you offer programs for adults?',
      quickAnswer: 'Yes! Book clubs, tech help, crafts, author visits, and more.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Popular adult programs include:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Book clubs</li>
            <li>Tech help sessions</li>
            <li>Craft workshops</li>
            <li>Author visits</li>
            <li>Genealogy assistance</li>
            <li>Job search help</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Popular:</strong> Tech Tuesday - learn about smartphones and computers
          </p>
        </div>
      ),
    },
    {
      question: 'Can I suggest a program topic?',
      quickAnswer: 'Yes! Tell us through the Contact page or ask staff.',
      answer: (
        <div className="space-y-3">
          <p><strong>We love suggestions!</strong></p>
          <p className="font-medium mt-3">How to suggest:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Submit an idea on our <Link to="/contact" className="text-lsc-orange hover:underline">Contact page</Link></li>
            <li>Talk to any staff member</li>
          </ul>
          <p className="text-sm mt-3">We plan programming based on what the community wants!</p>
        </div>
      ),
    },
  ],
}
