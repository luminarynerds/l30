import { useState } from 'react'
import { 
  Sparkles, Server, ShieldCheck, EyeOff, Lightbulb,
  PenTool, BookOpen, Cat, Sprout, Music, Mic, Briefcase, 
  Brain, ChevronDown, ChevronUp, Send, Menu
} from 'lucide-react'

interface AITool {
  name: string
  tagline: string
  description: string
  icon: React.ElementType
  status: 'available' | 'in-library' | 'coming-soon'
  iconColor?: string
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
    iconColor: 'text-lsc-orange',
  },
  {
    name: 'Ask Ernie',
    tagline: 'Reference help with cattitude.',
    description: 'Quick answers about library hours, events, your account, and basic reference questions. Ernie judges silently.',
    icon: Cat,
    status: 'available',
    iconColor: 'text-lsc-orange',
  },
  {
    name: 'Seed Library Helper',
    tagline: 'From our Master Gardeners to your garden.',
    description: 'Planting guides, growing tips, and troubleshooting for seeds from our seed library. Powered by local knowledge.',
    icon: Sprout,
    status: 'coming-soon',
    iconColor: 'text-green-500 dark:text-green-400',
  },
  {
    name: 'AI Music Composer',
    tagline: 'Create your own soundtrack.',
    description: 'Compose original music using AI. Perfect for silent disco playlists, personal soundtracks, or just experimenting with music creation.',
    icon: Music,
    status: 'available',
    iconColor: 'text-lsc-orange dark:text-lsc-orange',
  },
  {
    name: 'Audiobook Creator',
    tagline: 'Turn your story into sound.',
    description: 'Convert text to speech with natural-sounding voices. Great for personal audiobooks, accessibility, or just hearing your writing aloud.',
    icon: Mic,
    status: 'available',
    iconColor: 'text-red-500 dark:text-red-400',
  },
  {
    name: 'AI Business Consulting',
    tagline: 'AI for your bottom line.',
    description: 'Free AI strategy sessions for local businesses. Learn how AI can automate tasks, improve customer service, or create new revenue streams.',
    icon: Briefcase,
    status: 'available',
    iconColor: 'text-lsc-dark/70',
  },
  {
    name: 'LLM Fine-Tuning Workshop',
    tagline: 'Train your own AI assistant.',
    description: 'Learn to fine-tune large language models. Bring your business data or personal project and create a custom AI that understands your needs.',
    icon: Brain,
    status: 'in-library',
    iconColor: 'text-lsc-orange dark:text-lsc-orange',
  },
]

const readingMoods = [
  { emoji: '☕', label: 'Something cozy' },
  { emoji: '😱', label: "Can't put it down" },
  { emoji: '😂', label: 'Make me laugh' },
]

