import {
  Heart,
  MapPin,
  Phone,
  Mail,
  BookOpen,
  Sparkles,
  Lightbulb,
  Target,
  Trophy,
  ArrowRight,
  ChevronRight,
  Lock,
  Users,
  Scale,
  AlertTriangle,
  Globe,
  Code,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query'
import StandardPageLayout from '@/components/StandardPageLayout'
import { getStaffBios, type StaffBio } from '@/api/community-api'
import { listBranches, type Branch } from '@/api/branch-api'
import { getPublicStats } from '@/api/book-challenges-api'
import { fetchApi } from '@/lib/api-client'
import { useMemo } from 'react'
import { useTranslation } from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { CONTACT_EMAIL } from '@/constants/contact'

interface TimelineEvent {
  year: string;
  title: string;
  description: string;
}

interface LibraryNumbers {
  total_items: number;
  total_cardholders: number;
}

const STAFF_COLORS = [
  'bg-lsc-orange',
  'bg-earth-500',
  'bg-amber-600',
  'bg-pink-500',
  'bg-green-600',
  'bg-purple-500',
  'bg-sky-500',
  'bg-rose-500',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return (parts[0]?.[0] || '').toUpperCase();
  return ((parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
}

function formatNumber(n: number): string {
  return n.toLocaleString();
}

function formatAddress(branch: Branch): string {
  const parts = [branch.address_line1, branch.address_line2].filter(Boolean);
  const cityParts = [branch.city, branch.state].filter(Boolean).join(', ');
  if (branch.zip_code) {
    return [...parts, `${cityParts} ${branch.zip_code}`].join(', ');
  }
  return [...parts, cityParts].filter(Boolean).join(', ');
}

export default function AboutPage(): React.ReactElement {
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()
  usePageTitle('About the Library')

  const timelineEvents: TimelineEvent[] = useMemo(() => [
    {
      year: '1952',
      title: 'Founded',
      description: t('about.opensInADonatedStorefront'),
    },
    {
      year: '1985',
      title: 'New Home',
      description: t('about.movesIntoOurCurrentBuilding'),
    },
    {
      year: '1997',
      title: 'First Computers',
      description: 'Public internet access arrives. Patrons line up to explore this "world wide web" thing.',
    },
    {
      year: '2020',
      title: 'Pandemic Pivot',
      description: t('about.curbsidePickupVirtualStoryTimes'),
    },
    {
      year: '2026',
      title: 'The Platform',
      description: t('about.toolLendingLegalClinicsWorkforce'),
    },
  ], [t]);

  const { data: staffBios, isLoading: staffLoading } = useQuery({
    queryKey: ['staffBios'],
    queryFn: getStaffBios,
    staleTime: 10 * 60 * 1000,
  });

  const { data: branches, isLoading: branchesLoading } = useQuery({
    queryKey: ['branches'],
    queryFn: () => listBranches({ active_only: true }),
    staleTime: 10 * 60 * 1000,
  });

  const { data: challengeStats } = useQuery({
    queryKey: ['publicChallengeStats'],
    queryFn: getPublicStats,
    staleTime: 5 * 60 * 1000,
  });

  const { data: libraryNumbers } = useQuery({
    queryKey: ['libraryNumbers'],
    queryFn: () => fetchApi<LibraryNumbers>('/stats/library-numbers'),
    staleTime: 5 * 60 * 1000,
  });

  const statsDisplay = [
    { value: libraryNumbers ? formatNumber(libraryNumbers.total_items) : '---', label: 'Total Items' },
    { value: libraryNumbers ? formatNumber(libraryNumbers.total_cardholders) : '---', label: 'Card Holders' },
  ];

  const totalChallenges = challengeStats?.total_challenges ?? null;
  const booksRetained = challengeStats?.outcomes
    ? (challengeStats.outcomes['retained'] ?? 0) + (challengeStats.outcomes['retained_with_changes'] ?? 0)
    : null;
  const booksRemoved = challengeStats?.outcomes?.['removed'] ?? null;

  return (
    <StandardPageLayout
      title={t('about.theMostUsefulPlaceIn')}
      subtitle={t('about.notAMuseumForBooks')}
      icon={BookOpen}
    >

      {/* Our Story */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid md:grid-cols-2 gap-10 items-start">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-sage-600 dark:text-sage-400" />
                </div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  How We Got Here
                </h2>
              </div>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                What started as a small collection in a single room has grown into something far bigger than shelves and books. Today, the library is a place where you can borrow a laptop, get homework help, attend a workshop, print a resume, and yes — still check out a book. The core mission hasn't changed: make knowledge accessible to everyone, no card required for the door.
              </p>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                We're a community hub, a quiet study space, a launchpad for people building new skills, and a safe place for anyone who needs one. We're also honest about what we're still figuring out — and we'd rather try something new than stay comfortable.
              </p>
            </div>
            <div className="space-y-4">
              {timelineEvents.map((event) => (
                <div key={event.year} className="flex gap-4">
                  <div className="flex-shrink-0 w-14 text-right">
                    <span className="font-bold text-lsc-orange dark:text-lsc-orange-light text-sm">{event.year}</span>
                  </div>
                  <div className="flex-1 border-l-2 border-sage-200 dark:border-sage-700 pl-4 relative pb-1">
                    <div className="absolute -left-[5px] top-1.5 w-2 h-2 bg-sage-400 dark:bg-sage-500 rounded-full" />
                    <p className="text-earth-700 dark:text-earth-300 text-sm leading-relaxed">
                      <span className="font-semibold">{event.title}:</span> {event.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* A Note From the Director */}
      <section className="py-10 bg-earth-50 dark:bg-earth-900">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="flex items-start gap-6">
            <div className="flex-shrink-0 w-12 h-12 bg-lsc-orange/10 rounded-full flex items-center justify-center mt-1">
              <Heart className="w-6 h-6 text-lsc-orange" />
            </div>
            <div>
              <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                A Note From the Director
              </h2>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-3">
                I started this library because I believe the tools we build should belong to the communities that use them. When we looked at how digital lending works today &mdash; the licensing fees, the restrictions, the corporate gatekeeping &mdash; we decided to build our own path. Every piece of software that runs this library is ours. Every ebook in our indie collection goes directly to the author. Every dollar stays in the community.
              </p>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                We&apos;re small. We&apos;re scrappy. And we&apos;re proving that a library can own its digital future without a six-figure vendor contract. If you&apos;re a librarian, an author, or just someone who believes public knowledge matters &mdash; we&apos;d love to hear from you.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* By the Numbers */}
      <section className="py-10 bg-sage-100 dark:bg-sage-900">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 gap-8 max-w-2xl mx-auto">
            {statsDisplay.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-lsc-orange dark:text-lsc-orange-light mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-earth-600 dark:text-earth-300">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why We Own Our Digital Collection — only shown when indie platform is enabled */}
      {isFeatureEnabled('indie_platform_enabled') && (
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-shrink-0 w-10 h-10 bg-amber-100 dark:bg-amber-900/50 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Why We Own Our Digital Collection
            </h2>
          </div>

          <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6 max-w-3xl">
            For years we relied on commercial digital platforms because our patrons needed digital access. But the economics were never fair to libraries, and the model has only gotten worse. We decided it was time to do something about it.
          </p>

          <div className="bg-lsc-cream dark:bg-lsc-dark/50 rounded-xl p-6 border border-lsc-border dark:border-earth-500 mb-6">
            <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">{t('about.theProblemWithTheOld')}</h4>
            <div className="grid md:grid-cols-3 gap-6 text-sm">
              <div className="flex items-start gap-3">
                <span className="text-amber-600 dark:text-amber-400 font-bold whitespace-nowrap">$40-65</span>
                <span className="text-earth-600 dark:text-earth-300">per ebook license for us (you'd pay $10-15 for the same book)</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-amber-600 dark:text-amber-400 font-bold whitespace-nowrap">26 loans</span>
                <span className="text-earth-600 dark:text-earth-300">or 2 years, then the license expires and we buy it again</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-amber-600 dark:text-amber-400 font-bold whitespace-nowrap">1 copy</span>
                <span className="text-earth-600 dark:text-earth-300">per borrower, artificial scarcity for a file that could be copied infinitely</span>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                When you borrow a physical book, we buy it once and lend it until it falls apart. Simple. When you borrow an ebook through commercial platforms, we're renting access under terms set by publishers who charge libraries 3-5x the consumer price. Some publishers won't sell to libraries at all, or they embargo new releases for months. Pay-per-use models look simpler, but costs add up fast and we have zero control over the catalog.
              </p>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                These platforms also control the relationship between our library and our patrons. The reading data, the recommendations, the interface — all managed by a vendor, not by us. As ownership of these platforms has changed hands, the stakes have only gotten clearer. We believe your reading habits should stay between you and your library.
              </p>
            </div>
            <div className="space-y-4">
              <div className="bg-lsc-cream dark:bg-earth-700 rounded-lg p-5 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('about.whatWeReDoingInstead')}</h4>
                <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>Joining <strong>Palace Project</strong>, a free open-source platform built by libraries, for libraries</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>Building an <strong>indie author collection</strong> with titles we actually own</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>{t('about.partneringDirectlyWithIndependentAuthors')}</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>Offering <strong>{t('about.indieVaultAccessCards')}</strong> so patrons can support authors while expanding their reading</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>{t('about.keepingOurPhysicalCollectionAs')}</span>
                  </li>
                </ul>
              </div>
              <div className="bg-sage-50 dark:bg-sage-900/30 rounded-lg p-5 border border-sage-200 dark:border-sage-800">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Why Palace Project?</h4>
                <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>{t('about.builtByLyrasisANonprofit')}</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>{t('about.noPerCirculationFeesNo')}</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>{t('about.patronDataStaysWithThe')}</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>{t('about.openSourceSoWeCan')}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-5 border border-amber-200 dark:border-amber-800 mt-6">
            <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Why indie authors?</h4>
            <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
              The Big Five publishers set the terms that make digital lending so expensive. Independent authors, on the other hand, are often thrilled to work with libraries directly. We can negotiate fair prices, get files we truly own, and introduce our patrons to voices they won't find on bestseller lists. It's better for authors (who get a real partnership instead of pennies from Amazon), better for patrons (who get a more diverse catalog), and better for our budget. Every submission goes through automated quality checks and staff review before it reaches the catalog, so the collection stays curated without gatekeeping based on viewpoint or genre.
            </p>
          </div>

          <p className="text-earth-600 dark:text-earth-300 text-sm leading-relaxed mt-6 max-w-3xl">
            This transition is complete. We're now running entirely on open platforms we control. Our digital collection lives on infrastructure that answers to libraries instead of shareholders.
          </p>
        </div>
      </section>
      )}

      {/* Why We Built Our Own AI */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Why We Built Our Own Tools
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-300 mb-8 ml-[52px]">
            And why we're honest about what they can't do
          </p>

          {/* The Problem */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-500 mb-6">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-lsc-orange" />
              The Problem
            </h3>
            <div className="grid md:grid-cols-2 gap-6">
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                Our catalog search was broken. Digital resources lived in seven different places with seven different logins. Staff spent more time troubleshooting passwords than doing actual research. Seniors felt left behind. Parents couldn't find books reflecting their families' stories. Something had to change.
              </p>
              <div className="bg-lsc-cream dark:bg-lsc-dark/50 rounded-lg p-5">
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">67%</span>
                    <span className="text-earth-600 dark:text-earth-300">of catalog searches ended without a checkout</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">12 min</span>
                    <span className="text-earth-600 dark:text-earth-300">average time to resolve a "simple" question</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">23%</span>
                    <span className="text-earth-600 dark:text-earth-300">of cardholders had ever used digital resources</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Our Approach */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-500 mb-6">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-lsc-orange" />
              What We Did
            </h3>
            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6">
              We could have bought a vendor solution. We didn't. Big tech's off-the-shelf tools meant cloud storage of patron data, opaque algorithms, and zero community input. So we spent 18 months building our own system on a server in our back closet, guided by listening sessions with seniors, parents, teens, and staff.
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-lsc-orange" />
                  Community-Shaped
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('about.listeningSessionsInformedEveryDecision')}</p>
              </div>
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-lsc-orange" />
                  Privacy First
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('about.sessionsAreWipedWhenYou')}</p>
              </div>
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-lsc-orange" />
                  Transparent
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('about.everyFeatureIncludesPlainLanguage')}</p>
              </div>
            </div>
          </div>

          {/* Results + Honesty */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-500 mb-6">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-lsc-orange" />
              What Happened
            </h3>
            <div className="grid md:grid-cols-3 gap-4 mb-6 text-center">
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">+34%</div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Increase in circulation</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">+89%</div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Digital resource usage</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">3 min</div>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('about.avgQuestionResolutionWas')}</p>
              </div>
            </div>

            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
              <strong>{t('about.weHavenTCutA')}</strong> Staff went from spending 60% of their time on routine queries (password resets, catalog navigation) to 25%. The time they got back went into 40+ new programs, community outreach, and actual research assistance: genealogy, local history, the work that made them want to be librarians.
            </p>

            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-5 border border-amber-200 dark:border-amber-800 mb-6">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">{t('about.whatWeWorryAbout2')}</h4>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
                Is it perfect? No. We worry about over-reliance on tools our small team has to maintain. We worry that future budget pressures could turn "staff have more time" into "we need fewer staff." We worry about the biases we haven't found yet. We publish our scorecard not because we're proud of every number, but because accountability requires sunlight. We'd rather you see where we fall short than trust us blindly.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-5 border-l-4 border-lsc-orange">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Eleanor Chen, 74</p>
                <p className="text-earth-700 dark:text-earth-300 text-sm italic">"I used to be afraid of computers. Now I come in three times a week. She helped me find books about my mother's village in Taiwan, books I didn't even know existed. And she never makes me feel slow."</p>
              </div>
              <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-5 border-l-4 border-lsc-orange">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Marcus Williams, Parent</p>
                <p className="text-earth-700 dark:text-earth-300 text-sm italic">"My son asked for books with Black astronauts. The old system gave us nothing. The new recommendation tool gave us six titles, including one by a local author. We've read them all twice."</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Built for Everyone */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Globe className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Built for Everyone
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-300 mb-8 ml-[52px]">
            Not an add-on. Not an afterthought. The foundation.
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Accessibility presets</h3>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                When a patron is struggling with the interface, staff can help them fix it in seconds. Eight one-click presets designed for the way different minds work:
              </p>
              <div className="flex flex-wrap gap-2">
                {['ADHD Focus', 'Dyslexia Support', 'Calm Mode', 'Sensory Friendly', 'Screen Reader', 'Motor Accessibility', 'Low Vision', 'Light Sensitive'].map((preset) => (
                  <span key={preset} className="inline-block text-xs px-3 py-1.5 bg-white dark:bg-earth-600 rounded-full text-earth-700 dark:text-earth-200 border border-earth-200 dark:border-earth-500">
                    {preset}
                  </span>
                ))}
              </div>
            </div>
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Language &amp; literacy</h3>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                Seven languages with full right-to-left support for Arabic. Plain language transformation at a 6th-grade reading level. Device lending programs that bridge the digital divide. Immigrant services from day one.
              </p>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
                The interface adapts to the patron, not the other way around.
              </p>
            </div>
          </div>

          <div className="bg-sage-50 dark:bg-sage-900/30 rounded-xl p-6 border border-sage-200 dark:border-sage-800">
            <div className="flex items-start gap-3">
              <Code className="w-5 h-5 text-sage-600 dark:text-sage-400 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">{t('about.poweredByOpenSource2')}</h3>
                <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
                  Our library system is MIT-licensed and free forever. Your library's data and your library's future belong to you, permanently. We believe every library deserves software as committed to its community as its librarians are, and we built this to be given away.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* When Someone Wants a Book Removed */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Scale className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              When Someone Wants a Book Removed
            </h2>
          </div>

          <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6 max-w-3xl">
            It happens. People feel strongly about what's on our shelves, and we respect that enough to have a real process, not a rubber stamp in either direction.
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Our position</h3>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed text-sm">
                Every person has the right to choose what they read, and the right <em>not</em> to read something. No one has the right to make that choice for someone else. We curate our collection thoughtfully (that's our job), but we don't remove materials because they make some people uncomfortable. Discomfort and harm are different things.
              </p>
            </div>
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">The process</h3>
              <ol className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">1.</span>
                  <span>{t('about.submitAFormalRequestFor')}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">2.</span>
                  <span>{t('about.requesterMustHaveReadThe')}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">3.</span>
                  <span>{t('about.aReviewCommitteeStaffCommunity')}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">4.</span>
                  <span>{t('about.committeeEvaluatesAgainstOurCollection')}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">5.</span>
                  <span>{t('about.writtenDecisionIssuedWithinDays')}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">6.</span>
                  <span>{t('about.theBookStaysOnThe')}</span>
                </li>
              </ol>
            </div>
          </div>

          <div className="bg-sage-50 dark:bg-sage-900/30 rounded-xl p-6 border border-sage-200 dark:border-sage-800 mb-6">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Transparency report</h3>
            <div className="grid grid-cols-3 gap-4 text-center mb-4">
              <div>
                <div className="text-2xl font-bold text-sage-700 dark:text-sage-400">
                  {totalChallenges ?? '---'}
                </div>
                <p className="text-xs text-earth-600 dark:text-earth-300">Formal challenges received</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-sage-700 dark:text-sage-400">
                  {booksRetained ?? '---'}
                </div>
                <p className="text-xs text-earth-600 dark:text-earth-300">{t('about.retainedOnShelfAfterReview')}</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-sage-700 dark:text-sage-400">
                  {booksRemoved ?? '---'}
                </div>
                <p className="text-xs text-earth-600 dark:text-earth-300">{t('about.booksRemovedDueToA')}</p>
              </div>
            </div>
          </div>

          <p className="text-earth-600 dark:text-earth-300 text-sm leading-relaxed max-w-3xl">
            We subscribe to the American Library Association's <em>{t('about.libraryBillOfRights')}</em> and the <em>{t('about.freedomToReadStatement')}</em>. These aren't just posters on our wall. They're how we operate. If you have concerns about something in our collection, we genuinely want to hear from you. Start the conversation at the front desk or email us at{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-lsc-orange hover:underline">{CONTACT_EMAIL}</a>.
          </p>
        </div>
      </section>

      {/* Meet the Staff */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Users className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Meet the Staff
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-300 mb-8 ml-[52px]">
            A ragtag band of book lovers, technology enthusiasts, and community champions.
          </p>

          {staffLoading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-white dark:bg-earth-700 rounded-xl p-5 border border-lsc-border dark:border-earth-500 animate-pulse">
                  <div className="w-14 h-14 bg-earth-200 dark:bg-earth-600 rounded-full mx-auto mb-3" />
                  <div className="h-4 bg-earth-200 dark:bg-earth-600 rounded w-2/3 mx-auto mb-2" />
                  <div className="h-3 bg-earth-200 dark:bg-earth-600 rounded w-1/2 mx-auto mb-2" />
                  <div className="h-3 bg-earth-200 dark:bg-earth-600 rounded w-3/4 mx-auto" />
                </div>
              ))}
            </div>
          ) : staffBios && staffBios.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {staffBios.map((member: StaffBio, index: number) => (
                <div
                  key={member.id}
                  className="bg-white dark:bg-earth-700 rounded-xl p-5 text-center border border-lsc-border dark:border-earth-500"
                >
                  {member.photo_url ? (
                    <img
                      src={member.photo_url}
                      alt={member.staff_name}
                      className="w-14 h-14 rounded-full object-cover mx-auto mb-3"
                      onError={(e) => { const img = e.target as HTMLImageElement; img.style.display = "none"; img.nextElementSibling?.removeAttribute("style"); }}
                    />
                  ) : (
                    <div className={`w-14 h-14 ${STAFF_COLORS[index % STAFF_COLORS.length]} rounded-full flex items-center justify-center mx-auto mb-3`}>
                      <span className="text-lg font-bold text-white">{getInitials(member.staff_name)}</span>
                    </div>
                  )}
                  <h3 className="font-bold text-lsc-dark dark:text-lsc-cream text-sm">
                    {member.staff_name}
                  </h3>
                  <p className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium mb-1">{member.role}</p>
                  <p className="text-xs text-earth-600 dark:text-earth-300">{member.bio}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-earth-600 dark:text-earth-300">{t('about.staffInformationComingSoon')}</p>
          )}
        </div>
      </section>

      {/* Our Locations */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <MapPin className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Our Locations
            </h2>
          </div>

          {branchesLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-5 border border-lsc-border dark:border-earth-500 animate-pulse">
                  <div className="h-5 bg-earth-200 dark:bg-earth-600 rounded w-1/3 mb-2" />
                  <div className="h-4 bg-earth-200 dark:bg-earth-600 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : branches && branches.length > 0 ? (
            <div className="space-y-3">
              {branches.map((branch: Branch) => (
                <div
                  key={branch.id}
                  className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-5 border border-lsc-border dark:border-earth-500 hover:shadow-md transition-shadow group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lsc-dark dark:text-lsc-cream">{branch.name}</h3>
                      <p className="text-sm text-earth-600 dark:text-earth-300">
                        {formatAddress(branch)}
                      </p>
                      {branch.phone && (
                        <p className="text-sm text-earth-600 dark:text-earth-300">
                          {branch.phone}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="w-5 h-5 text-earth-500 dark:text-earth-300 group-hover:text-lsc-orange transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-earth-600 dark:text-earth-300">{t('about.branchInformationComingSoon')}</p>
          )}
        </div>
      </section>

      {/* Roadmap */}
      <section className="py-12 bg-earth-50 dark:bg-earth-900">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-shrink-0 w-10 h-10 bg-lsc-orange/10 rounded-full flex items-center justify-center">
              <Target className="w-5 h-5 text-lsc-orange" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              What&apos;s Next
            </h2>
          </div>
          <div className="space-y-4">
            {[
              { quarter: 'Q2 2026', milestone: '5 pilot libraries using MetisLib', status: 'in-progress' },
              { quarter: 'Q3 2026', milestone: 'First author payout report published', status: 'upcoming' },
              { quarter: 'Q4 2026', milestone: '50+ indie authors, 1,000+ ebook titles', status: 'upcoming' },
              { quarter: '2027', milestone: 'Open-source release of library tools', status: 'upcoming' },
            ].map((item) => (
              <div key={item.quarter} className="flex items-center gap-4">
                <span className="flex-shrink-0 w-20 text-right text-sm font-bold text-lsc-orange">
                  {item.quarter}
                </span>
                <div className={`flex-shrink-0 w-3 h-3 rounded-full ${item.status === 'in-progress' ? 'bg-lsc-orange animate-pulse' : 'bg-earth-300 dark:bg-earth-600'}`} />
                <p className="text-earth-700 dark:text-earth-300 text-sm">{item.milestone}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            This Is Your Library
          </h2>
          <p className="text-earth-600 dark:text-earth-300 mb-8">
            Stop by. Bring a question. Bring a project. Bring nothing at all. We're here.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <a
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-xl transition-colors"
            >
              Contact Us
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/events"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-earth-700 hover:bg-sage-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-500 transition-colors"
            >
              See What's Happening
            </a>
          </div>

          <div className="flex items-center justify-center gap-6 text-sm text-earth-600 dark:text-earth-300">
            <a href={`mailto:${CONTACT_EMAIL}`} className="flex items-center gap-2 hover:text-lsc-orange hover:underline transition-colors">
              <Mail className="w-4 h-4" />
              {CONTACT_EMAIL}
            </a>
            <a href="tel:5551234567" className="flex items-center gap-2 hover:text-lsc-orange hover:underline transition-colors">
              <Phone className="w-4 h-4" />
              (555) 123-4567
            </a>
          </div>
        </div>
      </section>

    </StandardPageLayout>
  );
}
