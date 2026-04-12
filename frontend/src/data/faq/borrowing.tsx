/**
 * FAQ Category: Borrowing & Returns
 */
import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { t } from '@/i18n'
import type { FAQCategory } from './types'

/**
 * Returns the Borrowing FAQ category with translated question/title/description/quickAnswer.
 * Uses a getter-based object so values are re-read on each access (and thus update on
 * language change, as long as the consuming React component re-renders).
 */
export const borrowingCategory: FAQCategory = {
  id: 'borrowing',
  get title() { return t('faqData.borrowing.title') },
  icon: <BookOpen className="w-5 h-5" aria-hidden="true" />,
  get description() { return t('faqData.borrowing.description') },
  items: [
    {
      get question() { return t('faqData.borrowing.items.0.question') },
      get quickAnswer() { return t('faqData.borrowing.items.0.quickAnswer') },
      answer: (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">Books & Audiobooks</span>
              <span className="block text-lsc-orange font-bold">3 weeks</span>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">DVDs & Blu-rays</span>
              <span className="block text-lsc-orange font-bold">1 week</span>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">Magazines</span>
              <span className="block text-lsc-orange font-bold">2 weeks</span>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">New Releases</span>
              <span className="block text-lsc-orange font-bold">2 weeks (no renewal)</span>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">Digital Items</span>
              <span className="block text-lsc-orange font-bold">2-3 weeks</span>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">Museum Passes</span>
              <span className="block text-lsc-orange font-bold">1 week</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      get question() { return t('faqData.borrowing.items.1.question') },
      get quickAnswer() { return t('faqData.borrowing.items.1.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="font-medium">4 ways to renew:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Online through your account</li>
            <li>Call <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a></li>
            <li>Use our mobile app</li>
            <li>Visit us in person</li>
          </ol>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Limits:</strong> Up to 2 renewals per item, unless someone else has placed a hold on it.
          </p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.borrowing.items.2.question') },
      get quickAnswer() { return t('faqData.borrowing.items.2.quickAnswer') },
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
      get question() { return t('faqData.borrowing.items.3.question') },
      get quickAnswer() { return t('faqData.borrowing.items.3.quickAnswer') },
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
      get question() { return t('faqData.borrowing.items.4.question') },
      get quickAnswer() { return t('faqData.borrowing.items.4.quickAnswer') },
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
      get question() { return t('faqData.borrowing.items.5.question') },
      get quickAnswer() { return t('faqData.borrowing.items.5.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="font-medium">3 steps:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Search our <Link to="/catalog" className="text-lsc-orange hover:underline">catalog</Link> (website or app)</li>
            <li>Click <strong>"Place Hold"</strong></li>
            <li>We'll email or text you when it's ready</li>
          </ol>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Pickup window:</strong> 7 days from when we notify you
          </p>
        </div>
      ),
    },
    {
      get question() { return t('faqData.borrowing.items.6.question') },
      get quickAnswer() { return t('faqData.borrowing.items.6.quickAnswer') },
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
      get question() { return t('faqData.borrowing.items.7.question') },
      get quickAnswer() { return t('faqData.borrowing.items.7.quickAnswer') },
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
      get question() { return t('faqData.borrowing.items.8.question') },
      get quickAnswer() { return t('faqData.borrowing.items.8.quickAnswer') },
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-orange-light/80">
            <strong>Fines are capped</strong> so they won't keep growing. We want you to feel comfortable using the library!
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mt-3">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">Daily late fee</span>
              <span className="block text-lsc-orange font-bold">$0.25/day per item</span>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <span className="font-medium">Maximum per item</span>
              <span className="block text-lsc-orange font-bold">$10.00</span>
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
