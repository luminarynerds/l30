/**
 * FAQ Category: Library Cards & Accounts
 */
import { Link } from 'react-router-dom'
import { CreditCard } from 'lucide-react'
import type { FAQCategory } from './types'
import { libraryConfig } from '@/config/library'

export const libraryCardsCategory: FAQCategory = {
  id: 'library-cards',
  title: 'Library Cards & Accounts',
  icon: <CreditCard className="w-5 h-5" />,
  description: 'Getting started with your library membership',
  items: [
    {
      question: 'How do I get a library card?',
      quickAnswer: 'Bring ID + proof of address. Free for residents. Options available if no fixed address.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">What to bring:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Photo ID (driver's license, passport, etc.)</li>
            <li>Proof of address (utility bill, lease, or government mail)</li>
          </ul>
          <p className="font-medium mt-4">Cost:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><strong>{libraryConfig.city} residents:</strong> Free</li>
            <li><strong>Non-residents:</strong> $50/year</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-brand-accent-light/80 text-sm">
            <strong>No permanent address?</strong> We have options for you - see the next question below.
          </p>
          <p className="mt-3 text-sm">You can also start online through our <Link to="/account" className="text-brand-accent hover:underline">Account page</Link>.</p>
        </div>
      ),
    },
    {
      question: "What if I don't have a permanent address?",
      quickAnswer: 'You can still get a card! Use a shelter, agency letter, or the library address.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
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
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Need help?</strong> Ask for a supervisor at the circulation desk, or call ahead: <a href="tel:5558675309" className="text-brand-accent hover:underline">{libraryConfig.phone}</a>. We're here to help, not judge.
          </p>
        </div>
      ),
    },
    {
      question: `Can I get a library card if I don't live in ${libraryConfig.city}?`,
      quickAnswer: 'Yes! $50/year, or free if you live in Elmdale or Thornbury.',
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
      question: 'How do I replace a lost library card?',
      quickAnswer: '$2 fee. Bring photo ID to the desk.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Steps:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Come to the circulation desk</li>
            <li>Bring your photo ID</li>
            <li>Pay the $2 replacement fee</li>
          </ol>
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Tip:</strong> You can use our mobile app as a digital library card while you wait!
          </p>
        </div>
      ),
    },
    {
      question: 'Can children get their own library card?',
      quickAnswer: 'Yes, any age! Under 14 needs parent signature. Parents can see checkouts and holds.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Children of any age can have their own card.</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Ages 0-13:</strong> Parent/guardian must sign the application</li>
            <li><strong>Ages 14-17:</strong> Can sign themselves, plus get extra digital resources</li>
          </ul>
          <p className="mt-3 p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200 text-sm">
            <strong>For parents:</strong> You can link your child's account to yours to view their
            checkouts, holds, and fines from your account. Children's reading history is private and
            never shared outside the family. Any fines on their account appear in your family overview.
          </p>
        </div>
      ),
    },
    {
      question: 'What happens when my card expires?',
      quickAnswer: 'Renewing is free and easy. Your holds and account data are never lost.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-brand-accent-light/80">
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
      question: 'How do I update my contact information?',
      quickAnswer: 'Email/phone: update online. Address: visit in person.',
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
          <p className="mt-4 text-sm">Or call us: <a href="tel:5558675309" className="text-brand-accent hover:underline font-medium">{libraryConfig.phone}</a></p>
        </div>
      ),
    },
  ],
}
