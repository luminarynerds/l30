/**
 * Indie Vault Pricing & Model Overview
 * Hook → audience lanes → transparency breakdown → closer
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen, Headphones, CreditCard, Package, Globe,
  ArrowRight, ChevronRight, DollarSign, Heart, Building2, Shield,
  Users, Pen, TrendingUp,
} from 'lucide-react'
import { usePageMeta } from '@/hooks/usePageMeta'
import { t } from '@/i18n'

// Price breakdown bar component
function PriceBar({ items, total }: { items: { label: string; amount: number; color: string }[]; total: number }) {
  return (
    <div className="space-y-2">
      <div className="h-3 rounded-full overflow-hidden flex bg-earth-200 dark:bg-earth-700" role="img" aria-label={`Price breakdown: ${items.map(item => `${item.label} $${item.amount.toFixed(2)}`).join(', ')}`}>
        {items.map((item, i) => (
          <div
            key={i}
            className={`${item.color} transition-all duration-500`}
            style={{ width: `${(item.amount / total) * 100}%` }}
            role="progressbar"
            aria-label={`${item.label}: $${item.amount.toFixed(2)} (${((item.amount / total) * 100).toFixed(0)}%)`}
            aria-valuenow={Math.round((item.amount / total) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs text-earth-600 dark:text-earth-300">
            <div className={`w-2 h-2 rounded-full ${item.color}`} />
            <span>{item.label}: <strong className="text-earth-900 dark:text-earth-100">${item.amount.toFixed(2)}</strong></span>
          </div>
        ))}
      </div>
    </div>
  )
}

const tiers = [
  {
    name: 'eBook',
    icon: BookOpen,
    price: 10,
    tagline: 'The foundation. Author-first, always.',
    description: 'Library owns it forever. $8 goes to the author, $1 to the library kitty, $1 covers platform and payment processing.',
    breakdown: [
      { label: 'Author', amount: 8, color: 'bg-emerald-500' },
      { label: 'Library Kitty', amount: 1, color: 'bg-blue-500' },
      { label: 'Platform + Stripe', amount: 1, color: 'bg-lsc-orange' },
    ],
    platformCut: 1,
  },
  {
    name: 'Audiobook',
    icon: Headphones,
    price: 12,
    tagline: 'Creator keeps almost everything.',
    description: 'The $2 premium covers higher storage and bandwidth for audio files.',
    breakdown: [
      { label: 'Author', amount: 11.05, color: 'bg-emerald-500' },
      { label: 'Stripe', amount: 0.65, color: 'bg-slate-400' },
      { label: 'Platform', amount: 0.30, color: 'bg-lsc-orange' },
    ],
    platformCut: 0.30,
  },
  {
    name: 'Access It Now Card',
    icon: CreditCard,
    price: 25,
    tagline: 'Instant access + limited-edition collectible.',
    description: 'Numbered physical card with unique art per library. Prints when 24 patrons preorder through the catalog.',
    image: '/images/indie/vault/card-glacial-protocol.webp',
    imageAlt: 'The Glacial Protocol - System Edge Series collectible card',
    breakdown: [
      { label: 'Author', amount: 9, color: 'bg-emerald-500' },
      { label: 'Library', amount: 9, color: 'bg-blue-500' },
      { label: 'Card print', amount: 2.50, color: 'bg-amber-500' },
      { label: 'Shipping', amount: 1.75, color: 'bg-amber-400' },
      { label: 'Stripe', amount: 1.03, color: 'bg-slate-400' },
      { label: 'Platform', amount: 1.72, color: 'bg-lsc-orange' },
    ],
    platformCut: 1.72,
  },
  {
    name: 'Bundle: Card + Paperback',
    icon: Package,
    price: 40,
    tagline: 'Card plus paperback for only $15 more.',
    description: 'The collectible card and a printed paperback, shipped together. Higher platform share here covers print fulfillment and shipping coordination for two physical items.',
    image: '/images/indie/vault/book-cover-sample.webp',
    imageAlt: 'Love on the Court by Sarah Jenkins - sample paperback',
    breakdown: [
      { label: 'Author', amount: 9, color: 'bg-emerald-500' },
      { label: 'Library', amount: 9, color: 'bg-blue-500' },
      { label: 'Card print', amount: 2.50, color: 'bg-amber-500' },
      { label: 'Card ship', amount: 1.75, color: 'bg-amber-400' },
      { label: 'Book print', amount: 4.50, color: 'bg-amber-500' },
      { label: 'Book ship', amount: 3.50, color: 'bg-amber-400' },
      { label: 'Stripe', amount: 1.46, color: 'bg-slate-400' },
      { label: 'Platform', amount: 8.29, color: 'bg-lsc-orange' },
    ],
    platformCut: 8.29,
  },

  {
    name: 'Out-of-County Access',
    icon: Globe,
    price: 49,
    tagline: '$49/year. Full catalog access from anywhere.',
    description: 'Annual billing. Catalog access, hold queues, and card presale eligibility.',
    breakdown: [
      { label: 'Royalty pool', amount: 18, color: 'bg-emerald-500' },
      { label: 'Library', amount: 20, color: 'bg-blue-500' },
      { label: 'Stripe', amount: 1.72, color: 'bg-slate-400' },
      { label: 'Platform', amount: 9.28, color: 'bg-lsc-orange' },
    ],
    platformCut: 9.28,
    perYear: true,
  },
]

type Lane = 'librarian' | 'reader' | 'author'

export default function IndieVaultSubscriptionPage(): React.ReactElement {
  const [activeLane, setActiveLane] = useState<Lane | null>(null)

  usePageMeta({
    title: 'Indie Author Vault',
    description: 'Indie books, collectible cards, and a library program that pays for itself. See exactly where every dollar goes.',
    canonicalPath: '/indie/vault/subscribe',
    ogTitle: 'Indie Author Vault - L30',
    ogDescription: 'Authors keep $8 of every $10 eBook. $1 goes to the library kitty. $1 covers platform and processing. See the full breakdown.',
    ogType: 'product',
  })

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Indie Author Vault - L30',
    description: 'Indie books, collectible cards, and a library program that pays for itself.',
    url: 'https://l30.org/indie/vault/subscribe',
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://l30.org/' },
        { '@type': 'ListItem', position: 2, name: 'Indie Vault', item: 'https://l30.org/indie' },
        { '@type': 'ListItem', position: 3, name: 'About the program', item: 'https://l30.org/indie/vault/subscribe' },
      ],
    },
    mainEntity: {
      '@type': 'OfferCatalog',
      name: 'L30 Indie Author Vault Products',
      itemListElement: tiers.map((tier, i) => ({
        '@type': 'Offer',
        position: i + 1,
        name: tier.name,
        price: tier.price,
        priceCurrency: 'USD',
        description: tier.description,
      })),
    },
  }

  return (
    
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-16">

      {/* Structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Hero: genre-aware, what-is-this-first */}
      <header className="text-center space-y-6 max-w-3xl mx-auto">
        <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-lsc-dark dark:text-lsc-cream leading-[1.1]">
          Indie books. Fair royalties.<br />
          <span className="text-lsc-orange">Your library's catalog, expanded.</span>
        </h1>
        <p className="text-lg text-earth-600 dark:text-earth-300 max-w-2xl mx-auto leading-relaxed">
          Authors submit their work and keep 80% of every sale. $1 goes to a library kitty that funds new acquisitions. $1 covers platform and payment processing. No listing fees, no catches.
          Libraries get vetted indie titles licensed under Creative Commons alongside their existing collection.
          Patrons discover local voices they can't find anywhere else.
          This page shows exactly how it works and where every dollar goes.
        </p>
      </header>

      {/* Audience lanes */}
      <section className="space-y-6">
        <div className="grid md:grid-cols-3 gap-4" role="tablist" aria-label={t('aria.indieVaultSubscription.chooseYourPerspective')}>
          {([
            {
              id: 'librarian' as Lane,
              icon: Building2,
              label: "I'm a librarian",
              sublabel: 'ROI, pricing, how it fits your collection',
            },
            {
              id: 'reader' as Lane,
              icon: Users,
              label: "I'm a reader",
              sublabel: 'Cards, books, and how to get them',
            },
            {
              id: 'author' as Lane,
              icon: Pen,
              label: "I'm an author",
              sublabel: 'Earnings, reach, and getting started',
            },
          ]).map((lane) => (
            <button
              key={lane.id}
              role="tab"
              aria-selected={activeLane === lane.id}
              aria-controls={`lane-panel-${lane.id}`}
              onClick={() => setActiveLane(activeLane === lane.id ? null : lane.id)}
              className={`p-6 rounded-xl border-2 text-left transition-colors ${
                activeLane === lane.id
                  ? 'border-lsc-orange bg-lsc-orange/5 dark:bg-lsc-orange/10'
                  : 'border-earth-200 dark:border-earth-700 bg-white/50 dark:bg-earth-800/30 hover:border-earth-300 dark:hover:border-earth-600'
              }`}
            >
              <lane.icon className={`w-6 h-6 mb-3 ${activeLane === lane.id ? 'text-lsc-orange' : 'text-earth-600 dark:text-earth-500'}`} />
              <p className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream">{lane.label}</p>
              <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">{lane.sublabel}</p>
            </button>
          ))}
        </div>

        {/* Librarian lane */}
        {activeLane === 'librarian' && (
          <div id="lane-panel-librarian" role="tabpanel" className="space-y-6">
            <div className="rounded-xl border-2 border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 p-8 space-y-6">
              <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                A self-funded indie tier alongside your existing collection
              </h2>
              <p className="text-earth-600 dark:text-earth-300 leading-relaxed">
                This does not replace your standing orders or materials budget. It adds a new layer:
                locally sourced indie titles that generate their own revenue through collectible card sales.
                Card revenue from patron purchases funds new title acquisitions. That money buys more titles.
                Those titles generate more cards. The collection grows without touching your materials budget.
              </p>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="space-y-1">
                  <p className="font-mono text-3xl font-bold text-blue-600 dark:text-blue-400">$200</p>
                  <p className="text-sm text-earth-600 dark:text-earth-300">Library buys 20 titles</p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-3xl font-bold text-blue-600 dark:text-blue-400">$360<span className="text-lg">/mo</span></p>
                  <p className="text-sm text-earth-600 dark:text-earth-300">From 40 Access It Now Cards/month across all titles</p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-3xl font-bold text-blue-600 dark:text-blue-400">$4,320<span className="text-lg">/yr</span></p>
                  <p className="text-sm text-earth-600 dark:text-earth-300">Card revenue alone funds new title purchases each month</p>
                </div>
              </div>
              <p className="text-sm text-earth-600 dark:text-earth-400 border-t border-blue-200 dark:border-blue-900/50 pt-4">
                These numbers assume 2 card sales per title per month across a 20-title collection.
                Actual results depend on your patron base and how actively you promote the collection.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
                >
                  Talk to us about getting started
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#full-breakdown"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 border-2 border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 font-semibold transition-colors"
                >
                  See the full pricing breakdown
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Reader lane */}
        {activeLane === 'reader' && (
          <div id="lane-panel-reader" role="tabpanel" className="space-y-6">
            <div className="rounded-xl border-2 border-lsc-orange/30 dark:border-lsc-orange/20 bg-lsc-orange/5 dark:bg-lsc-orange/5 p-8 space-y-6">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="flex-1 space-y-4">
                  <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    Collect limited-edition author cards. Read indie books. Support local writers.
                  </h2>
                  <p className="text-earth-600 dark:text-earth-300 leading-relaxed">
                    Every card is numbered, unique to your library, and features original art.
                    Some are limited to 100 prints. When they sell out, they are gone.
                    Browse indie romance, horror, sci-fi, literary fiction, poetry, and more
                    from authors in your community.
                  </p>
                  <p className="text-earth-600 dark:text-earth-300 leading-relaxed">
                    An Access It Now Card is a $5 hold that gets you the eBook immediately
                    plus a physical collectible card. Pick up at your library for free or ship direct to you for $2.
                    Cards print once 24 people preorder through the catalog,
                    so you know there is real interest before anything goes to press.
                  </p>
                  <p className="text-sm text-earth-600 dark:text-earth-400">
                    Not near this library? The Out-of-County Access pass ($49/year) gives you full
                    catalog access, hold queues, and card presale eligibility from anywhere.
                  </p>
                </div>
                <img
                  src="/images/indie/vault/card-hero-margaux.webp"
                  alt="L30 Collector Series card, front and back"
                  className="rounded-xl shadow-lg w-full md:w-64 lg:w-80 flex-shrink-0"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  to="/indie/cards"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 font-semibold transition-colors"
                >
                  Browse available cards
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/indie/discover"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 border-2 border-lsc-orange text-lsc-orange rounded-lg hover:bg-lsc-orange/10 font-semibold transition-colors"
                >
                  Explore indie books
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Author lane */}
        {activeLane === 'author' && (
          <div id="lane-panel-author" role="tabpanel" className="space-y-6">
            <div className="rounded-xl border-2 border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-8 space-y-6">
              <div className="flex items-start gap-6">
                <div className="flex-1 space-y-4">
                  <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    Your book in libraries. Your name on a collectible card. Your royalties, not ours.
                  </h2>
                  <p className="text-earth-600 dark:text-earth-300 leading-relaxed">
                    Submit your eBook or audiobook. There is no listing fee, no submission fee, no annual commitment.
                    When a library buys your $10 eBook, you get $8. $1 goes into a library kitty that funds
                    new title purchases — growing the collection that carries your book. $1 covers platform and
                    payment processing. We show every dollar on this page because we think you should see it.
                  </p>
                  <p className="text-earth-600 dark:text-earth-300 leading-relaxed">
                    When patrons buy Access It Now Cards for your title, you earn $9 per card on top of the
                    original sale. Ten cards from one library in a year puts $90 in your pocket from a single title.
                    Scale that to ten libraries and you are looking at $1,000 or more annually.
                  </p>
                </div>
                <img
                  src="/images/indie/vault/card-author-sample.webp"
                  alt="Indie Author Trading Card sample"
                  loading="lazy"
                  className="w-20 sm:w-28 md:w-36 rounded-lg shadow-lg -mt-2 flex-shrink-0 hidden sm:block"
                />
              </div>
              <div className="grid md:grid-cols-3 gap-4 text-center">
                <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
                  <p className="text-xs text-earth-600 dark:text-earth-400 mb-1">1 library, Year 1</p>
                  <p className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">~$100</p>
                </div>
                <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
                  <p className="text-xs text-earth-600 dark:text-earth-400 mb-1">10 libraries</p>
                  <p className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">$1,000+</p>
                </div>
                <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
                  <p className="text-xs text-earth-600 dark:text-earth-400 mb-1">50 libraries</p>
                  <p className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">$5,000+</p>
                </div>
              </div>
              <p className="text-sm text-earth-600 dark:text-earth-300">
                The book never expires, never gets pulled, never stops earning from cards.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  to="/indie/author/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold transition-colors"
                >
                  Register as an author
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#full-breakdown"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/30 font-semibold transition-colors"
                >
                  See exactly where the money goes
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* If no lane selected, show a brief summary of all three value props */}
        {activeLane === null && (
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Heart,
                title: 'Authors keep almost everything',
                detail: '$8 of every $10 eBook goes to the author. $1 funds the library kitty. $1 covers platform + processing.',
              },
              {
                icon: TrendingUp,
                title: 'Libraries build self-sustaining collections',
                detail: 'Card revenue from patrons funds new title purchases. No budget impact.',
              },
              {
                icon: Shield,
                title: 'Transparent and simple',
                detail: '$1 per sale covers platform and processing. No listing fee, no submission fee, no minimum purchase. Every dollar accounted for.',
              },
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 rounded-xl border border-earth-200 dark:border-earth-700 bg-white/50 dark:bg-earth-800/30"
              >
                <item.icon className="w-6 h-6 text-lsc-orange mb-3" />
                <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-2">{item.title}</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bridge to pricing breakdown */}
      <section id="full-breakdown" className="space-y-8 scroll-mt-8">
        <div className="text-center space-y-2">
          <p className="font-mono text-xs tracking-[0.2em] uppercase text-lsc-orange">
            Transparent Pricing
          </p>
          <h2 className="font-serif text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            Where every dollar goes
          </h2>
          <p className="text-earth-600 dark:text-earth-400 max-w-xl mx-auto">
            Five products. Every cost broken down by recipient. No hidden fees, no fine print.
          </p>
        </div>

        <div className="space-y-4">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className="rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 overflow-hidden"
            >
              <div className="p-6 space-y-4">
                {/* Header row */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-lsc-orange/10">
                      <tier.icon className="w-5 h-5 text-lsc-orange" />
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {tier.name}
                      </h3>
                      <p className="text-sm text-earth-600 dark:text-earth-400 mt-0.5">
                        {tier.tagline}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">${tier.price}</span>
                    {tier.perYear && <span className="text-sm text-earth-600 dark:text-earth-400">/yr</span>}
                  </div>
                </div>

                {/* Description + optional image */}
                <div className={tier.image ? "flex gap-6 items-start" : ""}>
                  <div className="flex-1">
                    <p className="text-sm text-earth-600 dark:text-earth-300">{tier.description}</p>
                  </div>
                  {tier.image && (
                    <img
                      src={tier.image}
                      alt={tier.imageAlt || ''}
                      loading="lazy"
                      className="w-20 sm:w-32 md:w-40 rounded-lg shadow-lg flex-shrink-0"
                    />
                  )}
                </div>

                {/* Price breakdown bar */}
                <PriceBar items={tier.breakdown} total={tier.price} />

                {/* Platform cut callout */}
                <div className="flex items-center gap-2 pt-2 border-t border-earth-100 dark:border-earth-700">
                  <DollarSign className="w-4 h-4 text-earth-600" />
                  <span className="text-xs text-earth-600 dark:text-earth-400">
                    Platform keeps{' '}
                    <strong className="text-earth-700 dark:text-earth-200">
                      ${tier.platformCut.toFixed(2)}
                    </strong>
                    {' '}({((tier.platformCut / tier.price) * 100).toFixed(0)}% of price)
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* What's NOT in the pricing */}
      <section className="text-center space-y-6 max-w-2xl mx-auto">
        <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
          What we will never charge for
        </h2>
        <p className="sr-only">The following items are crossed out to indicate we do not charge for them:</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3" role="list">
          {[
            'Monthly subscription for libraries',
            'Listing fee for authors',
            'Submission fee',
            'Annual commitment',
            'Minimum purchase',
            'Hidden fees',
          ].map((item, i) => (
            <div
              key={i}
              role="listitem"
              aria-label={`No ${item.toLowerCase()}`}
              className="p-3 rounded-lg border border-earth-200 dark:border-earth-700 text-sm text-earth-600 dark:text-earth-300 line-through decoration-lsc-orange/60 decoration-2"
            >
              {item}
            </div>
          ))}
        </div>

        {/* The strongest line on the page. Give it room to breathe. */}
        <div className="pt-4">
          <p className="font-serif text-xl md:text-2xl text-lsc-dark dark:text-lsc-cream leading-relaxed">
            $1 per sale covers everything — payment processing, hosting, and platform.
            The other $9 goes to the people who matter.
          </p>
          <p className="font-serif text-xl md:text-2xl text-lsc-orange mt-2">
            Authors and libraries. That is the point.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="text-center space-y-6 py-8 border-t border-earth-200 dark:border-earth-700">
        <h2 className="font-serif text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
          Ready to get started?
        </h2>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/indie/author/register"
            className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 font-semibold transition-colors"
          >
            I am an author
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center gap-2 px-8 py-3 border-2 border-lsc-orange text-lsc-orange rounded-lg hover:bg-lsc-orange/10 font-semibold transition-colors"
          >
            I represent a library
            <ChevronRight className="w-4 h-4" />
          </Link>
          <Link
            to="/indie/cards"
            className="inline-flex items-center justify-center gap-2 px-8 py-3 border-2 border-earth-300 dark:border-earth-600 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-800 font-semibold transition-colors"
          >
            Browse cards as a patron
            <ChevronRight className="w-4 h-4" />
          </Link>
          <a
            href="/api/v1/library-pitch/pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-8 py-3 border-2 border-earth-300 dark:border-earth-600 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-800 font-semibold transition-colors"
          >
            Download 1-page overview (PDF)
            <ChevronRight className="w-4 h-4" />
          </a>
        </div>
      </section>
    </div>
  
  )
}
