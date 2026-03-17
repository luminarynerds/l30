import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Heart,
  Gift,
  BookOpen,
  Users,
  Laptop,
  Baby,
  Building2,
  HandHeart,
  Mail,
  Phone,
  CreditCard,
  Banknote,
  CircleDollarSign,
  CheckCircle2,
  Feather,
  ArrowRight
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

interface DonationTier {
  name: string
  amount: string
  description: string
  benefits: string[]
  icon: React.ReactNode
}

interface ImpactArea {
  title: string
  description: string
  icon: React.ReactNode
}

export default function DonatePage(): React.ReactElement {
  const { t } = useTranslation()

  const donationTiers: DonationTier[] = useMemo(() => [
    {
      name: 'Friend',
      amount: '$25',
      description: t('donate.perfectForShowingYourSupport'),
      benefits: [
        'Recognition on our donor wall',
        'Quarterly newsletter',
      ],
      icon: <Heart className="w-6 h-6" />,
    },
    {
      name: 'Supporter',
      amount: '$50',
      description: t('donate.helpUsExpandOurCollection'),
      benefits: [
        'All Friend benefits',
        'Invitation to donor appreciation events',
        'Early access to program registration',
      ],
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      name: 'Patron',
      amount: '$100',
      description: t('donate.makeAMeaningfulImpact'),
      benefits: [
        'All Supporter benefits',
        'Name on a bookplate in a new book',
        'Private library tour',
      ],
      icon: <Gift className="w-6 h-6" />,
    },
    {
      name: 'Benefactor',
      amount: '$250+',
      description: 'Transform our community',
      benefits: [
        'All Patron benefits',
        'Recognition at annual gala',
        'Meet with library director',
        'Input on collection development',
      ],
      icon: <HandHeart className="w-6 h-6" />,
    },
  ], [t])

  const impactAreas: ImpactArea[] = useMemo(() => [
    {
      title: t('donate.indieVaultAccessCards'),
      description: t('donate.fundAccessCardsThatLet'),
      icon: <Feather className="w-6 h-6" />,
    },
    {
      title: 'Children\'s Programs',
      description: t('donate.fundStorytimeSessionsSummerReading'),
      icon: <Baby className="w-6 h-6" />,
    },
    {
      title: 'Technology Access',
      description: t('donate.supportPublicComputerAccessWifi'),
      icon: <Laptop className="w-6 h-6" />,
    },
    {
      title: 'Collection Expansion',
      description: t('donate.helpUsAddNewBooks'),
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      title: 'Community Events',
      description: t('donate.enableAuthorVisitsWorkshopsBook'),
      icon: <Users className="w-6 h-6" />,
    },
  ], [t])
  return (
    <StandardPageLayout
      title="Support Your Library"
      subtitle={t('donate.yourGenerosityHelpsUsServe')}
      icon={Heart}
    >

      {/* Why Donate Banner */}
      <section className="bg-gradient-to-r from-brand-accent/10 to-amber-100 dark:from-brand-accent/20 dark:to-amber-900/20 border border-brand-accent/20 dark:border-brand-accent/30 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-brand-accent/20 dark:bg-brand-accent/30 flex items-center justify-center flex-shrink-0">
            <CircleDollarSign aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">{t('donate.whyYourSupportMatters')}</h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
              While the library receives public funding, donations allow us to go beyond the basics-expanding our collection, offering more programs, and serving more people. As a 501(c)(3) nonprofit, all donations are tax-deductible.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80">
                <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span>Tax-deductible</span>
              </div>
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80">
                <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span>100% stays local</span>
              </div>
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80">
                <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span>Immediate impact</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Donation Tiers */}
      <section>
        <h2 className="font-serif font-bold text-2xl text-brand-dark dark:text-brand-cream mb-6 text-center">
          Giving Levels
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {donationTiers.map((tier) => (
            <div
              key={tier.name}
              className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700 hover:border-brand-accent/50 dark:hover:border-brand-accent/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-cream dark:bg-brand-surface/30 flex items-center justify-center mb-4 text-brand-accent dark:text-brand-accent-light">
                {tier.icon}
              </div>
              <h3 className="font-serif font-bold text-lg text-brand-dark dark:text-brand-cream mb-1">
                {tier.name}
              </h3>
              <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light mb-2">
                {tier.amount}
              </p>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                {tier.description}
              </p>
              <ul className="space-y-2">
                {tier.benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                    <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* How to Donate */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream mb-6">
          How to Donate
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Online */}
          <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-5">
            <div className="w-10 h-10 rounded-full bg-brand-white dark:bg-earth-800 flex items-center justify-center mb-4">
              <CreditCard aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">Online</h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
              Make a secure online donation using credit card, debit card, or PayPal. One-time or monthly giving options available.
            </p>
            <button
              onClick={() => window.open(`https://${libraryConfig.domain}/donate`, '_blank')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-xl transition-colors text-sm"
            >
              <Heart aria-hidden="true" className="w-4 h-4" />
              Donate Now
            </button>
          </div>

          {/* By Mail */}
          <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-5">
            <div className="w-10 h-10 rounded-full bg-brand-white dark:bg-earth-800 flex items-center justify-center mb-4">
              <Mail aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">By Mail</h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
              Send a check payable to "{libraryConfig.city} Library Foundation" to:
            </p>
            <address className="text-sm text-brand-dark/70 dark:text-brand-cream/80 not-italic">
              123 Main Street<br />
              {libraryConfig.city}, SN 12345
            </address>
          </div>

          {/* In Person */}
          <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-5">
            <div className="w-10 h-10 rounded-full bg-brand-white dark:bg-earth-800 flex items-center justify-center mb-4">
              <Building2 aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">In Person</h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
              Visit the circulation desk during library hours to make a donation by cash, check, or card.
            </p>
            <Link
              to="/contact"
              className="text-sm text-brand-accent hover:text-brand-accent/80 dark:text-brand-accent-light dark:hover:text-brand-accent font-medium"
            >
              View hours & location
            </Link>
          </div>
        </div>
      </section>

      {/* Impact Areas */}
      <section>
        <h2 className="font-serif font-bold text-2xl text-brand-dark dark:text-brand-cream mb-2 text-center">
          Where Your Donation Goes
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 text-center mb-6 max-w-2xl mx-auto">
          Choose to direct your gift to a specific area, or let us use it where it's needed most.
        </p>
        <div className="grid md:grid-cols-2 gap-6">
          {impactAreas.map((area) => (
            <div
              key={area.title}
              className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm flex gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-cream dark:bg-brand-surface/30 flex items-center justify-center flex-shrink-0 text-brand-accent dark:text-brand-accent-light">
                {area.icon}
              </div>
              <div>
                <h3 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
                  {area.title}
                </h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  {area.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Other Ways to Give */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream mb-6">
          Other Ways to Give
        </h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Heart aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">Memorial & Honor Gifts</h3>
            </div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Celebrate a loved one with a gift in their name. We'll place a bookplate in a new book and notify the honoree or family. A meaningful way to support the library while honoring someone special.
            </p>
          </div>
          <div className="border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">Fund-a-Book</h3>
            </div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Sponsor a specific book for the collection — $25-50 adds a new title with a bookplate in your name. Great for birthdays, retirements, or just because you think everyone should read it.
            </p>
          </div>
          <div className="border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Banknote aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">Planned Giving</h3>
            </div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Include the library in your will or estate plan to leave a lasting legacy for future generations. Contact us to discuss options.
            </p>
          </div>
          <div className="border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Gift aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">In-Kind Donations</h3>
            </div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Donate gently used books, technology equipment, or supplies. Please call ahead to confirm we can accept your items.
            </p>
          </div>
          <div className="border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Users aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">Corporate Sponsorship</h3>
            </div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Partner with us to sponsor programs, events, or facility improvements. We offer recognition opportunities at various levels.
            </p>
          </div>
          <div className="border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <HandHeart aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">Volunteer</h3>
            </div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Give the gift of time! Help with shelving, programs, events, or special projects. Your time makes a real difference.
            </p>
          </div>
        </div>

        {/* Indie Vault Callout */}
        <div className="mt-6 bg-gradient-to-r from-amber-50 to-brand-cream dark:from-amber-900/20 dark:to-earth-700 rounded-xl p-5 border border-amber-200 dark:border-amber-800">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
              <Feather aria-hidden="true" className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-1">{t('donate.giftAnIndieVaultAccess')}</h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
                Know a reader who loves discovering new voices? Indie Vault cards give patrons access to our growing collection of eBooks from independent authors. Cards start at $20 and directly support both the library and local writers.
              </p>
              <Link
                to="/indie/vault/subscribe"
                className="inline-flex items-center gap-2 text-sm text-brand-accent hover:text-brand-accent/80 dark:text-brand-accent-light dark:hover:text-brand-accent font-medium"
              >
                Learn about Vault Access Cards
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="bg-gradient-to-br from-brand-cream to-brand-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream mb-4">
            Questions About Giving?
          </h2>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
            We're happy to discuss giving options, memorial gifts, matching programs, or any other questions you have.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={`tel:${libraryConfig.phone.replace(/[^+\d]/g, '')}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream font-medium rounded-xl border border-brand-border dark:border-earth-500 hover:bg-brand-cream dark:hover:bg-earth-600 transition-colors"
            >
              <Phone aria-hidden="true" className="w-4 h-4" />
              {libraryConfig.phone}
            </a>
            <a
              href={`mailto:giving@${libraryConfig.domain}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream font-medium rounded-xl border border-brand-border dark:border-earth-500 hover:bg-brand-cream dark:hover:bg-earth-600 transition-colors"
            >
              <Mail aria-hidden="true" className="w-4 h-4" />
              giving@{libraryConfig.domain}
            </a>
          </div>
        </div>
      </section>

      {/* Thank You */}
      <section className="text-center py-6">
        <Heart aria-hidden="true" className="w-8 h-8 text-brand-accent dark:text-brand-accent-light mx-auto mb-4" />
        <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream mb-2">
          Thank You for Your Support
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 max-w-xl mx-auto">
          Every gift, no matter the size, helps us continue serving {libraryConfig.city} and surrounding communities. We are grateful for your generosity.
        </p>
      </section>
    </StandardPageLayout>
  )
}
