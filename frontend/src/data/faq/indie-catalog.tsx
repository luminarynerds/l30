/**
 * FAQ Category: Indie Authors & eBooks
 */
import { Link } from 'react-router-dom'
import { Feather } from 'lucide-react'
import type { FAQCategory } from './types'

export const indieCatalogCategory: FAQCategory = {
  id: 'indie-catalog',
  title: 'Indie Authors & eBooks',
  icon: <Feather className="w-5 h-5" />,
  description: 'Discover and support independent authors',
  items: [
    {
      question: 'What is the Indie Catalog?',
      quickAnswer: 'A collection of eBooks from independent and self-published authors.',
      answer: (
        <div className="space-y-3">
          <p>Our <strong>Indie Catalog</strong> features eBooks from independent and self-published authors.</p>
          <p className="font-medium mt-4">What you'll find:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Unique stories from diverse voices</li>
            <li>Multiple genres and categories</li>
            <li>Curated collections</li>
            <li>Author profiles</li>
          </ul>
          <p className="text-sm mt-3">
            Browse the <Link to="/indie" className="text-lsc-orange hover:underline">Indie Catalog</Link> to discover new authors!
          </p>
        </div>
      ),
    },
    {
      question: 'How do I access indie eBooks?',
      quickAnswer: 'Browse the Indie Catalog on our website - free with your library card!',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">To read indie eBooks:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Visit our <Link to="/indie" className="text-lsc-orange hover:underline">Indie Catalog</Link></li>
            <li>Browse or search for books</li>
            <li>Click to read - no app needed!</li>
          </ol>
          <p className="mt-4 p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200 text-sm">
            <strong>Free!</strong> All indie eBooks are available at no cost with your library card.
          </p>
        </div>
      ),
    },
    {
      question: 'Can I publish my book in the Indie Catalog?',
      quickAnswer: 'Yes! Authors can submit their eBooks for inclusion.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> We welcome submissions from independent authors.</p>
          <p className="font-medium mt-4">Requirements:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>You must be the author or have publishing rights</li>
            <li>eBook format (ePub or PDF)</li>
            <li>Appropriate for public library audiences</li>
          </ul>
          <p className="font-medium mt-4">Process:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Submit through our author portal</li>
            <li>Staff reviews your submission</li>
            <li>If approved, your book is added to the catalog</li>
          </ol>
          <p className="mt-4 text-sm">
            <Link to="/contact" className="text-lsc-orange hover:underline">Contact us</Link> for author submission information.
          </p>
        </div>
      ),
    },
    {
      question: 'What file formats can I submit for the Indie Catalog?',
      quickAnswer: 'PDF, EPUB, or MOBI. EPUB is preferred for the best reading experience.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Accepted formats:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>EPUB</strong> – preferred; works on all e-readers and devices
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>MOBI</strong> – Kindle-compatible format
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>PDF</strong> – accepted but may not reflow well on small screens
            </div>
          </div>
          <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
            <strong>Note:</strong> Indie author registration is temporarily paused while we improve the system. Email <a href="mailto:indie@littleschitt.com" className="text-lsc-orange hover:underline">indie@littleschitt.com</a> to express interest.
          </p>
        </div>
      ),
    },
    {
      question: 'What happens after I submit my book?',
      quickAnswer: 'Staff review in 1–2 days, then a quality check, then it goes live.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Submission stages:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li><strong>Profile review</strong> – staff verify your author profile (usually 1–2 business days)</li>
            <li><strong>File upload</strong> – submit your book file (PDF, EPUB, or MOBI)</li>
            <li><strong>Quality check</strong> – automated review plus a human check for spam/scams</li>
            <li><strong>Approved</strong> – your book goes live and is visible to patrons!</li>
          </ol>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>If changes are needed:</strong> You'll receive clear feedback on exactly what to revise before resubmitting.
          </p>
          <p className="mt-4 text-sm">
            Questions? Email <a href="mailto:indie@littleschitt.com" className="text-lsc-orange hover:underline">indie@littleschitt.com</a> or visit our <Link to="/indie" className="text-lsc-orange hover:underline">Indie Catalog page</Link>.
          </p>
        </div>
      ),
    },
  ],
}
