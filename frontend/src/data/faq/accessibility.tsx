/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Accessibility
 */
import { Link } from 'react-router-dom'
import { Accessibility } from 'lucide-react'
import type { FAQCategory } from './types'

export const accessibilityCategory: FAQCategory = {
  id: 'accessibility',
  title: 'Accessibility',
  icon: <Accessibility className="w-5 h-5" aria-hidden="true" />,
  description: 'Services for patrons with disabilities',
  items: [
    {
      question: 'Is the library wheelchair accessible?',
      quickAnswer: 'Yes! Both branches have automatic doors, accessible washrooms, and elevators.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Both branches are fully wheelchair accessible.</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Automatic doors at entrances</li>
            <li>Accessible washrooms</li>
            <li>Elevator at main branch</li>
            <li>Accessible parking spots near entrance</li>
            <li>Barrier-free paths throughout</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'Do you have materials for people with visual impairments?',
      quickAnswer: 'Yes! Large print, audiobooks, DAISY, BARD service, screen readers.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> We offer:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Large print books</strong></li>
            <li><strong>Audiobooks</strong></li>
            <li><strong>DAISY format materials</strong></li>
            <li><strong>Magnifying glasses</strong> (for in-library use)</li>
            <li><strong>BARD service</strong> - free access to thousands of audiobooks</li>
            <li><strong>Screen readers</strong> on select computers</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'Can I get help using library services?',
      quickAnswer: 'Yes! One-on-one help, item retrieval, recommendations. Just ask!',
      answer: (
        <div className="space-y-3">
          <p><strong>Our staff is always happy to help!</strong></p>
          <p className="font-medium mt-3">We can:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Provide one-on-one technology help</li>
            <li>Retrieve items from shelves for you</li>
            <li>Help you find your next great read</li>
            <li>Assist with any library service</li>
          </ul>
          <p className="text-sm mt-3">Just ask at the desk, or call ahead: <a href="tel:5555550130" className="text-lsc-rose hover:underline">(555) 555-0130</a></p>
        </div>
      ),
    },
    {
      question: 'Do you offer home delivery?',
      quickAnswer: 'Yes! Free "Books by Mail" home delivery service available.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Our <strong>Books by Mail</strong> service is free.</p>
          <p className="font-medium mt-3">Who qualifies:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Anyone who cannot visit due to illness</li>
            <li>People with disabilities</li>
            <li>Seniors who have difficulty traveling</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>To register:</strong> Sign up online at your <Link to="/account" className="text-lsc-rose hover:underline">Account</Link> page under the Home Delivery tab, or call <a href="tel:5555550130" className="text-lsc-rose hover:underline">(555) 555-0130</a>.
          </p>
        </div>
      ),
    },
    {
      question: 'Are service animals allowed?',
      quickAnswer: 'Yes! Trained service animals are always welcome.',
      answer: (
        <div className="space-y-3">
          <p><strong>Trained service animals are always welcome.</strong></p>
          <p className="font-medium mt-3">We ask that:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>The animal stays under control</li>
            <li>The animal is on a leash or harness</li>
          </ul>
          <p className="mt-4 p-3 bg-status-warning-100 dark:bg-status-warning-900/30 rounded-lg text-status-warning-800 dark:text-status-warning-200 text-sm">
            <strong>Note:</strong> Emotional support animals that are not trained service animals are not permitted.
          </p>
        </div>
      ),
    },
    {
      question: 'Do you have quiet spaces or sensory-friendly times?',
      quickAnswer: 'Yes! Quiet Reading Room always available. Sensory-friendly hours: Tues/Thurs 9-11 AM.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80">
            <strong>We understand that libraries can be overwhelming.</strong> We have options for those who need a calmer environment.
          </p>
          <p className="font-medium mt-4">Quiet spaces:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Quiet Reading Room</strong> - always available, no talking/phones</li>
            <li><strong>Study rooms</strong> - can be booked for private, quiet work</li>
            <li><strong>Second floor</strong> - generally quieter than main floor</li>
          </ul>
          <p className="font-medium mt-4">Sensory-friendly hours:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Tuesday & Thursday, 9-11 AM</strong></li>
            <li>Reduced lighting in some areas</li>
            <li>No overhead announcements</li>
            <li>Quieter atmosphere throughout</li>
            <li>Fewer scheduled programs during this time</li>
          </ul>
          <p className="font-medium mt-4">We also offer:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Noise-canceling headphones to borrow (ask at desk)</li>
            <li>Fidget tools available</li>
            <li>A sensory break space near the children's area</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'Do you have resources for people with reading disabilities?',
      quickAnswer: 'Yes! Dyslexia-friendly books, text-to-speech, audiobooks, and more.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Reading should be accessible to everyone.</p>
          <p className="font-medium mt-4">Available resources:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Dyslexia-friendly books</strong> - special fonts, spacing, and paper color</li>
            <li><strong>Audiobooks</strong> - physical CDs and digital through Palace Project</li>
            <li><strong>Text-to-speech software</strong> - on select computers</li>
            <li><strong>Reading guides/rulers</strong> - to borrow or keep</li>
            <li><strong>Large print books</strong> - easier on the eyes</li>
            <li><strong>Bookshare access</strong> - for people with documented disabilities</li>
          </ul>
          <p className="font-medium mt-4">Technology help:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Staff can help set up text-to-speech on your device</li>
            <li>We offer one-on-one tech sessions</li>
            <li>Tutorials on using audiobook apps</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Ask us!</strong> Staff can help you find the right format for your needs.
          </p>
        </div>
      ),
    },
  ],
}
