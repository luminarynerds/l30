/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Indie Authors & eBooks
 */
import { Link } from 'react-router-dom'
import { Feather } from 'lucide-react'
import type { FAQCategory } from './types'
import type { Branding } from '@/contexts/BrandingContext'

export function getIndieCatalogCategory(branding: Branding): FAQCategory {
  return {
  id: 'indie-catalog',
  title: 'Indie Authors & eBooks',
  icon: <Feather className="w-5 h-5" aria-hidden="true" />,
  description: 'Discover and support independent authors',
  featureFlag: 'indie_platform_enabled',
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
            Browse the <Link to="/indie" className="text-lsc-rose hover:underline">Indie Catalog</Link> to discover new authors!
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
            <li>Visit our <Link to="/indie" className="text-lsc-rose hover:underline">Indie Catalog</Link></li>
            <li>Browse or search for books</li>
            <li>Click to read - no app needed!</li>
          </ol>
          <p className="mt-4 p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200 text-sm">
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
            <li>Authors or those with publishing rights may submit</li>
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
            <Link to="/contact" className="text-lsc-rose hover:underline">Contact us</Link> for author submission information.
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
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Note:</strong> Indie author registration is temporarily paused while we improve the system. Email <a href={`mailto:${branding.indie_email}`} className="text-lsc-rose hover:underline">{branding.indie_email}</a> to express interest.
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
            Questions? Email <a href={`mailto:${branding.indie_email}`} className="text-lsc-rose hover:underline">{branding.indie_email}</a> or visit our <Link to="/indie" className="text-lsc-rose hover:underline">Indie Catalog page</Link>.
          </p>
        </div>
      ),
    },
    {
      question: 'How are indie books vetted before they go live?',
      quickAnswer: 'Automated quality checks plus staff review. Nothing goes live without human approval.',
      answer: (
        <div className="space-y-3">
          <p>Every submission goes through a multi-step review before it appears in the catalog:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li><strong>Automated quality check</strong> — File format validation, metadata completeness, and basic content screening</li>
            <li><strong>Staff review</strong> — A librarian reads the submission to check for spam, plagiarism, and suitability for public library audiences</li>
            <li><strong>Decision</strong> — Approved, revision requested (with specific feedback), or returned</li>
          </ol>
          <p className="font-medium mt-4">What we look for:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Original work (no plagiarism or AI-generated spam)</li>
            <li>Complete, readable file with proper formatting</li>
            <li>Appropriate for public library audiences</li>
            <li>Accurate metadata (title, description, genre)</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>What we don't do:</strong> We don't reject books based on viewpoint, genre, or literary style. Our criteria focus on quality and authenticity, not personal taste. We follow ALA intellectual freedom principles.
          </p>
        </div>
      ),
    },
    {
      question: 'What are Indie Vault Access Cards?',
      quickAnswer: 'Subscription cards that give you expanded access to our indie eBook collection.',
      answer: (
        <div className="space-y-3">
          <p><strong>Indie Vault Access Cards</strong> are optional subscription cards that expand your borrowing access to our indie eBook collection.</p>
          <p className="font-medium mt-4">Three tiers available:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Basic ($25/yr)</strong> – 5 borrows/month, 2 concurrent
            </div>
            <div className="p-2 bg-status-warning-50 dark:bg-status-warning-900/20 rounded-lg border border-status-warning-200 dark:border-status-warning-800">
              <strong>Standard ($35/yr)</strong> – 15 borrows/month, 5 concurrent, monthly reading digest
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Unlimited ($50/yr)</strong> – Unlimited borrows, 10 concurrent, early access to new books
            </div>
          </div>
          <p className="mt-4 p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200 text-sm">
            <strong>Note:</strong> Many indie eBooks are still free with your library card. Vault cards are for patrons who want expanded access and want to directly support indie authors.
          </p>
          <p className="mt-3 text-sm">
            <Link to="/indie/vault/subscribe" className="text-lsc-rose hover:underline">View Vault Access Cards</Link>
          </p>
        </div>
      ),
    },
    {
      question: 'Do I need a Vault card to read indie eBooks?',
      quickAnswer: 'No! Many indie eBooks are free. Vault cards expand your access.',
      answer: (
        <div className="space-y-3">
          <p><strong>No.</strong> Our indie catalog includes free titles available to all cardholders. Vault Access Cards are optional and give you:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Higher monthly borrow limits</li>
            <li>More concurrent borrows</li>
            <li>Priority access to popular titles</li>
            <li>Early access to new releases (Unlimited tier)</li>
          </ul>
          <p className="mt-3 text-sm">Think of it like the difference between a free tier and a premium tier: the free version works great, the paid version removes limits.</p>
        </div>
      ),
    },
    {
      question: 'Where does the money from Vault cards go?',
      quickAnswer: 'Revenue is split between author royalties and library collection development.',
      answer: (
        <div className="space-y-3">
          <p>Vault Access Card revenue is split transparently:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Author royalties</strong> – A portion goes directly to indie authors based on borrows</li>
            <li><strong>Collection development</strong> – Funds new indie acquisitions and platform maintenance</li>
            <li><strong>Library operations</strong> – Supports the staff and infrastructure that make it all work</li>
          </ul>
          <p className="mt-3 text-sm">
            We publish financial breakdowns on our <Link to="/transparency/material-costs" className="text-lsc-rose hover:underline">transparency page</Link>.
          </p>
        </div>
      ),
    },
  ],
}
}
