import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles, Server, ShieldCheck, EyeOff, Lightbulb, Cpu,
  PenTool, BookOpen, Sprout, ChevronDown, ChevronUp, Headphones,
  MapPin, Palette, Lock, Eye, ExternalLink
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

interface AITool {
  name: string
  tagline: string
  description: string
  icon: React.ElementType
  status: 'available' | 'in-library' | 'coming-soon'
  iconColor?: string
  link?: string
}

const aiTools: AITool[] = [
  {
    name: 'AI Writing Assistant',
    tagline: 'Your words stay yours.',
    description: 'Get help brainstorming, editing, drafting cover letters, or getting unstuck. Runs entirely on library computers.',
    icon: PenTool,
    status: 'in-library',
    iconColor: 'text-green-600 dark:text-green-400',
  },
  {
    name: 'What Should I Read Next?',
    tagline: 'Better than "customers also bought."',
    description: 'Tell us what you liked (or didn\'t), and we\'ll suggest your next read. No tracking, no ads, just books.',
    icon: BookOpen,
    status: 'available',
    iconColor: 'text-brand-accent',
  },

  {
    name: 'Seed Library Helper',
    tagline: 'From our Master Gardeners to your garden.',
    description: 'Planting guides, growing tips, and cannabis strain information (21+). Explore our seed library collection and educational resources.',
    icon: Sprout,
    status: 'available',
    iconColor: 'text-green-500 dark:text-green-400',
    link: '/seed-library',
  },
  {
    name: 'AR Local History Tours',
    tagline: 'See the past come alive.',
    description: `Augmented reality walking tours of ${libraryConfig.city}. Point your device at buildings and landmarks to see how they looked in the past.`,
    icon: MapPin,
    status: 'available',
    iconColor: 'text-purple-500 dark:text-purple-400',
  },

  {
    name: 'AI Podcasting Assistant',
    tagline: 'From idea to episode.',
    description: 'Create professional podcasts with AI-powered script writing, voice cloning, and audio editing. Perfect for local creators, businesses, and storytellers.',
    icon: Headphones,
    status: 'available',
    iconColor: 'text-indigo-500 dark:text-indigo-400',
  },
]

function StatusBadge({ status }: { status: AITool['status'] }): React.ReactElement {
  const styles = {
    'available': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    'in-library': 'bg-brand-cream text-brand-accent dark:bg-brand-dark/30 dark:text-brand-accent-light',
    'coming-soon': 'bg-brand-cream text-brand-accent dark:bg-brand-dark/30 dark:text-brand-accent-light',
  }
  const labels = {
    'available': 'Available now',
    'in-library': 'In-library only',
    'coming-soon': 'Coming soon',
  }
  return (
    <span className={clsx('text-xs px-2 py-1 rounded-full font-medium', styles[status])}>
      {labels[status]}
    </span>
  )
}