function StatusBadge({ status }: { status: AITool['status'] }): React.ReactElement {
  const styles = {
    'available': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    'in-library': 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange',
    'coming-soon': 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange',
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
        className="w-full p-5 flex items-start gap-4 text-left"
      >
        <div className="w-12 h-12 rounded-2xl bg-lsc-white dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <tool.icon className={clsx('w-6 h-6', tool.iconColor || 'text-lsc-orange')} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {tool.name}
            </h3>
            <StatusBadge status={tool.status} />
          </div>
          <p className="text-sm text-lsc-orange dark:text-lsc-orange italic mt-0.5">
            {tool.tagline}
          </p>
        </div>
        <div className="flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/80">
          {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
        </div>
      </button>
      {expanded && (
        <div className="px-5 pb-5 pt-0">
          <div className="pl-16 border-t border-lsc-border dark:border-earth-700 pt-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{tool.description}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export default function AIToolsPage(): React.ReactElement {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [ernieQuestion, setErnieQuestion] = useState('')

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
    <div className="relative">
      {/* Top-Right Header - AI Page Only */}
      <div className="absolute top-0 right-0 flex items-center gap-3 mb-6">
        <div className="flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-sm font-medium">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          Open until 8 PM
        </div>
        <button
          className="p-2 rounded-full bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-border dark:hover:bg-lsc-brown/90 transition-colors"
          aria-label="Menu"
        >
          <Menu className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
        </button>
      </div>

      <div className="space-y-12 pt-16 md:pt-0">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Sparkles aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange" />
        </div>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          AI at the Library
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          Smart tools that run locally, respect your privacy, and actually help.
        </p>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-2">
          Built by library people for library people. We promise no buzzwords.
        </p>
      </div>

      {/* AI Promise */}
      <section className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-2xl p-8 md:p-12">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-2">
          Our AI Promise
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-center mb-8 text-base">
          The boring legal version is in our privacy policy. Here's the human version.
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-lsc-cream dark:bg-lsc-brown border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <div className="w-16 h-16 bg-lsc-orange/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Server aria-hidden="true" className="w-8 h-8 text-lsc-orange" />
            </div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              Runs on our computers
            </h3>
            <p className="text-base text-lsc-dark/70 dark:text-lsc-cream/80">
              All AI tools run on a server in our building. Your data never leaves Little Schitt Creek.
            </p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <div className="w-16 h-16 bg-lsc-orange/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShieldCheck aria-hidden="true" className="w-8 h-8 text-lsc-orange" />
            </div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              No training on your data
            </h3>
            <p className="text-base text-lsc-dark/70 dark:text-lsc-cream/80">
              We don't use your questions to train models. Your conversations aren't product.
            </p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <div className="w-16 h-16 bg-lsc-orange/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <EyeOff aria-hidden="true" className="w-8 h-8 text-lsc-orange" />
            </div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              No tracking, period
            </h3>
            <p className="text-base text-lsc-dark/70 dark:text-lsc-cream/80">
              We don't track what you ask, what you write, or what you read. Derek insisted.
            </p>
          </div>
        </div>
      </section>

      {/* Try It Out */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Try It Out
          </h2>
        </div>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
          These demos show what our AI tools can do. The full versions are even better.
        </p>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Ask Ernie Demo */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Cat aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Ask Ernie
              </h3>
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">• Demo</span>
            </div>
            <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-6 mb-4 text-center">
              <Cat aria-hidden="true" className="w-12 h-12 text-lsc-orange dark:text-lsc-orange mx-auto mb-3" />
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Ask me about library hours, events, getting a card, or the wifi password.
              </p>
              <p className="text-xs text-lsc-dark/50 mt-2 italic">
                I judge silently regardless of the question.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ernieQuestion}
                onChange={(e) => setErnieQuestion(e.target.value)}
                placeholder="Ask Ernie something..." aria-label="Ask Ernie AI a question"
                className="flex-1 px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 dark:placeholder-lsc-cream/60"
              />
              <button className="px-4 py-2 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-dark/50 transition-colors">
                <Send aria-hidden="true" className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Reading Recommendations Demo */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                What Should I Read Next?
              </h3>
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">• Demo</span>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              What kind of reading mood are you in?
            </p>
            <div className="flex flex-wrap gap-2">
              {readingMoods.map(mood => (
                <button
                  key={mood.label}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-border rounded-2xl hover:bg-lsc-white dark:hover:bg-lsc-brown/90 transition-colors"
                >
                  <span>{mood.emoji}</span>
                  <span className="text-sm">{mood.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* All AI Tools */}
      <section>
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          All AI Tools
        </h2>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
          Click any tool to learn more about what it does and how it works.
        </p>
        <div className="space-y-3">
          {aiTools.map(tool => (
            <AIToolCard
              key={tool.name}
              tool={tool}
              expanded={expandedItems.has(tool.name)}
              onToggle={() => toggleItem(tool.name)}
            />
          ))}
        </div>
      </section>
      </div>
    </div>
  )
}
