/**
 * FAQ Category: Digital Resources
 */
import { Link } from 'react-router-dom'
import { Smartphone } from 'lucide-react'
import type { FAQCategory } from './types'

export const digitalCategory: FAQCategory = {
  id: 'digital',
  title: 'Digital Resources',
  icon: <Smartphone className="w-5 h-5" />,
  description: 'eBooks, audiobooks, streaming, and online databases',
  items: [
    {
      question: 'How do I access eBooks and audiobooks?',
      quickAnswer: 'Use Palace Project (open-source ebook app), Project Gutenberg (free classics), or browse Indie Authors.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Multiple options, no single vendor:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Download the <strong>Palace Project</strong> app (free, open-source) - eBooks and audiobooks from library-controlled collections, no corporate middlemen.</li>
            <li>Visit <strong>Project Gutenberg</strong> - 75,000+ free classic eBooks, no account needed, keep forever</li>
            <li>Browse our <strong>Indie Author</strong> catalog - staff-vetted independent writers</li>
          </ol>
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Want films and documentaries?</strong> Try <strong>Kanopy</strong> - indie films, docs, and educational content. 10 plays/month.
          </p>
        </div>
      ),
    },
    {
      question: 'What digital resources are available?',
      quickAnswer: 'eBooks, movies, documentaries, courses, languages, music, research databases, and more.',
      answer: (
        <div className="space-y-3">
          <div className="grid gap-2 text-sm">
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Palace Project</strong> - eBooks and audiobooks (open-source, library-built)
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Kanopy</strong> - Independent films, documentaries, educational content
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Project Gutenberg</strong> - 75,000+ free classic eBooks
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Indie Authors</strong> - Staff-vetted independent writers
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Freegal Music</strong> - Stream and download music (keep downloads forever)
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>LinkedIn Learning</strong> - Professional courses
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Mango Languages</strong> - Learn 70+ languages
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Consumer Reports</strong> - Product reviews
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>PressReader</strong> - 7,000+ newspapers and magazines
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <strong>Ancestry Library Edition</strong> - Genealogy (in-library only)
            </div>
          </div>
          <p className="text-sm mt-3">See the full list on our <Link to="/digital" className="text-brand-accent hover:underline">Digital Resources page</Link>.</p>
        </div>
      ),
    },
    {
      question: 'Can I use digital resources from home?',
      quickAnswer: 'Most yes! Some (like Ancestry) are in-library only.',
      answer: (
        <div className="space-y-3">
          <p><strong>Most resources:</strong> Yes, use them anywhere with your library card. Palace Project, Kanopy, Project Gutenberg, Freegal, PressReader, LinkedIn Learning, and Mango Languages all work from home.</p>
          <p className="font-medium mt-3">In-library only:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Ancestry Library Edition</li>
            <li>AI Writing Assistant</li>
            <li>Some specialized research databases</li>
          </ul>
          <p className="text-sm mt-3">(These have licensing rules that require in-person use.)</p>
        </div>
      ),
    },
    {
      question: "Why can't I find a specific eBook?",
      quickAnswer: "It may not be available on our current services. You can request a purchase.",
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Common reasons:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Publisher didn't make it available</strong> to libraries on the services we carry</li>
            <li><strong>It's a newer title</strong> - check Palace Project first, or request a purchase</li>
            <li><strong>We don't own it yet</strong> - you can request a purchase</li>
          </ul>
          <p className="mt-4 text-sm">Most of our services (Palace Project, Kanopy, Project Gutenberg, Freegal) don't have waitlists - content is either available instantly or not in the catalog. If you can't find something, ask us and we'll help track it down.</p>
        </div>
      ),
    },
    {
      question: 'How do I download eBooks to my e-reader?',
      quickAnswer: 'Palace Project: borrow and download ePub. Gutenberg: download any format directly.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">From Palace Project:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Open the Palace Project app or website</li>
            <li>Find and borrow the book</li>
            <li>Download for offline reading - returns automatically when lending period ends</li>
          </ol>
          <p className="font-medium mt-4">From Project Gutenberg:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Find book on gutenberg.org</li>
            <li>Download EPUB (most e-readers) or Kindle format</li>
            <li>Transfer to your device - it's yours to keep forever</li>
          </ol>
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Need help?</strong> We offer free one-on-one tutorials!
          </p>
        </div>
      ),
    },
  ],
}
