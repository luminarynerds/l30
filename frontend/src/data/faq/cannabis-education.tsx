/**
 * FAQ Category: Cannabis Education Collection
 */
import { Link } from 'react-router-dom'
import { Leaf } from 'lucide-react'
import type { FAQCategory } from './types'

export const cannabisEducationCategory: FAQCategory = {
  id: 'cannabis-education',
  title: 'Cannabis Education Collection',
  icon: <Leaf className="w-5 h-5" />,
  description: 'Our 21+ educational resource on cannabis information',
  items: [
    {
      question: 'What is the Cannabis Education Collection?',
      quickAnswer: '500+ educational strain profiles, guides, and community discussions. For adults 21+ only.',
      answer: (
        <div className="space-y-3">
          <p>Our <strong>Cannabis Education Collection</strong> is a library resource that provides factual, educational information about cannabis — including strain profiles, terpene guides, and responsible use information.</p>
          <p className="font-medium mt-4">What's included:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg"><strong>500+</strong> strain profiles (Indica, Sativa, Hybrid)</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg"><strong>100+</strong> educational articles on cannabis topics</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Terpene guides and cannabinoid information</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Responsible use guidelines</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Community discussions (1,000+ members)</div>
          </div>
          <p className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg text-yellow-800 dark:text-yellow-200 text-sm">
            <strong>Age restriction:</strong> This collection is available to users 21 and older. One-time age verification is included.
          </p>
        </div>
      ),
    },
    {
      question: 'Why do I need to verify my age to access it?',
      quickAnswer: 'The collection contains adult content. We require a one-time date-of-birth verification for 21+ access.',
      answer: (
        <div className="space-y-3">
          <p>Like other adult-only resources, the Cannabis Education Collection is restricted to patrons <strong>21 years of age or older</strong>.</p>
          <p className="font-medium mt-4">How verification works:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Enter your date of birth when prompted</li>
            <li>Accept the terms and privacy policy</li>
            <li>Access is granted — this is a one-time step</li>
          </ol>
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Privacy:</strong> Your date of birth is used only for age verification and is handled in accordance with our <Link to="/privacy" className="text-brand-accent hover:underline">Privacy Policy</Link>.
          </p>
        </div>
      ),
    },
    {
      question: 'Does the library sell cannabis or cannabis products?',
      quickAnswer: 'No. This is an educational resource only. No products are sold or distributed.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
            <strong>No.</strong> The library does not sell, distribute, or endorse cannabis products of any kind.
          </p>
          <p className="mt-4">The Cannabis Education Collection is an <strong>educational resource only</strong> — the same way we offer books about cooking without selling food, or books about investing without selling stocks.</p>
          <p className="font-medium mt-4">Our purpose:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Provide factual, unbiased information</li>
            <li>Support informed decision-making for adults</li>
            <li>Reduce harm through education</li>
          </ul>
        </div>
      ),
    },
  ],
}
