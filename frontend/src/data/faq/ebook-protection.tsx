/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: eBook Protection (Readium LCP)
 */
import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import type { FAQCategory } from './types'

export const ebookProtectionCategory: FAQCategory = {
  id: 'ebook-protection',
  title: 'eBook Protection & DRM',
  icon: <ShieldCheck className="w-5 h-5" aria-hidden="true" />,
  description: 'How we protect indie eBooks',
  featureFlag: 'indie_platform_enabled',
  items: [
    {
      question: 'What eBook protection does the library use?',
      quickAnswer: 'Readium LCP — an open-source, reader-friendly content protection standard.',
      answer: (
        <div className="space-y-3">
          <p>We use <strong>Readium LCP</strong> (Licensed Content Protection), an open standard developed by the <strong>Readium Foundation</strong> and managed by <strong>EDRLab</strong>.</p>
          <p className="font-medium mt-4">Why LCP instead of traditional DRM?</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Open source</strong> — no single company controls it</li>
            <li><strong>Reader-friendly</strong> — works on any LCP-compatible app, no proprietary lock-in</li>
            <li><strong>Privacy-respecting</strong> — no tracking or phoning home</li>
            <li><strong>Library-built</strong> — designed by libraries, for libraries</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Note:</strong> Open access books (Project Gutenberg, public domain) have <strong>no protection</strong> at all — they're free to download and keep forever. LCP only applies to indie author works where the author has opted in.
          </p>
        </div>
      ),
    },
    {
      question: 'How do I read LCP-protected eBooks?',
      quickAnswer: 'Use any LCP-compatible reading app like Thorium Reader, Aldiko, or Palace Project.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Compatible reading apps:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Thorium Reader</strong> — Desktop (Windows, Mac, Linux). Free, open-source.
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Aldiko Next</strong> — Android and iOS. Free.
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Palace Project</strong> — iOS and Android. Free, library-focused.
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Cantook by De Marque</strong> — Web-based reader.
            </div>
          </div>
          <p className="font-medium mt-4">How it works:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Borrow an indie eBook from the catalog</li>
            <li>Download the file (it comes with an LCP license)</li>
            <li>Open in any compatible app — enter your passphrase if prompted</li>
            <li>Read! The book automatically expires when the lending period ends.</li>
          </ol>
        </div>
      ),
    },
    {
      question: 'Are LCP certificates available for testing?',
      quickAnswer: 'Yes — test certificates are generated automatically. Production certs require EDRLab.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes, for development and testing.</strong> Our LCP server generates self-signed test certificates automatically on first startup. These work for:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Local development and integration testing</li>
            <li>Verifying the encryption/decryption workflow</li>
            <li>Testing with Thorium Reader (which accepts test certs)</li>
          </ul>
          <p className="font-medium mt-4">For production use:</p>
          <p>Production certificates must be obtained from <strong>EDRLab</strong> (European Digital Reading Lab). They issue certificates that are trusted by all LCP-compliant reading apps.</p>
          <div className="mt-4 p-3 bg-status-warning-50 dark:bg-status-warning-900/20 rounded-lg text-status-warning-800 dark:text-status-warning-200 text-sm">
            <strong>Important:</strong> Test certificates only work with apps that explicitly enable test mode. Patrons using standard app installs won't be able to open test-encrypted books — production certs are required for real lending.
          </div>
        </div>
      ),
    },
    {
      question: 'How do I get production LCP certificates?',
      quickAnswer: 'Contact EDRLab — they handle all production certificate issuance for LCP.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Contact EDRLab:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Website:</strong>{' '}
              <a href="https://www.edrlab.org/readium-lcp/" className="text-lsc-rose hover:underline" target="_blank" rel="noopener noreferrer">
                edrlab.org/readium-lcp
              </a>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Email:</strong>{' '}
              <a href="mailto:contact@edrlab.org" className="text-lsc-rose hover:underline">
                contact@edrlab.org
              </a>
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Location:</strong> Paris, France (non-profit under Readium Foundation)
            </div>
          </div>
          <p className="font-medium mt-4">What to expect:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li><strong>Apply</strong> — describe your library/platform and intended use</li>
            <li><strong>Agreement</strong> — sign the LCP adopter agreement (standard terms, no exclusivity)</li>
            <li><strong>Certificate issued</strong> — EDRLab provides your production certificate and private key</li>
            <li><strong>Install</strong> — replace the test certs on your LCP server</li>
          </ol>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Cost:</strong> EDRLab membership and LCP licensing fees apply. Libraries and non-profits may qualify for reduced rates. Contact them directly for current pricing.
          </p>
        </div>
      ),
    },
    {
      question: 'Why not just use regular DRM like Adobe or Kindle?',
      quickAnswer: 'It keeps your choices open, costs less, and respects your privacy.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Problems with proprietary DRM:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Adobe DRM</strong> — requires Adobe accounts, Adobe servers, ADE software. If Adobe changes terms or shuts down, your books stop working.</li>
            <li><strong>Kindle DRM</strong> — only works on Amazon devices/apps. No interoperability.</li>
            <li><strong>Both</strong> — track reader behavior and report back to corporate servers.</li>
          </ul>
          <p className="font-medium mt-4">What LCP does differently:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Works on any compliant app — <strong>your choice</strong>, not a vendor's</li>
            <li>No external accounts required</li>
            <li>No usage tracking sent to third parties</li>
            <li>Open standard — can't be revoked by a single company</li>
            <li>Library runs its own server — <strong>full control</strong></li>
          </ul>
        </div>
      ),
    },
    {
      question: 'Is DRM applied to all eBooks?',
      quickAnswer: 'No — only indie titles where the author opts in. Public domain books are completely free.',
      answer: (
        <div className="space-y-3">
          <p><strong>No.</strong> We only apply LCP protection when it makes sense:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
              <strong>No protection:</strong> Project Gutenberg, Standard Ebooks, public domain works — download and keep forever
            </div>
            <div className="p-2 bg-status-warning-50 dark:bg-status-warning-900/20 rounded-lg text-status-warning-800 dark:text-status-warning-200">
              <strong>LCP protected:</strong> Indie author titles (only when the author opts in) — time-limited lending with automatic return
            </div>
          </div>
          <p className="mt-4 text-sm">
            Authors choose whether to enable protection when submitting to the <Link to="/indie" className="text-lsc-rose hover:underline">Indie Catalog</Link>. We recommend it for paid content but never force it.
          </p>
        </div>
      ),
    },
  ],
}