function AIToolCard({ tool, expanded, onToggle }: {
  tool: AITool
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`Expand details for ${tool.name}`}
        className="w-full p-5 flex items-start gap-4 text-left"
      >
        <div className="w-12 h-12 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center flex-shrink-0">
          <tool.icon className={clsx('w-6 h-6', tool.iconColor || 'text-brand-accent')} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
            {tool.name}
          </h3>
          <p className="text-sm text-brand-accent dark:text-brand-accent-light italic mt-0.5">
            {tool.tagline}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <StatusBadge status={tool.status} />
          <div className="text-brand-dark/70 dark:text-brand-cream/80">
            {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
          </div>
        </div>
      </button>
      {expanded && (
        <div className="px-5 pb-5 pt-0">
          <div className="pl-16 border-t border-brand-border dark:border-earth-700 pt-4">
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{tool.description}</p>
            {tool.link && (
              <Link
                to={tool.link}
                className="inline-flex items-center gap-2 mt-3 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:underline"
              >
                Explore
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AIToolsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())

  const toggleItem = (name: string): void => {
    setExpandedItems(prev => {
      const next = new Set(prev)
      if (next.has(name)) {
        next.delete(name)
      } else {
        next.add(name)
      }
      return next
    })
  }

  return (
    <StandardPageLayout
      title={t('aITools.aiAtTheLibrary')}
      subtitle={t('aITools.smartToolsThatRunLocally')}
      icon={Cpu}
    >

      {/* AI Promise */}
      <section className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Our AI Promise
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
          The boring legal version is in our privacy policy. Here's the human version.
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="w-12 h-12 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center mb-4">
              <Server aria-hidden="true" className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Runs on our computers
            </h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              All AI tools run on a server in our building. Your data never leaves {libraryConfig.city}.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="w-12 h-12 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center mb-4">
              <ShieldCheck aria-hidden="true" className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              No training on your data
            </h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              We don't use your questions to train models. Your conversations aren't product.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-5">
            <div className="w-12 h-12 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center mb-4">
              <EyeOff aria-hidden="true" className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              No tracking, period
            </h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              We don't track what you ask, what you write, or what you read. Stevie insisted.
            </p>
          </div>
        </div>
      </section>

      {/* Why a Small Library Does AI */}
      <section className="bg-brand-cream dark:bg-brand-dark/20 border border-brand-border dark:border-earth-700 rounded-xl p-6">
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
          Why a Small Library Does AI
        </h2>
        <div className="space-y-6 text-brand-dark/70 dark:text-brand-cream/80">
          <p>
            Last year, Stevie came to a board meeting with a proposal. "Everyone's talking about AI," she said. "Most of it is hype. But some of it could actually help people. We should figure out which is which." She wasn't wrong.
          </p>
          <p>
            Harold (board member, retired accountant, skeptical of everything) asked the obvious question: "How much does it cost?" Stevie had an answer: we could run open-source models on a refurbished server for less than what we spend on printer toner.
          </p>
          <p>
            Patricia (30 years at the reference desk, seen every trend come and go) asked the better question: "What problem does it solve?" The answer: patrons need help with writing, research, and recommendations at 2 AM when we're closed. They need answers without judgment. They need tools that don't spy on them.
          </p>
          <p>
            Marlene approved the pilot. Within months, we had a writing assistant running on a computer in our server room. Then we expanded. Now we have a whole suite of tools, and the results speak for themselves. Nothing leaves the building. Nothing gets sold. Nothing gets used to train corporate models.
          </p>
          <p className="font-semibold text-brand-dark dark:text-brand-cream">
            We're not trying to replace librarians. We're trying to extend their reach. Patty's 30 years of reader's advisory expertise now helps people at 2 AM. And Stevie gets to stop answering the wifi password question.
          </p>
          <p className="italic">
            Big tech wants AI to extract value from communities. We want AI to give value back. That's the difference.
          </p>
        </div>
      </section>

      {/* What's Changed Since We Launched */}
      <section>
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-6">
          What's Changed Since We Launched
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-8">
          Real numbers from a real library. No cherry-picking, no spin—just what actually happened.
        </p>

        {/* Metrics Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-brand-accent dark:text-brand-accent-light mb-2">
              +34%
            </p>
            <p className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Circulation increase
            </p>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Year over year, across all formats
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-brand-accent dark:text-brand-accent-light mb-2">
              +89%
            </p>
            <p className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Digital resource usage
            </p>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Patrons actually finding what we pay for
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-brand-accent dark:text-brand-accent-light mb-2">
              3 min
            </p>
            <p className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Avg. question resolution
            </p>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Down from 12. Staff can breathe again.
            </p>
          </div>
        </div>

        {/* Additional Metrics */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-brand-accent dark:text-brand-accent-light mb-2">
              40+
            </p>
            <p className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              New programs added
            </p>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Staff time freed up for community work
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-brand-accent dark:text-brand-accent-light mb-2">
              0
            </p>
            <p className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Staff positions cut
            </p>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Augmentation, not replacement. Always.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-brand-accent dark:text-brand-accent-light mb-2">
              0
            </p>
            <p className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Patron queries logged
            </p>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              Your session is wiped when you close the tab
            </p>
          </div>
        </div>

        {/* What Folks Are Saying */}
        <div className="bg-brand-cream dark:bg-brand-dark/20 border border-brand-border dark:border-earth-700 rounded-xl p-8 mb-8">
          <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-6">
            What Folks Are Saying
          </h3>
          <div className="space-y-6">
            <div className="border-l-4 border-brand-accent pl-6">
              <p className="text-brand-dark/70 dark:text-brand-cream/80 italic mb-3">
                "I used to be afraid of the computers. Now I come in three times a week to use the book recommender. It helped me find books about my mother's village in Taiwan—books I didn't even know existed. And it never makes me feel slow."
              </p>
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                — Eleanor Chen, 74, retired teacher
              </p>
            </div>
            <div className="border-l-4 border-brand-accent pl-6">
              <p className="text-brand-dark/70 dark:text-brand-cream/80 italic mb-3">
                "My son asked for books with Black astronauts. The old catalog gave us nothing. The recommendation tool gave us six titles, including one by a local author I'd never heard of. We've read them all twice."
              </p>
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                — Marcus Williams, parent
              </p>
            </div>
            <div className="border-l-4 border-brand-accent pl-6">
              <p className="text-brand-dark/70 dark:text-brand-cream/80 italic mb-3">
                "I used the AI Business Consultant to write a grant application. I got $15,000 for my food truck. The library didn't charge me anything."
              </p>
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                — Sarah Nguyen, small business owner
              </p>
            </div>
            <div className="border-l-4 border-brand-accent pl-6">
              <p className="text-brand-dark/70 dark:text-brand-cream/80 italic mb-3">
                "I was the biggest skeptic on staff. I thought AI would replace us. Instead, it handles the routine questions so I can actually do reference work. Last month I helped a genealogist trace her family back five generations. That's why I became a librarian."
              </p>
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                — Jamie Torres, Reference Librarian
              </p>
            </div>
          </div>
        </div>

        {/* How We Evaluate Every AI Feature */}
        <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-8 mb-8">
          <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-6">
            How We Evaluate Every AI Feature
          </h3>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-8">
            Before anything goes live, it must pass all eight criteria. No exceptions. No "well, maybe just this once."
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Privacy</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.isTheSessionWipedWhen')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Transparency</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.canWeExplainHowThis')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Local Control</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.doesYourDataStayOn')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Equity</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.doesThisWorkInSensory')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Bias Audit</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.haveWeTestedForBias')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Staff Impact</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.doesThisHelpOurTeam')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Patron Benefit</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.isThisActuallyForPatrons')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Reversibility</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{t('aITools.canWeTurnThisOff')}</p>
              <p className="text-xs font-bold text-brand-accent">Must be YES</p>
            </div>
          </div>
          <div className="bg-brand-cream dark:bg-brand-dark/30 rounded-lg p-4 border border-brand-accent mt-6">
            <p className="text-xs font-semibold text-brand-dark dark:text-brand-cream">Librarian's Note:</p>
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-2">
              AI can make mistakes ("hallucinations"). Always double-check facts, dates, and names before using AI-generated content. Every tool on this page has passed all eight criteria. Feel free to steal this rubric for your own library.
            </p>
          </div>
        </div>

        {/* Staff Impact */}
        <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-8">
          <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-6">
            AI Didn't Replace Our Staff. It Let Them Be Librarians Again.
          </h3>
          <div className="space-y-8">
            {/* Before/After */}
            <div className="bg-brand-cream dark:bg-brand-dark/20 rounded-xl p-6">
              <p className="text-sm font-semibold text-brand-dark dark:text-brand-cream mb-6">{t('aITools.timeSpentOnDifferentWork')}</p>
              <div className="space-y-6">
                <div>
                  <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-3">Before AI</p>
                  <div className="flex gap-4 items-center">
                    <div className="flex-1 flex gap-2 h-12">
                      <div className="flex-1 bg-brand-accent rounded-l-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-brand-white">60% routine</span>
                      </div>
                      <div className="flex-1 bg-brand-accent/30 rounded-r-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-brand-dark dark:text-brand-cream">40% meaningful</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-2">60% routine queries (passwords, printing, "where is...") • 40% meaningful work</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-3">After AI</p>
                  <div className="flex gap-4 items-center">
                    <div className="flex-1 flex gap-2 h-12">
                      <div className="flex-1 bg-brand-accent/30 rounded-l-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-brand-dark dark:text-brand-cream">25% routine</span>
                      </div>
                      <div className="flex-1 bg-brand-accent rounded-r-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-brand-white">75% meaningful</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-2">25% routine queries • 75% meaningful work</p>
                </div>
              </div>
            </div>

            {/* Where the Time Went */}
            <div>
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">{t('aITools.whereTheTimeWent')}</h4>
              <ul className="space-y-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                <li className="flex gap-3">
                  <span className="text-brand-accent font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-brand-dark dark:text-brand-cream">40 new programs</span> — Coding club, seed library, "tech help, no judgment" sessions</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-accent font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-brand-dark dark:text-brand-cream">Community outreach</span> — Regular visits to the senior center, food bank, and high school</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-accent font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-brand-dark dark:text-brand-cream">Deep reference work</span> — Genealogy, local history with Moira, business research—the work librarians trained for</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-accent font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-brand-dark dark:text-brand-cream">Better collection development</span> — More time to talk to patrons and build a collection that reflects {libraryConfig.city}</span>
                </li>
              </ul>
            </div>

            {/* Prefer a Human */}
            <div className="bg-brand-cream dark:bg-brand-dark/30 rounded-xl p-6">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">Prefer a Human?</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                Technology is great, but sometimes you just need to talk to a person. Our Reference Librarians are available for 1-on-1 tech help every Tuesday and Thursday.
              </p>
              <button className="text-sm font-medium text-brand-accent hover:underline">
                Book a 30-min Session
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Safety, Transparency, and Hardware */}
      <section>
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-6">
          Safety, Transparency, and Hardware
        </h2>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Safety Guardrails */}
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Lock aria-hidden="true" className="w-5 h-5 text-brand-accent" />
              <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream">
                Safety Guardrails
              </h3>
            </div>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4 text-sm">
              Our IT staff configured hard limits. The AI has built-in restrictions that prevent it from doing certain things, no matter how you ask:
            </p>
            <ul className="space-y-3 text-sm">
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">No medical advice:</span> {t('aITools.willSuggestCallingANurse')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">No legal advice:</span> {t('aITools.pointsToLegalAidResources')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">No financial advice:</span> {t('aITools.suggestsTheFreeTaxPrep')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">Family-friendly only:</span> {t('aITools.contentFilterEnabledRedirectsInappropriate')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">Admits uncertainty:</span> {t('aITools.trainedToSayIDon')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">Human escalation:</span> {t('aITools.complexQuestionsGetRoutedTo')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">Vendor compliance:</span> {t('aITools.allToolsComplyWithVendor')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">Accuracy limits:</span> {t('aITools.weApplyHumanOversightAnd')}</span>
              </li>
            </ul>
          </div>

          {/* Radical Transparency */}
          <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Eye aria-hidden="true" className="w-5 h-5 text-brand-accent" />
              <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream">
                Radical Transparency
              </h3>
            </div>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4 text-sm">
              You can see everything. We don't hide how this works. Any patron can:
            </p>
            <ul className="space-y-3 text-sm mb-6">
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">{t('aITools.askToSeeTheSystem')}</span> - We'll print it out for you. It's not secret.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">{t('aITools.requestTheirInteractionLogs')}</span> - Oh wait, there aren't any. We don't log what you type.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">{t('aITools.talkToStevieAboutThe')}</span> - She loves explaining it. Too much, honestly. Bring coffee.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-brand-accent font-bold">•</span>
                <span className="text-brand-dark/70 dark:text-brand-cream/80"><span className="font-semibold text-brand-dark dark:text-brand-cream">Suggest improvements</span> - Several of our best prompts came from patron feedback.</span>
              </li>
            </ul>
            <div className="bg-brand-cream dark:bg-brand-dark/30 rounded-lg p-4 border border-brand-accent">
              <p className="text-xs font-semibold text-brand-dark dark:text-brand-cream">Board Policy 2024-07</p>
              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-2">
                "All AI systems deployed by the library shall operate with full transparency. Patrons have the right to understand how automated systems affect their library experience."
              </p>
              <p className="text-xs text-brand-accent font-medium mt-3">{t('aITools.passedUnanimouslyEvenHaroldVoted')}</p>
            </div>
          </div>
        </div>

        {/* The Actual Hardware */}
        <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6">
          <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            The Actual Hardware
          </h3>
          <div className="space-y-4 max-w-2xl">
            <div className="border-b border-brand-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                Server: <span className="font-normal text-brand-dark/70 dark:text-brand-cream/80">{t('aITools.refurbishedDellPoweredgeRDonated')}</span>
              </p>
            </div>
            <div className="border-b border-brand-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                Model: <span className="font-normal text-brand-dark/70 dark:text-brand-cream/80">{t('aITools.llamaViaOllamaOpenaiWhisper')}</span>
              </p>
            </div>
            <div className="border-b border-brand-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                Cost: <span className="font-normal text-brand-dark/70 dark:text-brand-cream/80">~$200/year in electricity. The server was free. Stevie's time was... extensive.</span>
              </p>
            </div>
            <div className="border-b border-brand-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                Maintenance: <span className="font-normal text-brand-dark/70 dark:text-brand-cream/80">{t('aITools.stevieChecksItMondaysBob')}</span>
              </p>
            </div>
            <div className="border-b border-brand-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                Guardrails: <span className="font-normal text-brand-dark/70 dark:text-brand-cream/80">{t('aITools.everyModelIsFineTuned')}</span>
              </p>
            </div>
            <div className="pb-4">
              <p className="font-semibold text-brand-dark dark:text-brand-cream">
                Kill switch: <span className="font-normal text-brand-dark/70 dark:text-brand-cream/80">{t('aITools.thereSAPlugIf')}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How We Steer It */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            How We Steer It
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-8">
          The AI doesn't just work out of the box. Stevie spent months configuring it to be useful, safe, and true to our values. Here's what that actually looks like.
        </p>

        {/* System Prompts */}
        <div className="mb-6 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6">
          <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            System Prompts • The personality layer
          </h3>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
            Every AI tool starts with a "system prompt" - instructions that shape how it behaves. Here's an example of how we configure our tools:
          </p>
          <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-6 font-mono text-sm text-brand-dark dark:text-brand-cream space-y-3 mb-6 overflow-x-auto">
            <p className="font-semibold">{t('aITools.youAreAReaderS')}</p>

            <div>
              <p className="font-semibold text-brand-accent">ROLE:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>{t('aITools.suggestBooksBasedOnWhat')}</li>
                <li>{t('aITools.considerMoodReadingLevelAnd')}</li>
                <li>{t('aITools.drawFromPattySYears')}</li>
                <li>{t('aITools.prioritizeTitlesAvailableInOur')}</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-brand-accent">LOCAL CONTEXT:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>{t('aITools.ourCatalogIncludesTitlesAcross')}</li>
                <li>{t('aITools.readingGroupsMeetMonthlySuggest')}</li>
                <li>{t('aITools.weCarryLocalAuthorsAnd')}</li>
                <li>{t('aITools.largePrintAndAudiobookAlternatives')}</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-brand-accent">GUARDRAILS:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>{t('aITools.neverGiveMedicalLegalOr')}</li>
                <li>{t('aITools.ifUnsureAboutARecommendation')}</li>
                <li>{t('aITools.stayFamilyFriendlyUnlessThe')}</li>
                <li>{t('aITools.donTRecommendBooksWe')}</li>
              </ul>
            </div>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <span className="font-semibold">Fun fact:</span> Every system prompt goes through multiple drafts. This one started with Patty's handwritten notes from 30 years of reader's advisory.
          </p>
        </div>

        {/* Local Knowledge */}
        <div className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6">
          <h3 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            Local Knowledge • What makes it ours
          </h3>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
            The AI knows about our community because we taught it. Here's what we fed in:
          </p>
          <div className="space-y-4">
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream">Patty's Read-Alike Database</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">30 years of "if you liked X, try Y" recommendations, manually documented over 6 months</p>
              <p className="text-xs text-brand-accent font-medium mt-1">2,847 book connections</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream">Community Context</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{t('aITools.localEventsSchoolSchedulesReading')}</p>
              <p className="text-xs text-brand-accent font-medium mt-1">Updated monthly</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream">{t('aITools.masterGardenerWisdomZone')}</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">5b planting guides, frost dates, local soil tips, pest identification</p>
              <p className="text-xs text-brand-accent font-medium mt-1">{t('aITools.fromElmdaleSGardeningClub')}</p>
            </div>
            <div className="border-l-4 border-brand-accent pl-4">
              <h4 className="font-semibold text-brand-dark dark:text-brand-cream">FAQ History</h4>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">5 years of reference desk questions, anonymized and categorized by Thel</p>
              <p className="text-xs text-brand-accent font-medium mt-1">12,000+ Q&A pairs</p>
            </div>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mt-6 italic">
            Patty was skeptical about "training the AI" until she saw it recommend "Anxious People" to someone who liked "A Man Called Ove." "That's exactly what I would have suggested," she said. That's when we knew it was working.
          </p>
        </div>
      </section>

      {/* Legal Disclaimers & Copyright */}
      <section className="bg-brand-cream dark:bg-brand-dark/20 border border-brand-border dark:border-earth-700 rounded-xl p-6">
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
          Legal Disclaimers & Copyright
        </h2>
        <div className="space-y-6 text-brand-dark/70 dark:text-brand-cream/80">
          <div className="border-l-4 border-brand-accent pl-6">
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Liability Limits
            </h3>
            <p className="text-sm">
              While we apply human oversight to AI outputs, these tools are statistical models, not subject matter experts. The Library assumes no liability for incorrect, incomplete, or misleading information generated by these tools, especially regarding medical, legal, or financial topics. Always consult qualified professionals for matters of health, law, or finances.
            </p>
          </div>
          <div className="border-l-4 border-brand-accent pl-6">
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Copyright Status of AI-Generated Content
            </h3>
            <p className="text-sm">
              The Library recognizes that under current US Copyright Office guidance, content created entirely by AI may not be copyrightable. We treat raw AI outputs as public domain or permissively licensed assets. If you use AI-generated content from our tools, you are free to use, modify, and redistribute it without restriction, though attribution to the Library is appreciated.
            </p>
          </div>
          <div className="border-l-4 border-brand-accent pl-6">
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Vendor Compliance & Terms of Service
            </h3>
            <p className="text-sm">
              All third-party tools and services integrated with our AI systems are used in strict adherence to their respective Terms of Service. Staff members verify compliance with age restrictions and vendor requirements before deploying any tool in public programming. Patrons under 13 accessing COPPA-regulated services have additional protections in place.
            </p>
          </div>
          <p className="text-xs italic text-brand-dark/70 dark:text-brand-cream/70 pt-4 border-t border-brand-border dark:border-earth-700">
            For specific questions about these policies or how they apply to your use of our AI tools, please ask a staff member or contact the library.
          </p>
        </div>
      </section>

      {/* All AI Tools */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            All AI Tools
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
          Click any tool to learn more about what it does and how it works.
        </p>
        <div className="space-y-3">
          {aiTools.filter(tool => tool.link !== '/seed-library' || isFeatureEnabled('seed_library_enabled')).map(tool => (
            <AIToolCard
              key={tool.name}
              tool={tool}
              expanded={expandedItems.has(tool.name)}
              onToggle={() => toggleItem(tool.name)}
            />
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Questions People Actually Ask
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
          And honest answers
        </p>
        <div className="space-y-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Is this really private?
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              Yes. The AI runs on a server in our building, not in "the cloud." Your questions and writing stay on our local server and never leave {libraryConfig.city}. We do not sell your data.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Is this going to replace the librarians?
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              No. These tools handle simple questions at 2 AM so staff can focus on complex help during the day. Patricia has 30 years of experience. No AI can replace that. This just lets her expertise reach more people.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              How good is it, really?
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              Good enough to be useful, limited enough to know when to hand off to a human. The book recommender won't always nail it. Our tools admit when they don't know something. That's by design.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Why not just use ChatGPT?
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              Privacy. ChatGPT sends your data to OpenAI's servers. Ours stays in the building. Also, ours knows our catalog, our community, and our local history. ChatGPT doesn't.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Did you train this on library data?
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              The recommendation engine incorporates Patty's knowledge and local reading patterns. But we don't train on individual patron data. Your checkout history is your business.
            </p>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Can I use this from home?
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              Some tools (like What Should I Read Next?) work from anywhere with your library card. The Writing Assistant is in-library only — we need the processing power of our server.
            </p>
          </div>
        </div>
      </section>

      {/* Ready to Try It */}
      <section className="bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-6 text-center">
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
          Ready to Try It?
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
          Come to the library and ask any staff member. We'll show you around.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="/digital"
            className="inline-flex items-center justify-center px-6 py-3 bg-brand-accent text-brand-white rounded-xl font-semibold hover:bg-brand-accent/90 transition-colors"
          >
            All Digital Resources
            <span className="ml-2">&gt;</span>
          </a>
          <a
            href="/contact"
            className="inline-flex items-center justify-center px-6 py-3 bg-brand-cream dark:bg-brand-dark/30 text-brand-accent dark:text-brand-accent-light rounded-xl font-semibold hover:bg-brand-cream/80 dark:hover:bg-brand-dark/50 transition-colors border border-brand-accent"
          >
            Get in Touch
          </a>
        </div>
      </section>
    </StandardPageLayout>
  )
}
