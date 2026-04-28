import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles, Server, ShieldCheck, EyeOff, Lightbulb, Cpu,
  PenTool, BookOpen, Sprout, ChevronDown, ChevronUp, Headphones,
  MapPin, Lock, Eye, ExternalLink, Users, ArrowRight, Scale
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { useTranslation } from '@/i18n'

interface AITool {
  name: string
  tagline: string
  summary: string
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
    summary: 'Get help drafting emails, cover letters, and essays. In-library only.',
    description: 'Get help brainstorming, editing, drafting cover letters, or getting unstuck. Runs entirely on library computers.',
    icon: PenTool,
    status: 'in-library',
    iconColor: 'text-green-600 dark:text-green-400',
  },
  {
    name: 'What Should I Read Next?',
    tagline: 'Better than "customers also bought."',
    summary: 'Tell us what you liked and get personalized book recommendations. Works from home.',
    description: 'Tell us what you liked (or didn\'t), and we\'ll suggest your next read. No tracking, no ads, just books.',
    icon: BookOpen,
    status: 'available',
    iconColor: 'text-lsc-orange',
  },
  {
    name: 'Seed Library Helper',
    tagline: 'From our Master Gardeners to your garden.',
    summary: 'Planting guides, growing tips, and seed lending from local experts.',
    description: 'Planting guides, growing tips, and seed lending. Explore our seed library collection and educational resources.',
    icon: Sprout,
    status: 'available',
    iconColor: 'text-green-500 dark:text-green-400',
    link: '/seed-library',
  },
  {
    name: 'AR Local History Tours',
    tagline: 'See the past come alive.',
    summary: 'Point your phone at local landmarks to see how they looked decades ago.',
    description: 'Augmented reality walking tours of our town. Point your device at buildings and landmarks to see how they looked in the past.',
    icon: MapPin,
    status: 'available',
    iconColor: 'text-purple-500 dark:text-purple-400',
  },
  {
    name: 'AI Podcasting Assistant',
    tagline: 'From idea to episode.',
    summary: 'AI-powered script writing and audio editing for local creators and storytellers.',
    description: 'Create professional podcasts with AI-powered script writing, voice cloning, and audio editing. Perfect for local creators, businesses, and storytellers.',
    icon: Headphones,
    status: 'available',
    iconColor: 'text-lsc-orange dark:text-lsc-orange-light',
  },
]

