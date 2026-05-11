/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Library Cards & Accounts
 */
import { Link } from 'react-router-dom'
import { CreditCard } from 'lucide-react'
import { t } from '@/i18n'
import type { FAQCategory } from './types'

/**
 * Returns the Library Cards FAQ category with translated question/title/description/quickAnswer.
 * Uses a getter-based object so values are re-read on each access (and thus update on
 * language change, as long as the consuming React component re-renders).
 */
export const libraryCardsCategory: FAQCategory = {
  id: 'library-cards',
  get title() { return t('faqData.libraryCards.title') },
  icon: <CreditCard className="w-5 h-5" aria-hidden="true" />,
  get description() { return t('faqData.libraryCards.description') },
  items: [
    {
      get question() { return t('faqData.libraryCards.items.0.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.0.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="font-medium">What to bring:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Photo ID (driver's license, passport, etc.)</li>
            <li>Proof of address (utility bill, lease, or government mail)</li>
          </ul>
          <p className="font-medium mt-4">Cost:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><strong>Local residents:</strong> Free</li>
            <li><strong>Non-residents:</strong> $50/year</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>No permanent address?</strong> We have options for you - see the next question below.
          </p>
          <p className="mt-3 text-sm">You can also start online through our <Link to="/account" className="text-lsc-rose hover:underline">Account page</Link>.</p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.1.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.1.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>Everyone is welcome at the library.</strong> You do not need a permanent home to get a library card.
          </p>
          <p className="font-medium mt-4">Options for proof of address:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Shelter address</strong> - if you're staying at a shelter, we accept their address</li>
            <li><strong>Social service agency letter</strong> - a letter from a social worker, case manager, or outreach worker</li>
            <li><strong>Use the library's address</strong> - we can use our address for your card</li>
          </ul>
          <p className="font-medium mt-4">What about ID?</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>We accept expired ID</li>
            <li>We accept ID from other provinces/states</li>
            <li>A social service agency can help verify your identity if you have no ID</li>
          </ul>
          <p className="font-medium mt-4">What you can access:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Borrow books, DVDs, and other materials</li>
            <li>Use computers and WiFi</li>
            <li>Access all programs and services</li>
            <li>Use digital resources (eBooks, audiobooks, etc.)</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Need help?</strong> Ask for a supervisor at the circulation desk, or call ahead: <a href="tel:5555550130" className="text-lsc-rose hover:underline">(555) 555-0130</a>. We're here to help, not judge.
          </p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.2.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.2.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Non-residents have two options:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Pay $50/year</strong> - gives full access to everything</li>
            <li><strong>Free card</strong> - if you live in Elmdale or Thornbury (we have a sharing agreement with these communities)</li>
          </ul>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.3.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.3.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Steps:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Come to the circulation desk</li>
            <li>Bring your photo ID</li>
            <li>Pay the $2 replacement fee</li>
          </ol>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Tip:</strong> You can use our mobile app as a digital library card while you wait!
          </p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.4.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.4.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Children of any age can have their own card.</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Ages 0-13:</strong> Parent/guardian must sign the application</li>
            <li><strong>Ages 14-17:</strong> Can sign themselves, plus get extra digital resources</li>
          </ul>
          <p className="mt-3 p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200 text-sm">
            <strong>For parents:</strong> You can link your child's account to yours to view their
            checkouts, holds, and fines from your account. Children's reading history is private and
            never shared outside the family. Any fines on their account appear in your family overview.
          </p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.5.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.5.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80">
            <strong>Don't worry!</strong> Your account data, holds, and reading history are all preserved even if your card expires.
          </p>
          <p className="font-medium mt-3">Key facts:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Cards are valid for <strong>one year</strong></li>
            <li>We'll send you a reminder before it expires</li>
            <li>Renewing is <strong>free</strong> for residents</li>
            <li>Renew online, by phone, or at any branch</li>
            <li>Your holds, lists, and reading history are <strong>never deleted</strong></li>
            <li>If your card lapses, just renew when you can - everything picks up where you left off</li>
          </ul>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.6.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.6.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="font-medium">They serve different purposes:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Library card</strong> — Your membership. Lets you borrow books, DVDs, and other materials at any branch. You apply for one and staff reviews it within 1-2 business days.</li>
            <li><strong>Online account</strong> — Your digital access. Lets you search the catalog, place holds, renew items, access eBooks and audiobooks, and manage your reading history.</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Do I need both?</strong> For the full library experience, yes! But you can create an online account right away while your card application is being reviewed.
          </p>
          <p className="mt-3 text-sm">
            Ready to get started? Follow our <Link to="/get-started" className="text-lsc-rose hover:underline">step-by-step guide</Link>.
          </p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.7.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.7.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>No waiting needed!</strong> You can create your online account immediately — no card required.
          </p>
          <p className="font-medium mt-3">Here's the recommended order:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li><Link to="/card-application" className="text-lsc-rose hover:underline">Apply for your library card</Link> (takes 2 minutes)</li>
            <li><Link to="/register" className="text-lsc-rose hover:underline">Create your online account</Link> right away (takes 1 minute)</li>
            <li>Start exploring the catalog, events, and digital resources</li>
            <li>When your card is approved (1-2 business days), it's linked to your account automatically</li>
          </ol>
          <p className="mt-4 text-sm">
            While waiting for your card, you can already place holds, browse the catalog, and sign up for events with your online account.
          </p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.libraryCards.items.8.question') },
      get quickAnswer() { return t('faqData.libraryCards.items.8.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="font-medium">What you can update online:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Email address</li>
            <li>Phone number</li>
          </ul>
          <p className="font-medium mt-4">What requires an in-person visit:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Home address (bring proof of new address)</li>
          </ul>
          <p className="mt-4 text-sm">Or call us: <a href="tel:5555550130" className="text-lsc-rose hover:underline font-medium">(555) 555-0130</a></p>
        </div>
      ),
    },
  ],
}
