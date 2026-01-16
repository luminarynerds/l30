import { useState } from 'react'
import { 
  Smartphone, Monitor, Newspaper, GraduationCap, Languages, 
  ScrollText, Music, AlertCircle, ChevronDown, ChevronUp,
  Sparkles
} from 'lucide-react'

interface Resource {
  name: string
  description: string
  icon: React.ElementType
  badge?: string
  badgeColor?: string
  details?: string
}

const startHereResources: Resource[] = [
  {
    name: 'Libby by OverDrive',
    description: 'eBooks, audiobooks, and magazines from the state consortium.',
    icon: Smartphone,
    badge: 'Has waitlists',
    badgeColor: 'text-lsc-orange dark:text-lsc-orange',
    details: 'Access to 45,000+ eBooks and 22,000+ audiobooks. Download the Libby app or read in your browser. Popular titles may have waitlists.',
  },
  {
    name: 'Hoopla Digital',
    description: 'Movies, TV, music, audiobooks, and comics. No waitlists ever.',
    icon: Monitor,
    details: 'Borrow up to 10 items per month. Everything is always available instantly - no waiting!',
  },
  {
    name: 'AI Writing Assistant',
    description: 'Local AI-powered writing help. Runs privately on library computers—your words stay yours.',
    icon: Sparkles,
    badge: 'In-library only',
    badgeColor: 'text-lsc-orange dark:text-lsc-orange',
    details: 'Get help with brainstorming, editing, cover letters, or getting unstuck. Available on all library computers.',
  },
]

const otherResources: Resource[] = [
  {
    name: 'Kanopy',
    description: 'Award-winning films, documentaries, and The Great Courses.',
    icon: Monitor,
    details: '10 play credits per month. Includes criterion collection, indie films, and educational content.',
  },
  {
    name: 'PressReader',
    description: '7,000+ newspapers and magazines from around the world.',
    icon: Newspaper,
    details: 'Read current issues of newspapers and magazines from over 100 countries in 60+ languages.',
  },
  {
    name: 'LinkedIn Learning',
    description: 'Professional development courses in business, tech, and creative skills.',
    icon: GraduationCap,
    details: 'Unlimited access to thousands of video courses. Earn certificates of completion.',
  },
  {
    name: 'Mango Languages',
    description: 'Learn 70+ languages with conversation-based lessons.',
    icon: Languages,
    details: 'Interactive lessons focus on practical conversation skills. Includes ESL courses.',
  },
  {
    name: 'Ancestry Library Edition',
    description: 'Billions of genealogy records for family history research.',
    icon: ScrollText,
    badge: 'In-library only',
    badgeColor: 'text-lsc-orange dark:text-lsc-orange',
    details: 'Access historical records, family trees, and DNA insights. Must be used on library computers.',
  },
  {
    name: 'Freegal Music',
    description: 'Stream and download millions of songs. Keep the downloads forever.',
    icon: Music,
    details: '5 downloads per week that you keep forever, plus unlimited streaming.',
  },
]

const faqs = [
  {
    question: 'Why are there waitlists for eBooks?',
    answer: 'Publishers require libraries to license eBooks just like physical books - one copy, one user at a time. Popular titles have limited licenses, so you may need to wait. Hoopla never has waitlists because it uses a different licensing model.',
  },
  {
    question: "Why can't I use Ancestry from home?",
    answer: 'Ancestry Library Edition is licensed for in-library use only. This is a publisher restriction, not ours. The home version (Ancestry.com) requires a personal subscription.',
  },
  {
    question: 'Is the library using AI to pick my books?',
    answer: 'We aren\'t. But Libby is. OverDrive (the company that runs the Libby app) recently launched an AI tool called "Inspire Me" and has started allowing AI-narrated audiobooks into the collection. If you use the "Inspire Me" feature in Libby, you\'re chatting with an AI, not a librarian. It\'s okay for ideas, but it doesn\'t know what you actually like. Some audiobooks are now read by "Digital Voices." We try to filter them out because we believe human art deserves human voices, but some slip through. Always check the "Narrator" field before you download.',
  },
]

function ResourceCard({ resource, expanded, onToggle }: { 
  resource: Resource
  expanded: boolean
  onToggle: () => void 
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
      >
        <div className="w-12 h-12 rounded-2xl bg-lsc-white dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <resource.icon className="w-6 h-6 text-lsc-orange dark:text-lsc-orange dark:text-lsc-dark/50" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {resource.name}
            </h3>
            {resource.badge && (
              <span className={clsx('text-xs font-medium', resource.badgeColor)}>
                {resource.badge}
              </span>
            )}
          </div>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
            {resource.description}
          </p>
        </div>
        <div className="flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/80">
          {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
        </div>
      </button>
      {expanded && resource.details && (
        <div className="px-5 pb-5 pt-0">
          <div className="pl-16 border-t border-lsc-border dark:border-earth-700 pt-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{resource.details}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export default function DigitalResourcesPage(): React.ReactElement {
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
    <div className="space-y-12">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          Digital Resources
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          eBooks, audiobooks, movies, music, and learning tools. All free with your library card.
        </p>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-2">
          Access to 45,000+ eBooks and 22,000+ audiobooks through the state consortium.
          Plus streaming, language learning, and more.
        </p>
      </div>

      {/* Note about access */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 rounded-xl p-4 flex gap-3">
        <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-lsc-dark dark:text-lsc-orange/50">
            <strong>A note on "access to" numbers:</strong> Yes, we have "access to" 45,000 eBooks through the consortium. 
            That means they exist in the shared collection. Popular titles still have waitlists. 
            We're being honest because transparency matters.
          </p>
        </div>
      </div>

      {/* Start Here */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Start Here
          </h2>
        </div>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
          These two cover most of what people want. Click to expand for honest details.
        </p>
        <div className="space-y-3">
          {startHereResources.map(resource => (
            <ResourceCard
              key={resource.name}
              resource={resource}
              expanded={expandedItems.has(resource.name)}
              onToggle={() => toggleItem(resource.name)}
            />
          ))}
        </div>
      </section>

      {/* Everything Else */}
      <section>
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Everything Else
        </h2>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
          Movies, magazines, genealogy, language learning, music, and professional development.
        </p>
        <div className="space-y-3">
          {otherResources.map(resource => (
            <ResourceCard
              key={resource.name}
              resource={resource}
              expanded={expandedItems.has(resource.name)}
              onToggle={() => toggleItem(resource.name)}
            />
          ))}
        </div>
      </section>

      {/* Honest Answers */}
      <section className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Honest Answers
          </h2>
        </div>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
          The questions everyone has but nobody asks
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          {faqs.map(faq => (
            <div key={faq.question} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 text-left">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                {faq.question}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