function StatusBadge({ status }: { status: AITool['status'] }): React.ReactElement {
  const styles = {
    'available': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    'in-library': 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light',
    'coming-soon': 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light',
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
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`Expand details for ${tool.name}`}
        className="w-full p-5 flex items-start gap-4 text-left"
      >
        <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <tool.icon className={clsx('w-6 h-6', tool.iconColor || 'text-lsc-orange')} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {tool.name}
          </h2>
          <p className="text-sm text-lsc-orange dark:text-lsc-orange-light italic mt-0.5">
            {tool.tagline}
          </p>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
            {tool.summary}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <StatusBadge status={tool.status} />
          <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
          </div>
        </div>
      </button>
      {expanded && (
        <div className="px-5 pb-5 pt-0">
          <div className="pl-16 border-t border-lsc-border dark:border-earth-700 pt-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{tool.description}</p>
            {tool.link && (
              <Link
                to={tool.link}
                className="inline-flex items-center gap-2 mt-3 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline"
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

      {/* ═══════════════════════════════════════════════════
          TRACK 1: USE IT — Promise, Tools, Human Option, FAQ
          ═══════════════════════════════════════════════════ */}

      {/* AI Promise */}
      <section className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Our AI Promise
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
          The boring legal version is in our privacy policy. Here's the human version.
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center mb-4">
              <Server aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Runs on our computers
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              All AI tools run on a server in our building. Your data never leaves our network.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center mb-4">
              <ShieldCheck aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              No training on your data
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              We don't use your questions to train models. Your conversations aren't product.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center mb-4">
              <EyeOff aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              No tracking, period
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              We don't track what you ask, what you write, or what you read. Stevie insisted.
            </p>
          </div>
        </div>
      </section>

      {/* Board Policy Quote — standalone callout */}
      <blockquote className="border-l-4 border-lsc-orange pl-6 py-4">
        <p className="text-lg font-serif italic text-lsc-dark dark:text-lsc-cream">
          "All AI systems deployed by the library shall operate with full transparency. Patrons have the right to understand how automated systems affect their library experience."
        </p>
        <footer className="mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          — Board Policy 2024-07. {t('aITools.passedUnanimouslyEvenHaroldVoted')}
        </footer>
      </blockquote>

      {/* All AI Tools — moved to top */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            All AI Tools
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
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

      {/* Prefer a Human? — repositioned as tool-level option */}
      <section className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-lsc-white dark:bg-earth-800 flex items-center justify-center flex-shrink-0">
            <Users aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <div>
            <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">{t('aITools.preferAHuman', 'Prefer a Human?')}</h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              {t('aITools.preferAHumanBody', 'Have questions about AI tools? Our reference staff can help — reach out and we\'ll connect you with someone who can walk you through it.')}
            </p>
            <Link
              to="/contact"
              aria-label={t('aITools.preferAHumanContactAria', 'Contact the library for help with AI tools')}
              className="inline-flex items-center gap-1 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 rounded"
            >
              {t('aITools.contactUs', 'Contact us')}
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Consolidated FAQ — after tools, before deep dive */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Questions People Actually Ask
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
          And honest answers
        </p>
        <div className="space-y-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Is this really private?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Yes. The AI runs on a server in our building, not in "the cloud." Your questions and writing stay on our local server and never leave our network. We do not sell your data.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Is this going to replace the librarians?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              No. These tools handle simple questions at 2 AM so staff can focus on complex help during the day. Patricia has 30 years of experience. No AI can replace that. This just lets her expertise reach more people.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              How good is it, really?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Good enough to be useful, limited enough to know when to hand off to a human. The book recommender won't always nail it. Our tools admit when they don't know something. That's by design.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Why not just use ChatGPT?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Privacy. ChatGPT sends your data to OpenAI's servers. Ours stays in the building. Also, ours knows our catalog, our community, and our local history. ChatGPT doesn't.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Did you train this on library data?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              The recommendation engine incorporates Patty's knowledge and local reading patterns. But we don't train on individual patron data. Your checkout history is your business.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Can I use this from home?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Some tools (like What Should I Read Next?) work from anywhere with your library card. The Writing Assistant is in-library only — we need the processing power of our server.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Can AI make mistakes?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Yes — AI can "hallucinate" (make things up confidently). Always double-check facts, dates, and names before using AI-generated content. Every tool on this page has passed our eight-criteria evaluation rubric, but no AI is infallible.
            </p>
          </div>
        </div>
      </section>

      {/* Cross-link to /digital and /about/ai-policy */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          to="/digital"
          className="flex-1 flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl hover:shadow-md transition-shadow group"
        >
          <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <span className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm">Looking for eBooks, movies, or music?</span>
            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">See all digital resources</p>
          </div>
          <ArrowRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60 group-hover:text-lsc-orange transition-colors flex-shrink-0" aria-hidden="true" />
        </Link>
        <Link
          to="/about/ai-policy"
          className="flex-1 flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl hover:shadow-md transition-shadow group"
        >
          <ShieldCheck className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <span className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm">Our position on AI in collections</span>
            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Read the full AI policy</p>
          </div>
          <ArrowRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60 group-hover:text-lsc-orange transition-colors flex-shrink-0" aria-hidden="true" />
        </Link>
      </div>

      {/* ═══════════════════════════════════════════════════
          TRACK 2: UNDERSTAND IT — Deep dive for curious patrons,
          board members, journalists, other libraries
          ═══════════════════════════════════════════════════ */}

      {/* Divider */}
      <div className="relative py-4">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-lsc-border dark:border-earth-700" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-lsc-cream dark:bg-earth-900 px-4 text-sm font-serif font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
            Want to know how it works?
          </span>
        </div>
      </div>

      {/* Why a Small Library Does AI — origin story */}
      <section className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Why a Small Library Does AI
        </h2>
        <div className="space-y-6 text-lsc-dark/70 dark:text-lsc-cream/70">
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
          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
            We're not trying to replace librarians. We're trying to extend their reach. Patty's 30 years of reader's advisory expertise now helps people at 2 AM. And Stevie gets to stop answering the wifi password question.
          </p>
          <p className="italic">
            Big tech wants AI to extract value from communities. We want AI to give value back. That's the difference.
          </p>
        </div>
      </section>

      {/* What's Changed Since We Launched — with dates */}
      <section>
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          What's Changed Since We Launched
        </h2>
        <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 mb-6">
          Measured October 2025 – March 2026, compared to the same period one year prior.
        </p>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-8">
          Real numbers from a real library. No cherry-picking, no spin—just what actually happened.
        </p>

        {/* Metrics Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-lsc-orange dark:text-lsc-orange-light mb-2">
              +34%
            </p>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Circulation increase
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Year over year, across all formats
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-lsc-orange dark:text-lsc-orange-light mb-2">
              +89%
            </p>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Digital resource usage
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Patrons actually finding what we pay for
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-lsc-orange dark:text-lsc-orange-light mb-2">
              3 min
            </p>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Avg. question resolution
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Down from 12. Staff can breathe again.
            </p>
          </div>
        </div>

        {/* Additional Metrics */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-lsc-orange dark:text-lsc-orange-light mb-2">
              40+
            </p>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              New programs added
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Staff time freed up for community work
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-lsc-orange dark:text-lsc-orange-light mb-2">
              0
            </p>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Staff positions cut
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Augmentation, not replacement. Always.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <p className="text-3xl md:text-4xl font-serif font-bold text-lsc-orange dark:text-lsc-orange-light mb-2">
              0
            </p>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Patron queries logged
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Your session is wiped when you close the tab
            </p>
          </div>
        </div>

        {/* What Folks Are Saying — trimmed to 2 */}
        <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-8 mb-8">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
            What Folks Are Saying
          </h3>
          <div className="space-y-6">
            <div className="border-l-4 border-lsc-orange pl-6">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 italic mb-3">
                "I used to be afraid of the computers. Now I come in three times a week to use the book recommender. It helped me find books about my mother's village in Taiwan—books I didn't even know existed. And it never makes me feel slow."
              </p>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                — Eleanor Chen, 74, retired teacher
              </p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-6">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 italic mb-3">
                "I was the biggest skeptic on staff. I thought AI would replace us. Instead, it handles the routine questions so I can actually do reference work. Last month I helped a genealogist trace her family back five generations. That's why I became a librarian."
              </p>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                — Jamie Torres, Reference Librarian
              </p>
            </div>
          </div>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-6">
            More stories from patrons like Marcus Williams, Sarah Nguyen, and others are available at the library.
          </p>
        </div>

        {/* How We Evaluate Every AI Feature — anchor-linkable */}
        <div id="rubric" className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-8 mb-8 scroll-mt-20">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
            How We Evaluate Every AI Feature
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-8">
            Before anything goes live, it must pass all eight criteria. No exceptions. No "well, maybe just this once."
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Privacy</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.isTheSessionWipedWhen')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Transparency</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.canWeExplainHowThis')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Local Control</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.doesYourDataStayOn')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Equity</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.doesThisWorkInSensory')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Bias Audit</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.haveWeTestedForBias')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Staff Impact</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.doesThisHelpOurTeam')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Patron Benefit</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.isThisActuallyForPatrons')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Reversibility</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{t('aITools.canWeTurnThisOff')}</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
          </div>
        </div>

        {/* Staff Impact */}
        <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-8">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
            AI Didn't Replace Our Staff. It Let Them Be Librarians Again.
          </h3>
          <div className="space-y-8">
            {/* Before/After */}
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 rounded-xl p-6">
              <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-6">{t('aITools.timeSpentOnDifferentWork')}</p>
              <div className="space-y-6">
                <div>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">Before AI</p>
                  <div className="flex gap-4 items-center">
                    <div className="flex-1 flex gap-2 h-12">
                      <div className="flex-1 bg-lsc-orange rounded-l-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-white">60% routine</span>
                      </div>
                      <div className="flex-1 bg-lsc-orange/30 rounded-r-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream">40% meaningful</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">60% routine queries (passwords, printing, "where is...") • 40% meaningful work</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">After AI</p>
                  <div className="flex gap-4 items-center">
                    <div className="flex-1 flex gap-2 h-12">
                      <div className="flex-1 bg-lsc-orange/30 rounded-l-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream">25% routine</span>
                      </div>
                      <div className="flex-1 bg-lsc-orange rounded-r-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-white">75% meaningful</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">25% routine queries • 75% meaningful work</p>
                </div>
              </div>
            </div>

            {/* Where the Time Went */}
            <div>
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">{t('aITools.whereTheTimeWent')}</h4>
              <ul className="space-y-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <li className="flex gap-3">
                  <span className="text-lsc-orange font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-lsc-dark dark:text-lsc-cream">40 new programs</span> — Coding club, seed library, "tech help, no judgment" sessions</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-lsc-orange font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Community outreach</span> — Regular visits to the senior center, food bank, and high school</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-lsc-orange font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Deep reference work</span> — Genealogy, local history with Moira, business research—the work librarians trained for</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-lsc-orange font-bold mt-0.5">+</span>
                  <span><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Better collection development</span> — More time to talk to patrons and build a collection that reflects our community</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Safety, Transparency, and Hardware */}
      <section>
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
          Safety, Transparency, and Hardware
        </h2>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Safety Guardrails */}
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Lock aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
              <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Safety Guardrails
              </h3>
            </div>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 text-sm">
              Our IT staff configured hard limits. The AI has built-in restrictions that prevent it from doing certain things, no matter how you ask:
            </p>
            <ul className="space-y-3 text-sm">
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">No medical advice:</span> {t('aITools.willSuggestCallingANurse')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">No legal advice:</span> {t('aITools.pointsToLegalAidResources')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">No financial advice:</span> {t('aITools.suggestsTheFreeTaxPrep')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Family-friendly only:</span> {t('aITools.contentFilterEnabledRedirectsInappropriate')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Admits uncertainty:</span> {t('aITools.trainedToSayIDon')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Human escalation:</span> {t('aITools.complexQuestionsGetRoutedTo')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Vendor compliance:</span> {t('aITools.allToolsComplyWithVendor')}</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Accuracy limits:</span> {t('aITools.weApplyHumanOversightAnd')}</span>
              </li>
            </ul>
          </div>

          {/* Radical Transparency */}
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Eye aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
              <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Radical Transparency
              </h3>
            </div>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 text-sm">
              You can see everything. We don't hide how this works. Any patron can:
            </p>
            <ul className="space-y-3 text-sm">
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('aITools.askToSeeTheSystem')}</span> - We'll print it out for you. It's not secret.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('aITools.requestTheirInteractionLogs')}</span> - Oh wait, there aren't any. We don't log what you type.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('aITools.talkToStevieAboutThe')}</span> - She loves explaining it. Too much, honestly. Bring coffee.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Suggest improvements</span> - Several of our best prompts came from patron feedback.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* The Actual Hardware — with last-updated */}
        <div id="hardware" className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 scroll-mt-20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              The Actual Hardware
            </h3>
            <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">Last updated: March 2026</span>
          </div>
          <div className="space-y-4 max-w-2xl">
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Server: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/70">{t('aITools.refurbishedDellPoweredgeRDonated')}</span>
              </p>
            </div>
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Model: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/70">{t('aITools.llamaViaOllamaOpenaiWhisper')}</span>
              </p>
            </div>
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Cost: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/70">~$200/year in electricity. The server was free. Stevie's time was... extensive.</span>
              </p>
            </div>
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Maintenance: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/70">{t('aITools.stevieChecksItMondaysBob')}</span>
              </p>
            </div>
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Guardrails: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/70">{t('aITools.everyModelIsFineTuned')}</span>
              </p>
            </div>
            <div className="pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Kill switch: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/70">{t('aITools.thereSAPlugIf')}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How We Steer It — system prompts anchor-linkable */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            How We Steer It
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-8">
          The AI doesn't just work out of the box. Stevie spent months configuring it to be useful, safe, and true to our values. Here's what that actually looks like.
        </p>

        {/* System Prompts */}
        <div id="system-prompts" className="mb-6 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 scroll-mt-20">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            System Prompts • The personality layer
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
            Every AI tool starts with a "system prompt" - instructions that shape how it behaves. Here's an example of how we configure our tools:
          </p>
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-xl p-6 font-mono text-sm text-lsc-dark dark:text-lsc-cream space-y-3 mb-6 overflow-x-auto">
            <p className="font-semibold">{t('aITools.youAreAReaderS')}</p>

            <div>
              <p className="font-semibold text-lsc-orange">ROLE:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>{t('aITools.suggestBooksBasedOnWhat')}</li>
                <li>{t('aITools.considerMoodReadingLevelAnd')}</li>
                <li>{t('aITools.drawFromPattySYears')}</li>
                <li>{t('aITools.prioritizeTitlesAvailableInOur')}</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-lsc-orange">LOCAL CONTEXT:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>{t('aITools.ourCatalogIncludesTitlesAcross')}</li>
                <li>{t('aITools.readingGroupsMeetMonthlySuggest')}</li>
                <li>{t('aITools.weCarryLocalAuthorsAnd')}</li>
                <li>{t('aITools.largePrintAndAudiobookAlternatives')}</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-lsc-orange">GUARDRAILS:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>{t('aITools.neverGiveMedicalLegalOr')}</li>
                <li>{t('aITools.ifUnsureAboutARecommendation')}</li>
                <li>{t('aITools.stayFamilyFriendlyUnlessThe')}</li>
                <li>{t('aITools.donTRecommendBooksWe')}</li>
              </ul>
            </div>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <span className="font-semibold">Fun fact:</span> Every system prompt goes through multiple drafts. This one started with Patty's handwritten notes from 30 years of reader's advisory.
          </p>
        </div>

        {/* Local Knowledge */}
        <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Local Knowledge • What makes it ours
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
            The AI knows about our community because we taught it. Here's what we fed in:
          </p>
          <div className="space-y-4">
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Patty's Read-Alike Database</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">30 years of "if you liked X, try Y" recommendations, manually documented over 6 months</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">2,847 book connections</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Community Context</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('aITools.localEventsSchoolSchedulesReading')}</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">Updated monthly</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{t('aITools.masterGardenerWisdomZone')}</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">5b planting guides, frost dates, local soil tips, pest identification</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">{t('aITools.fromElmdaleSGardeningClub')}</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">FAQ History</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">5 years of reference desk questions, anonymized and categorized by Thel</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">12,000+ Q&A pairs</p>
            </div>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-6 italic">
            Patty was skeptical about "training the AI" until she saw it recommend "Anxious People" to someone who liked "A Man Called Ove." "That's exactly what I would have suggested," she said. That's when we knew it was working.
          </p>
        </div>
      </section>

      {/* Legal — short note with link to /ai/legal */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-4 flex items-start gap-3">
        <Scale className="w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          AI tools are statistical models, not experts. Content may not be copyrightable under current US guidance. All vendor integrations comply with COPPA and Terms of Service.{' '}
          <Link to="/ai/legal" className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium">
            Full legal disclaimers &rarr;
          </Link>
        </p>
      </div>

      {/* Ready to Try It */}
      <section className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Ready to Try It?
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
          Come to the library and ask any staff member. We'll show you around.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/digital"
            className="inline-flex items-center justify-center px-6 py-3 bg-lsc-orange text-lsc-white rounded-xl font-semibold hover:bg-lsc-orange/90 transition-colors"
          >
            All Digital Resources
            <ArrowRight className="w-5 h-5 ml-2" aria-hidden="true" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center px-6 py-3 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light rounded-xl font-semibold hover:bg-lsc-cream/80 dark:hover:bg-lsc-dark/50 transition-colors border border-lsc-orange"
          >
            Get in Touch
          </Link>
        </div>
      </section>
    </StandardPageLayout>
  )
}
