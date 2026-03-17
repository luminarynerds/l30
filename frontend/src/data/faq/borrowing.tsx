/**
 * FAQ Category: Borrowing & Returns
 */
import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import type { FAQCategory } from './types'

export const borrowingCategory: FAQCategory = {
  id: 'borrowing',
  title: 'Borrowing & Returns',
  icon: <BookOpen className="w-5 h-5" />,
  description: 'Loan periods, renewals, and returning items',
  items: [
    {
      question: 'What are the loan periods?',
      quickAnswer: 'Books: 3 weeks. DVDs: 1 week. Magazines: 2 weeks.',
      answer: (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">Books & Audiobooks</span>
              <span className="block text-brand-accent font-bold">3 weeks</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">DVDs & Blu-rays</span>
              <span className="block text-brand-accent font-bold">1 week</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">Magazines</span>
              <span className="block text-brand-accent font-bold">2 weeks</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">New Releases</span>
              <span className="block text-brand-accent font-bold">2 weeks (no renewal)</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">Digital Items</span>
              <span className="block text-brand-accent font-bold">2-3 weeks</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">Museum Passes</span>
              <span className="block text-brand-accent font-bold">1 week</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      question: 'How do I renew items?',
      quickAnswer: 'Online, by phone, app, or in person. Up to 2 renewals.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">4 ways to renew:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Online through your account</li>
            <li>Call <a href="tel:5558675309" className="text-brand-accent hover:underline">(555) 867-5309</a></li>
            <li>Use our mobile app</li>
            <li>Visit us in person</li>
          </ol>
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Limits:</strong> Up to 2 renewals per item, unless someone else has placed a hold on it.
          </p>
        </div>
      ),
    },
    {
      question: 'What happens if I return items late?',
      quickAnswer: 'No daily fines! But 30+ days late = replacement charge.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
            <strong>Good news:</strong> We don't charge daily overdue fines!
          </p>
          <p className="font-medium mt-3">What you need to know:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Items <strong>30+ days late</strong> are marked "lost"</li>
            <li>You'll be charged the replacement cost</li>
            <li><strong>Return the item</strong> and the charge goes away</li>
            <li>A small processing fee may still apply</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'Do you offer interlibrary loan?',
      quickAnswer: "Yes! Free for books, 1-2 weeks to arrive.",
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> If we don't have it, we can get it from another library.</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Wait time:</strong> Usually 1-2 weeks</li>
            <li><strong>Cost for books:</strong> Free</li>
            <li><strong>Cost for special items:</strong> Small fee may apply (academic journals, etc.)</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'Can I return items to any branch?',
      quickAnswer: 'Yes! Return anywhere, we handle the rest.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> Return items to whichever branch is convenient.</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Main branch items → can return to Elmdale</li>
            <li>Elmdale items → can return to Main branch</li>
          </ul>
          <p className="text-sm mt-3">We automatically transfer items back to their home location.</p>
        </div>
      ),
    },
    {
      question: 'How do I place a hold on an item?',
      quickAnswer: "Search catalog → click 'Place Hold' → we'll notify you.",
      answer: (
        <div className="space-y-3">
          <p className="font-medium">3 steps:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Search our <Link to="/catalog" className="text-brand-accent hover:underline">catalog</Link> (website or app)</li>
            <li>Click <strong>"Place Hold"</strong></li>
            <li>We'll email or text you when it's ready</li>
          </ol>
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Pickup window:</strong> 7 days from when we notify you
          </p>
        </div>
      ),
    },
    {
      question: 'What is the Book Drop?',
      quickAnswer: '24/7 return slot outside both branches.',
      answer: (
        <div className="space-y-3">
          <p>A slot where you can return items <strong>any time, day or night</strong>.</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Main branch:</strong> To the right of the front entrance</li>
            <li><strong>Elmdale branch:</strong> Near the parking lot entrance</li>
          </ul>
          <p className="text-sm mt-3">Items returned after hours are checked in the next business day.</p>
        </div>
      ),
    },
    {
      question: 'Will I lose my place in the hold queue?',
      quickAnswer: 'No! Your spot is saved automatically until the item is available.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
            <strong>Your spot is guaranteed.</strong> Once you place a hold, your position in the queue is saved automatically.
          </p>
          <p className="font-medium mt-3">Good to know:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Your position only moves forward, never backward</li>
            <li>You won't lose your place if you log out or close the app</li>
            <li>We'll notify you by email and/or text when it's your turn</li>
            <li>You have <strong>7 days</strong> to pick up once notified</li>
            <li>If you miss the pickup window, you can simply place the hold again</li>
          </ul>
        </div>
      ),
    },
    {
      question: 'How do fines work and how much can they be?',
      quickAnswer: 'Late fees are capped at $0.25/day per item (max $10). Fines under $10 don\'t affect borrowing.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-brand-accent-light/80">
            <strong>Fines are capped</strong> so they won't keep growing. We want you to feel comfortable using the library!
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm mt-3">
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">Daily late fee</span>
              <span className="block text-brand-accent font-bold">$0.25/day per item</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <span className="font-medium">Maximum per item</span>
              <span className="block text-brand-accent font-bold">$10.00</span>
            </div>
          </div>
          <p className="font-medium mt-3">Key facts:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Fines under $10 won't affect your borrowing privileges</li>
            <li>Pay online, by phone, or at any branch</li>
            <li>We accept partial payments</li>
            <li>Digital items return automatically - no late fees possible!</li>
            <li>Payment plans available for larger balances</li>
          </ul>
        </div>
      ),
    },
  ],
}
