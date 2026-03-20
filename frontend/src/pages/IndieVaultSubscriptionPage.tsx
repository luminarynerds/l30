/**
 * Indie Vault Pricing & Model Overview
 * Marketing/transparency page showing the full ecosystem pricing
 */
import { Link } from 'react-router-dom'
import {
  BookOpen, Headphones, CreditCard, Package, Sparkles, Globe,
  ArrowRight, ChevronRight, DollarSign, Heart, Building2, Shield,
} from 'lucide-react'

// Price breakdown bar component
function PriceBar({ items, total }: { items: { label: string; amount: number; color: string }[]; total: number }) {
  return (
    <div className="space-y-2">
      <div className="h-3 rounded-full overflow-hidden flex bg-earth-200 dark:bg-earth-700">
        {items.map((item, i) => (
          <div
            key={i}
            className={`${item.color} transition-all duration-500`}
            style={{ width: `${(item.amount / total) * 100}%` }}
            title={`${item.label}: $${item.amount.toFixed(2)}`}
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
    tagline: 'The mission. The sharpest line in the pitch.',
    description: 'Library owns it forever. No platform fee. This is the loss leader.',
    breakdown: [
      { label: 'Author', amount: 9.41, color: 'bg-emerald-500' },
      { label: 'Stripe', amount: 0.59, color: 'bg-slate-400' },
    ],
    platformCut: 0,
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
    description: 'Numbered physical card with unique art per library. Prints when 15 patrons commit.',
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
    description: 'The collectible card and a printed paperback, shipped together.',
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
    name: 'Premium Holographic Card',
    icon: Sparkles,
    price: 45,
    tagline: 'Holo foil. Gilded edges. Collector-grade.',
    description: 'The premium collectible. Same eBook access, elevated physical artifact.',
    image: '/images/indie/vault/card-premium-sample.webp',
    imageAlt: 'Aurora Thorne - Premium holographic collector card on display',
    breakdown: [
      { label: 'Author', amount: 9, color: 'bg-emerald-500' },
      { label: 'Library', amount: 9, color: 'bg-blue-500' },
      { label: 'Premium print', amount: 5, color: 'bg-amber-500' },
      { label: 'Shipping', amount: 2, color: 'bg-amber-400' },
      { label: 'Stripe', amount: 1.61, color: 'bg-slate-400' },
      { label: 'Platform', amount: 18.39, color: 'bg-lsc-orange' },
    ],
    platformCut: 18.39,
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

export default function IndieVaultSubscriptionPage(): React.ReactElement {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-16">

      {/* Hero */}
      <header className="text-center space-y-6 max-w-3xl mx-auto">
        <p className="font-mono text-xs tracking-[0.2em] uppercase text-lsc-orange">
          Transparent Pricing
        </p>
        <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-lsc-dark dark:text-lsc-cream leading-[1.1]">
          Every dollar, accounted for.
        </h1>
        <p className="text-lg text-earth-600 dark:text-earth-300 max-w-2xl mx-auto leading-relaxed">
          No hidden fees. No platform tax on content. We show you exactly where your money goes
          because we believe transparency is the foundation of trust.
        </p>

        {/* Hero card showcase */}
        <div className="pt-8">
          <img
            src="/images/indie/vault/card-hero-margaux.webp"
            alt="L30 Collector Series card - Margaux Vane, front and back"
            className="rounded-xl shadow-2xl mx-auto max-w-3xl w-full"
          />
          <p className="text-xs text-earth-400 dark:text-earth-500 mt-3 italic">
            L30 Collector Series. Limited edition. Numbered. Unique art per library.
          </p>
        </div>
      </header>

      {/* The Promise */}
      <section className="grid md:grid-cols-3 gap-6">
        {[
          {
            icon: Heart,
            title: 'Authors keep almost everything',
            detail: '$9.41 of every $10 eBook goes directly to the creator. We take $0.',
          },
          {
            icon: Building2,
            title: 'Libraries build self-sustaining collections',
            detail: '$200 in titles can generate $4,320/year in card revenue. Collections that fund themselves.',
          },
          {
            icon: Shield,
            title: 'No fees to participate',
            detail: 'No platform fee for libraries. No listing fee for authors. No submission fee. No minimum purchase.',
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
      </section>

      {/* Pricing Tiers */}
      <section className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="font-serif text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            The Full Breakdown
          </h2>
          <p className="text-earth-500 dark:text-earth-400">
            Every product. Every cost. Every recipient.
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
                      <p className="text-sm text-earth-500 dark:text-earth-400 mt-0.5">
                        {tier.tagline}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">${tier.price}</span>
                    {tier.perYear && <span className="text-sm text-earth-500 dark:text-earth-400">/yr</span>}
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
                      className="w-32 md:w-40 rounded-lg shadow-lg flex-shrink-0 hidden sm:block"
                    />
                  )}
                </div>

                {/* Price breakdown bar */}
                <PriceBar items={tier.breakdown} total={tier.price} />

                {/* Platform cut callout */}
                <div className="flex items-center gap-2 pt-2 border-t border-earth-100 dark:border-earth-700">
                  <DollarSign className="w-4 h-4 text-earth-400" />
                  <span className="text-xs text-earth-500 dark:text-earth-400">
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

      {/* How the math works for libraries */}
      <section className="rounded-xl border-2 border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
            What libraries get back
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="space-y-1">
            <p className="font-mono text-3xl font-bold text-blue-600 dark:text-blue-400">$200</p>
            <p className="text-sm text-earth-600 dark:text-earth-300">Library buys 20 titles</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-3xl font-bold text-blue-600 dark:text-blue-400">$360<span className="text-lg">/mo</span></p>
            <p className="text-sm text-earth-600 dark:text-earth-300">From 40 standard cards/month across all titles</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-3xl font-bold text-blue-600 dark:text-blue-400">$4,320<span className="text-lg">/yr</span></p>
            <p className="text-sm text-earth-600 dark:text-earth-300">Card revenue alone funds 36 new titles/month</p>
          </div>
        </div>
        <p className="text-sm text-earth-600 dark:text-earth-300 border-t border-blue-200 dark:border-blue-900/50 pt-4">
          Self-sustaining collection growth. The library never touched their budget.
        </p>
      </section>

      {/* What authors earn */}
      <section className="rounded-xl border-2 border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-8 space-y-6">
        <div className="flex items-start gap-6">
          <div className="flex items-center gap-3 flex-1">
            <Heart className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              What authors earn per title
            </h2>
          </div>
          <img
            src="/images/indie/vault/card-author-sample.webp"
            alt="Eliza Reed - Indie Author Trading Card #42 of 250"
            className="w-28 md:w-36 rounded-lg shadow-lg hidden md:block -mt-2"
          />
        </div>
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
              <p className="text-sm text-earth-500 dark:text-earth-400 mb-1">One library buys the book</p>
              <p className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">$9.41</p>
            </div>
            <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
              <p className="text-sm text-earth-500 dark:text-earth-400 mb-1">+ 10 standard cards that year</p>
              <p className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">$90</p>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-4 text-center">
            <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
              <p className="text-xs text-earth-500 dark:text-earth-400 mb-1">1 library, Year 1</p>
              <p className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">~$100</p>
            </div>
            <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
              <p className="text-xs text-earth-500 dark:text-earth-400 mb-1">10 libraries</p>
              <p className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">$1,000+</p>
            </div>
            <div className="p-4 rounded-lg bg-white dark:bg-earth-800 border border-emerald-200 dark:border-emerald-900/30">
              <p className="text-xs text-earth-500 dark:text-earth-400 mb-1">50 libraries</p>
              <p className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">$5,000+</p>
            </div>
          </div>
          <p className="text-sm text-earth-600 dark:text-earth-300">
            The book never expires, never gets pulled, never stops earning from cards.
          </p>
        </div>
      </section>

      {/* What's NOT in the pricing */}
      <section className="text-center space-y-6 max-w-2xl mx-auto">
        <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
          What we will never charge for
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[
            'Platform fee for libraries',
            'Monthly subscription for libraries',
            'Listing fee for authors',
            'Submission fee',
            'Annual commitment',
            'Minimum purchase',
          ].map((item, i) => (
            <div
              key={i}
              className="p-3 rounded-lg border border-earth-200 dark:border-earth-700 text-sm text-earth-600 dark:text-earth-300 line-through decoration-lsc-orange/60 decoration-2"
            >
              {item}
            </div>
          ))}
        </div>
        <p className="text-sm text-earth-500 dark:text-earth-400">
          If a library just buys books and nothing else ever happens, the platform made $0 from that library. And that is fine.
        </p>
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
        </div>
      </section>
    </div>
  )
}
