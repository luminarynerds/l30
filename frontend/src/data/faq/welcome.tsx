/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Welcome & Inclusion
 */
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import type { FAQCategory } from './types'

export const welcomeCategory: FAQCategory = {
  id: 'welcome',
  title: 'Welcome & Inclusion',
  icon: <Heart className="w-5 h-5" aria-hidden="true" />,
  description: 'Language services, newcomer resources, safety, and privacy',
  items: [
    {
      question: 'Do you have services for non-English speakers?',
      quickAnswer: 'Yes! Multilingual materials, translation help, and ESL resources.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> The library serves everyone, regardless of language.</p>
          <p className="font-medium mt-4">Materials in other languages:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Books in French, Spanish, Mandarin, Arabic, and more</li>
            <li>Multilingual children's books</li>
            <li>International newspapers and magazines</li>
            <li>Foreign language films on DVD and Palace Project</li>
          </ul>
          <p className="font-medium mt-4">Language learning:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><strong>Mango Languages</strong> - free app with 70+ languages</li>
            <li>ESL (English as a Second Language) materials</li>
            <li>Citizenship test prep materials</li>
          </ul>
          <p className="font-medium mt-4">Communication help:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Staff can use translation apps to assist you</li>
            <li>Picture-based communication cards available</li>
            <li>Written instructions available in multiple languages</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'I\'m new to North of Somewhere. What resources do you have?',
      quickAnswer: 'Settlement help, citizenship prep, language learning, and community connections.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>Welcome to North of Somewhere!</strong> The library is here to help you settle in.
          </p>
          <p className="font-medium mt-4">Settlement resources:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Newcomer welcome kits</strong> - free at the circulation desk</li>
            <li><strong>Settlement agency referrals</strong> - we can connect you with local services</li>
            <li><strong>Help with forms</strong> - staff can assist with government paperwork</li>
            <li><strong>Job search help</strong> - resume writing, interview prep</li>
          </ul>
          <p className="font-medium mt-4">Citizenship preparation:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Citizenship test study guides</li>
            <li>Canadian history and culture materials</li>
            <li>Practice tests online</li>
          </ul>
          <p className="font-medium mt-4">Connect with community:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Conversation circles (practice English)</li>
            <li>Cultural programs and events</li>
            <li>Community bulletin board with local services</li>
          </ul>
          <p className="mt-4 text-sm">
            Visit our <Link to="/community" className="text-lsc-rose hover:underline">Community Resources page</Link> for more information.
          </p>
        </div>
      ),
    },
    {
      question: 'Is the library a safe space?',
      quickAnswer: 'Yes! We welcome everyone regardless of identity. Private spaces available.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-category-100 dark:bg-category-900/30 rounded-lg text-category-800 dark:text-category-200">
            <strong>The library is a safe, welcoming space for everyone.</strong>
          </p>
          <p className="font-medium mt-4">We welcome you regardless of:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Race, ethnicity, or national origin</li>
            <li>Gender identity or expression</li>
            <li>Sexual orientation</li>
            <li>Religion or beliefs</li>
            <li>Disability</li>
            <li>Housing status</li>
            <li>Immigration status</li>
          </ul>
          <p className="font-medium mt-4">Safe space features:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Gender-neutral washrooms</strong> available</li>
            <li><strong>Chosen name policy</strong> - we'll use your chosen name on your card</li>
            <li><strong>Private rooms</strong> - for confidential conversations or calls</li>
            <li><strong>Staff training</strong> - all staff trained in inclusivity</li>
          </ul>
          <p className="font-medium mt-4">If you feel unsafe:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Tell any staff member immediately</li>
            <li>We have a zero-tolerance policy for harassment</li>
            <li>Security is available during all open hours</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'Is my library activity private?',
      quickAnswer: 'Yes! We protect your privacy. Browsing history is not tracked.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>Your privacy is protected.</strong> What you read and browse is your business.
          </p>
          <p className="font-medium mt-4">What we protect:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Borrowing history</strong> - deleted after items returned (unless you opt in to keep it)</li>
            <li><strong>Computer browsing</strong> - automatically cleared after each session</li>
            <li><strong>Search history</strong> - not tracked or stored</li>
            <li><strong>Personal information</strong> - never sold or shared</li>
          </ul>
          <p className="font-medium mt-4">Your rights:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>You can request to see what data we have about you</li>
            <li>You can request deletion of your data</li>
            <li>We require a court order to share your information with anyone</li>
          </ul>
          <p className="mt-4 text-sm">
            Read our full <Link to="/privacy" className="text-lsc-rose hover:underline">Privacy Policy</Link> for details.
          </p>
        </div>
      ),
    },
  ],
}
