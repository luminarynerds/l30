/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo, useState } from 'react'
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
  CreditCard,
  Banknote,
  CircleDollarSign,
  CheckCircle2,
  Feather,
  ArrowRight,
  Calendar,
  Shield
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { useBranding } from '@/contexts/BrandingContext'
import { usePageTitle } from '@/hooks/usePageTitle'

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
    const branding = useBranding()
  usePageTitle('Support Your Library', `Support ${branding.library_short_name} with a tax-deductible donation. Every gift helps us provide free access to books, programs, and technology.`)
  const { t } = useTranslation()
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null)
  const [customAmount, setCustomAmount] = useState('')

  const donationTiers: DonationTier[] = useMemo(() => [
    {
      name: 'Friend',
      amount: '$25',
      description: t('donate.perfectForShowingYourSupport'),
      benefits: [
        'Personal thank-you letter',
        "Name listed in our annual report (if you'd like)",
      ],
      icon: <Heart className="w-6 h-6" />,
    },
    {
      name: 'Supporter',
      amount: '$50',
      description: t('donate.helpUsExpandOurCollection'),
      benefits: [
        'All Friend benefits',
        'Quarterly email updates on what your gift funded',
      ],
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      name: 'Patron',
      amount: '$100',
      description: t('donate.makeAMeaningfulImpact'),
      benefits: [
        'All Supporter benefits',
        'Early notice of new programs and collections',
      ],
      icon: <Gift className="w-6 h-6" />,
    },
    {
      name: 'Benefactor',
      amount: '$250+',
      description: 'Transform our community',
      benefits: [
        'All Patron benefits',
        'Invitation to annual community appreciation event',
        `Direct line to ${branding.giving_email} for program input`,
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
      title: t('donate.childrensPrograms', "Children's Programs"),
      description: t('donate.fundStorytimeSessionsSummerReading'),
      icon: <Baby className="w-6 h-6" />,
    },
    {
      title: t('donate.technologyAccess', 'Technology Access'),
      description: t('donate.supportPublicComputerAccessWifi'),
      icon: <Laptop className="w-6 h-6" />,
    },
    {
      title: t('donate.collectionExpansion', 'Collection Expansion'),
      description: t('donate.helpUsAddNewBooks'),
      icon: <BookOpen className="w-6 h-6" />,
    },
    {
      title: t('donate.communityEvents', 'Community Events'),
      description: t('donate.enableAuthorVisitsWorkshopsBook'),
      icon: <Users className="w-6 h-6" />,
    },
    {
      title: 'Accessibility & Inclusion',
      description: 'Help us provide large print books, assistive technology, sensory-friendly spaces, and programs for patrons of all abilities.',
      icon: <Users className="w-6 h-6" />,
    },
  ], [t])
  return (
    <StandardPageLayout
      title={t('donate.supportYourLibrary', 'Support Your Library')}
      subtitle={t('donate.yourGenerosityHelpsUsServe')}
      icon={Heart}
    >


      {/* Quick Donate */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm text-center">
        <h2 className="font-serif font-bold text-2xl text-lsc-dark dark:text-lsc-cream mb-4">Make a Gift</h2>
        <div className="flex flex-wrap items-center justify-center gap-3 mb-4">
          {[25, 50, 100, 250].map((amount) => (
            <button
              key={amount}
              onClick={() => { setSelectedAmount(amount); setCustomAmount('')} }
              className={`px-6 py-2.5 rounded-xl font-medium transition-colors ${selectedAmount === amount ? 'bg-lsc-orange text-white' : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 hover:border-lsc-orange'}`}
            >
              ${amount}
            </button>
          ))}
          <input
            type="number"
            placeholder="Other amount"
            value={customAmount}
            onChange={(e) => { setCustomAmount(e.target.value); setSelectedAmount(null) }}
            className="w-32 px-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-center"
            aria-label="Enter custom donation amount"
            min="1"
          />
        </div>
        <a
          href={`mailto:${branding.giving_email}?subject=Donation%20-%20$${selectedAmount || customAmount || ''}`}
          className={`inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange text-white font-medium rounded-xl transition-colors ${!selectedAmount && !customAmount ? 'opacity-50 pointer-events-none' : 'hover:bg-lsc-orange/90'}`}
          aria-disabled={!selectedAmount && !customAmount}
        >
          <Heart aria-hidden="true" className="w-5 h-5" />
          Donate Now
        </a>
      </section>

      {/* Why Donate Banner */}
      <section className="bg-gradient-to-r from-lsc-orange/10 to-amber-100 dark:from-lsc-orange/20 dark:to-amber-900/20 border border-lsc-orange/20 dark:border-lsc-orange/30 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-lsc-orange/20 dark:bg-lsc-orange/30 flex items-center justify-center flex-shrink-0">
            <CircleDollarSign aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">{t('donate.whyYourSupportMatters')}</h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              While the library receives public funding, donations allow us to go beyond the basics—expanding our collection, offering more programs, and serving more people.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span>100% stays local</span>
              </div>
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span>Immediate impact</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Donation Progress */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-0 sm:divide-x sm:divide-lsc-border sm:dark:divide-earth-700 mb-6">
          <div className="text-center sm:px-8">
            <p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">47</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Community Donors This Year</p>
          </div>
          <div className="text-center sm:px-8">
            <p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">$4,200</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Raised in 2026</p>
          </div>
          <div className="text-center sm:px-8">
            <p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">$10,000</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Annual Goal</p>
          </div>
        </div>
        <div className="bg-lsc-cream dark:bg-earth-900 rounded-full h-3">
          <div className="bg-lsc-orange rounded-full h-3" style={{ width: '42%' }} />
        </div>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 text-center mt-2">42% of our 2026 goal</p>
      </section>

      {/* Donation Tiers */}
      <section>
        <h2 className="font-serif font-bold text-2xl text-lsc-dark dark:text-lsc-cream mb-6 text-center">
          {t('donate.givingLevels', 'Giving Levels')}
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {donationTiers.map((tier) => (
            <div
              key={tier.name}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700 hover:border-lsc-orange/50 dark:hover:border-lsc-orange/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30 flex items-center justify-center mb-4 text-lsc-orange dark:text-lsc-orange-light">
                {tier.icon}
              </div>
              <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-1">
                {tier.name}
              </h3>
              <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light mb-2">
                {tier.amount}
              </p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                {tier.description}
              </p>
              <ul className="space-y-2">
                {tier.benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
              <a
                href={`mailto:${branding.giving_email}?subject=Donation%20-%20${tier.name}%20(${tier.amount})`}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-lsc-orange text-white font-medium rounded-xl text-sm hover:bg-lsc-orange/90 transition-colors"
                aria-label={`Donate ${tier.amount} as a ${tier.name}`}
              >
                <Mail aria-hidden="true" className="w-4 h-4" />
                Donate {tier.amount}
              </a>
            </div>
          ))}
        </div>
      </section>


      {/* Monthly Giving */}
      <section className="bg-gradient-to-r from-lsc-orange/10 to-lsc-cream dark:from-lsc-orange/20 dark:to-earth-800 rounded-xl p-6 border border-lsc-orange/20 dark:border-lsc-orange/30">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-lsc-orange/20 dark:bg-lsc-orange/30 flex items-center justify-center flex-shrink-0">
            <Calendar aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Give Monthly, Make It Last</h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">A small monthly gift adds up to big impact. $10/month provides 5 new children&apos;s books a year. $25/month funds a full summer reading program slot.</p>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-3 py-1 bg-lsc-orange/10 dark:bg-lsc-orange/20 text-lsc-orange dark:text-lsc-orange-light rounded-full text-sm font-medium">$10/mo</span>
              <span className="px-3 py-1 bg-lsc-orange/10 dark:bg-lsc-orange/20 text-lsc-orange dark:text-lsc-orange-light rounded-full text-sm font-medium">$25/mo</span>
              <span className="px-3 py-1 bg-lsc-orange/10 dark:bg-lsc-orange/20 text-lsc-orange dark:text-lsc-orange-light rounded-full text-sm font-medium">$50/mo</span>
            </div>
            <a href={`mailto:${branding.giving_email}?subject=Monthly%20Giving%20Inquiry`} className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white font-medium rounded-xl text-sm hover:bg-lsc-orange/90 transition-colors">
              <Mail aria-hidden="true" className="w-4 h-4" />
              Set Up Monthly Giving
            </a>
          </div>
        </div>
      </section>

      {/* How to Donate */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          {t('donate.howToDonate', 'How to Donate')}
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Online */}
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-xl p-5">
            <div className="w-10 h-10 rounded-full bg-lsc-white dark:bg-earth-800 flex items-center justify-center mb-4">
              <Mail aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">{t('donate.contactUsToDonate', 'Contact Us to Donate')}</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              {t('donate.contactUsToDonateDescription', 'Reach out to arrange your donation. We accept checks, bank transfers, and card payments.')}
            </p>
            <a
              href={`mailto:${branding.giving_email}?subject=Donation%20Inquiry`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white font-medium rounded-xl text-sm hover:bg-lsc-orange/80 transition-colors"
            >
              <Mail aria-hidden="true" className="w-4 h-4" />
              {branding.giving_email}
            </a>
          </div>

          {/* By Mail */}
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-xl p-5">
            <div className="w-10 h-10 rounded-full bg-lsc-white dark:bg-earth-800 flex items-center justify-center mb-4">
              <Mail aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">{t('donate.byMail', 'By Mail')}</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              {t('donate.byMailDescription', 'Mail a check payable to the library. Include a note if you would like to direct your gift to a specific program.')}
            </p>
            <Link
              to="/branches"
              className="text-sm text-lsc-orange hover:text-lsc-orange/80 dark:text-lsc-orange-light dark:hover:text-lsc-orange font-medium"
            >
              Find our mailing address
            </Link>
          </div>

          {/* In Person */}
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-xl p-5">
            <div className="w-10 h-10 rounded-full bg-lsc-white dark:bg-earth-800 flex items-center justify-center mb-4">
              <Building2 aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">{t('donate.inPerson', 'In Person')}</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              {t('donate.inPersonDescription', 'Visit the circulation desk during library hours to make a donation by cash, check, or card.')}
            </p>
            <Link
              to="/contact"
              className="text-sm text-lsc-orange hover:text-lsc-orange/80 dark:text-lsc-orange-light dark:hover:text-lsc-orange font-medium"
            >
              {t('donate.viewHoursAndLocation', 'View hours & location')}
            </Link>
          </div>
        </div>
      </section>


      {/* Tax Notice */}
      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 text-center flex items-center justify-center gap-2 py-4">
        <Shield aria-hidden="true" className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" />
        All donations are tax-deductible to the full extent of the law. You&apos;ll receive a written acknowledgment for your records.
      </p>

      {/* Impact Areas */}
      <section>
        <h2 className="font-serif font-bold text-2xl text-lsc-dark dark:text-lsc-cream mb-2 text-center">
          {t('donate.whereYourDonationGoes', 'Where Your Donation Goes')}
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center mb-6 max-w-2xl mx-auto">
          {t('donate.whereYourDonationGoesSubheading', "Choose to direct your gift to a specific area, or let us use it where it's needed most.")}
        </p>
        <div className="grid md:grid-cols-2 gap-6">
          {impactAreas.map((area, index) => (
            <div
              key={index}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm flex gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30 flex items-center justify-center flex-shrink-0 text-lsc-orange dark:text-lsc-orange-light">
                {area.icon}
              </div>
              <div>
                <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                  {area.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {area.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Other Ways to Give */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          {t('donate.otherWaysToGive', 'Other Ways to Give')}
        </h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Heart aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('donate.memorialAndHonorGifts', 'Memorial & Honor Gifts')}</h3>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('donate.memorialAndHonorGiftsDescription', "Celebrate a loved one with a gift in their name. We'll place a bookplate in a new book and notify the honoree or family. A meaningful way to support the library while honoring someone special.")}
            </p>
          </div>
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('donate.fundABook', 'Fund-a-Book')}</h3>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('donate.fundABookDescription', 'Sponsor a specific book for the collection — $25-50 adds a new title with a bookplate in your name. Great for birthdays, retirements, or just because you think everyone should read it.')}
            </p>
          </div>
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Banknote aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('donate.plannedGiving', 'Planned Giving')}</h3>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('donate.plannedGivingDescription', 'Include the library in your will or estate plan to leave a lasting legacy for future generations. Contact us to discuss options.')}
            </p>
          </div>
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Gift aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('donate.inKindDonations', 'In-Kind Donations')}</h3>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('donate.inKindDonationsDescription', 'Donate gently used books, technology equipment, or supplies. Please call ahead to confirm we can accept your items.')}
            </p>
          </div>
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <Users aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('donate.corporateSponsorship', 'Corporate Sponsorship')}</h3>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('donate.corporateSponsorshipDescription', 'Partner with us to sponsor programs, events, or facility improvements. We offer recognition opportunities at various levels.')}
            </p>
          </div>
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <HandHeart aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('donate.volunteer', 'Volunteer')}</h3>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('donate.volunteerDescription', 'Give the gift of time! Help with shelving, programs, events, or special projects. Your time makes a real difference.')}
            </p>
          </div>
        </div>

        {/* Indie Vault Callout */}
        <div className="mt-6 bg-gradient-to-r from-amber-50 to-lsc-cream dark:from-amber-900/20 dark:to-earth-700 rounded-xl p-5 border border-amber-200 dark:border-amber-800">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
              <Feather aria-hidden="true" className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">{t('donate.giftAnIndieVaultAccess')}</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                Know a reader who loves discovering new voices? Indie Vault cards give patrons access to our growing collection of eBooks from independent authors. Cards start at $25 and directly support both the library and local writers.
              </p>
              <Link
                to="/indie/vault/subscribe"
                className="inline-flex items-center gap-2 text-sm text-lsc-orange hover:text-lsc-orange/80 dark:text-lsc-orange-light dark:hover:text-lsc-orange font-medium"
              >
                Learn about Vault Access Cards
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>


      {/* Community Supporters */}
      <section>
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6 text-center">Join Our Community of Supporters</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-lsc-cream dark:bg-earth-700 flex items-center justify-center text-sm font-bold text-lsc-orange">MR</div>
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">M.R.</span>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">&ldquo;The children&apos;s room changed my daughter&apos;s relationship with reading.&rdquo;</p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-lsc-cream dark:bg-earth-700 flex items-center justify-center text-sm font-bold text-lsc-orange">JK</div>
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">J.K.</span>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">&ldquo;I give monthly because I use the library every week. It&apos;s the best deal in town.&rdquo;</p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-lsc-cream dark:bg-earth-700 flex items-center justify-center text-sm font-bold text-lsc-orange">PF</div>
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">The Patel Family</span>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">&ldquo;We funded a book in memory of our grandmother. The bookplate meant so much.&rdquo;</p>
          </div>
        </div>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 text-center mt-4">23 community members have donated this quarter</p>
      </section>

      {/* Contact Section */}
      <section className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-4">
            {t('donate.questionsAboutGiving', 'Questions About Giving?')}
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
            {t('donate.questionsAboutGivingBody', "We're happy to discuss giving options, memorial gifts, matching programs, or any other questions you have.")}
          </p>
          <div className="flex items-center justify-center">
            <a
              href={`mailto:${branding.giving_email}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-700 hover:bg-lsc-cream dark:hover:bg-earth-600 transition-colors"
            >
              <Mail aria-hidden="true" className="w-4 h-4" />
              {branding.giving_email}
            </a>
          </div>
        </div>
      </section>

      {/* Thank You */}
      <section className="text-center py-6">
        <Heart aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-4" />
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-2">
          {t('donate.thankYouForYourSupport', 'Thank You for Your Support')}
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-xl mx-auto">
          {t('donate.thankYouBody', 'Every gift, no matter the size, helps us continue serving our community. We are grateful for your generosity.')}
        </p>
      </section>
    </StandardPageLayout>
  )
}
