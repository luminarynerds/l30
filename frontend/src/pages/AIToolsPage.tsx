import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles, Server, ShieldCheck, EyeOff, Lightbulb,
  PenTool, BookOpen, Cat, Sprout, ChevronDown, ChevronUp, Send, Headphones,
  MapPin, Palette, Lock, Eye, Loader, ExternalLink
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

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
    description: 'Planting guides, growing tips, and cannabis strain information (21+). Explore our seed library collection and educational resources.',
    icon: Sprout,
    status: 'available',
    iconColor: 'text-green-500 dark:text-green-400',
    link: '/seed-library',
  },
  {
    name: 'AR Local History Tours',
    tagline: 'See the past come alive.',
    description: 'Augmented reality walking tours of Little Schitt Creek. Point your device at buildings and landmarks to see how they looked in the past.',
    icon: MapPin,
    status: 'available',
    iconColor: 'text-purple-500 dark:text-purple-400',
  },
  {
    name: 'Immersive Content Creation',
    tagline: 'Create in virtual space.',
    description: 'Use VR/AR tools to create art, music, and stories in immersive environments. Build virtual worlds or enhance real spaces with digital elements.',
    icon: Palette,
    status: 'coming-soon',
    iconColor: 'text-pink-500 dark:text-pink-400',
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

const readingMoods = [
  { emoji: '☕', label: 'Something cozy', prompt: 'Recommend a cozy book for me - something warm and comforting' },
  { emoji: '😱', label: "Can't put it down", prompt: "I need a page-turner - a book I can't put down. What would you recommend?" },
  { emoji: '😂', label: 'Make me laugh', prompt: 'I want to laugh - give me a funny book recommendation' },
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
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {tool.name}
          </h3>
          <p className="text-sm text-lsc-orange dark:text-lsc-orange-light italic mt-0.5">
            {tool.tagline}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <StatusBadge status={tool.status} />
          <div className="text-lsc-dark/70 dark:text-lsc-cream/80">
            {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
          </div>
        </div>
      </button>
      {expanded && (
        <div className="px-5 pb-5 pt-0">
          <div className="pl-16 border-t border-lsc-border dark:border-earth-700 pt-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{tool.description}</p>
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
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [ernieQuestion, setErnieQuestion] = useState('')
  const [ernieMessages, setErnieMessages] = useState<ChatMessage[]>([])
  const [ernieLoading, setErnieLoading] = useState(false)
  const [ernieError, setErnieError] = useState<string | null>(null)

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

  // Demo responses for different prompts
  const getDemoResponse = (userMessage: string): string => {
    const lower = userMessage.toLowerCase()

    if (lower.includes('cozy')) {
      return "*slow blink* 😸\n\nFor a cozy read, I'd suggest \"The Thursday Murder Club\" by Richard Osman. It's warm, funny, and has that perfect \"curl up with a blanket\" vibe. Or if you want something more whimsical, try \"Remarkably Bright\" by Catherine Blyth.\n\nWe have both in our collection. Ask staff if you'd like help finding them!"
    }
    if (lower.includes('page-turner') || lower.includes("can't put it down")) {
      return "*flicks tail excitedly* 📖\n\nYou need \"The Thursday Murder Club\" sequel \"The Man Who Died Twice\" or \"A Good Girl's Guide to Murder\" by Holly Jackson. Both are absolutely gripping!\n\nWe also have thriller collections if you want something darker. Stop by and we'll get you hooked."
    }
    if (lower.includes('laugh') || lower.includes('funny')) {
      return "*judges silently but approves* 😹\n\n\"Remarkably Bright\" or \"Daisy Jones & The Six\" by Taylor Jenkins Reid will have you laughing. For something drier, try Christopher Moore's novels.\n\nWe've got a whole humor section. I may judge your taste, but I respect it."
    }
    if (lower.includes('library hours') || lower.includes('hour')) {
      return "*stretches* ⏰\n\nWe're open:\nMonday-Thursday: 9 AM - 8 PM\nFriday-Saturday: 10 AM - 6 PM\nSunday: 1 PM - 5 PM\n\nWe're here to help!"
    }
    if (lower.includes('wifi') || lower.includes('password')) {
      return "*tail swish* 🔐\n\nThe WiFi password is: SCLibrary2019!\n\nI could tell you I judge people who ask me this, but honestly... I do."
    }
    if (lower.includes('event') || lower.includes('coming')) {
      return "*ears perk up* 🎉\n\nWe have events happening regularly! Stop by the desk or check our website for the latest schedule.\n\nI'd tell you more, but I'm a cat. Details aren't my strong suit."
    }

    return "*slow blink* 😸\n\nI can help with library hours, WiFi passwords, book recommendations, or general library questions. What would you like to know?"
  }

  const sendMessage = async (message: string): Promise<void> => {
    if (!message.trim()) return

    setErnieError(null)
    const userMessage: ChatMessage = { role: 'user', content: message }
    const updatedMessages = [...ernieMessages, userMessage]
    setErnieMessages(updatedMessages)
    setErnieQuestion('')
    setErnieLoading(true)

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800))

    try {
      const demoResponse = getDemoResponse(message)
      const assistantMessage: ChatMessage = { role: 'assistant', content: demoResponse }
      setErnieMessages(prev => [...prev, assistantMessage])
    } catch (_err) {
      const errorMsg = 'Unable to get a response right now. Please wait a moment and try again. If this continues, the service may be temporarily unavailable.'
      setErnieError(errorMsg)
      setErnieMessages(prev => prev.slice(0, -1))
    } finally {
      setErnieLoading(false)
    }
  }

  const handleErnieSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    await sendMessage(ernieQuestion)
  }

  const handleMoodClick = async (prompt: string): Promise<void> => {
    await sendMessage(prompt)
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Sparkles aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
        </div>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          AI at the Library
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          Smart tools that run locally, respect your privacy, and actually help.
        </p>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
          Built by library people for library people. We promise no buzzwords.
        </p>
      </div>

      {/* AI Promise */}
      <section className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Our AI Promise
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              All AI tools run on a server in our building. Your data never leaves Little Schitt Creek.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5">
            <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center mb-4">
              <ShieldCheck aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              No training on your data
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              We don't track what you ask, what you write, or what you read. Stevie insisted.
            </p>
          </div>
        </div>
      </section>

      {/* Why a Small Library Does AI */}
      <section className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Why a Small Library Does AI
        </h2>
        <div className="space-y-6 text-lsc-dark/70 dark:text-lsc-cream/80">
          <p>
            Last year, Stevie came to a board meeting with a proposal. "Everyone's talking about AI," she said. "Most of it is hype. But some of it could actually help people. We should figure out which is which." She wasn't wrong.
          </p>
          <p>
            Harold (board member, retired accountant, skeptical of everything) asked the obvious question: "How much does it cost?" Stevie had an answer: we could run open-source models on a refurbished server for less than what we spend on printer toner.
          </p>
          <p>
            Patricia (31 years at the reference desk, seen every trend come and go) asked the better question: "What problem does it solve?" The answer: patrons need help with writing, research, and recommendations at 2 AM when we're closed. They need answers without judgment. They need tools that don't spy on them.
          </p>
          <p>
            Marlene approved the pilot. Within months, we had a writing assistant running on a computer in our server room. Then we expanded. Now we have a whole suite of tools, and the results speak for themselves. Nothing leaves the building. Nothing gets sold. Nothing gets used to train corporate models.
          </p>
          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
            We're not trying to replace librarians. We're trying to extend their reach. Patty's 40 years of reader's advisory expertise now helps people at 2 AM. Ernie's judgment is now available 24/7. And Stevie gets to stop answering the wifi password question.
          </p>
          <p className="italic">
            Big tech wants AI to extract value from communities. We want AI to give value back. That's the difference.
          </p>
        </div>
      </section>

      {/* What's Changed Since We Launched */}
      <section>
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
          What's Changed Since We Launched
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Your session is wiped when you close the tab
            </p>
          </div>
        </div>

        {/* What Folks Are Saying */}
        <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-8 mb-8">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
            What Folks Are Saying
          </h3>
          <div className="space-y-6">
            <div className="border-l-4 border-lsc-orange pl-6">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 italic mb-3">
                "I used to be afraid of the computers. Now I come in three times a week to chat with Penny. She helped me find books about my mother's village in Taiwan—books I didn't even know existed. And she never makes me feel slow."
              </p>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                — Eleanor Chen, 74, retired teacher
              </p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-6">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 italic mb-3">
                "My son asked for books with Black astronauts. The old catalog gave us nothing. The recommendation tool gave us six titles, including one by a local author I'd never heard of. We've read them all twice."
              </p>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                — Marcus Williams, parent
              </p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-6">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 italic mb-3">
                "I used the AI Business Consultant to write a grant application. I got $15,000 for my food truck. The library didn't charge me anything."
              </p>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                — Sarah Nguyen, small business owner
              </p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-6">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 italic mb-3">
                "I was the biggest skeptic on staff. I thought AI would replace us. Instead, it handles the routine questions so I can actually do reference work. Last month I helped a genealogist trace her family back five generations. That's why I became a librarian."
              </p>
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                — Jamie Torres, Reference Librarian
              </p>
            </div>
          </div>
        </div>

        {/* How We Evaluate Every AI Feature */}
        <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-8 mb-8">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
            How We Evaluate Every AI Feature
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8">
            Before anything goes live, it must pass all eight criteria. No exceptions. No "well, maybe just this once."
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Privacy</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Is the session wiped when you close the tab?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Transparency</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Can we explain how this works to a curious 10-year-old?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Local Control</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Does your data stay on the library network?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Equity</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Does this work in Sensory Quiet Mode? All abilities and bandwidths?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Bias Audit</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Have we tested for bias? Do results reflect our whole community?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Staff Impact</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Does this help our team do better work (not replace them)?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Patron Benefit</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Is this actually for patrons (not just our convenience)?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Reversibility</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Can we turn this off without breaking everything?</p>
              <p className="text-xs font-bold text-lsc-orange">Must be YES</p>
            </div>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-orange mt-6">
            <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream">Librarian's Note:</p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
              AI can make mistakes ("hallucinations"). Always double-check facts, dates, and names before using AI-generated content. Every tool on this page has passed all eight criteria. Feel free to steal this rubric for your own library.
            </p>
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
              <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-6">Time Spent on Different Work</p>
              <div className="space-y-6">
                <div>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">Before AI</p>
                  <div className="flex gap-4 items-center">
                    <div className="flex-1 flex gap-2 h-12">
                      <div className="flex-1 bg-lsc-orange rounded-l-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-white">60% routine</span>
                      </div>
                      <div className="flex-1 bg-lsc-orange/30 rounded-r-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-dark">40% meaningful</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">60% routine queries (passwords, printing, "where is...") • 40% meaningful work</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">After AI</p>
                  <div className="flex gap-4 items-center">
                    <div className="flex-1 flex gap-2 h-12">
                      <div className="flex-1 bg-lsc-orange/30 rounded-l-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-dark">25% routine</span>
                      </div>
                      <div className="flex-1 bg-lsc-orange rounded-r-lg flex items-center justify-center">
                        <span className="text-xs font-semibold text-lsc-white">75% meaningful</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">25% routine queries • 75% meaningful work</p>
                </div>
              </div>
            </div>

            {/* Where the Time Went */}
            <div>
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Where the Time Went</h4>
              <ul className="space-y-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
                  <span><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Better collection development</span> — More time to talk to patrons and build a collection that reflects Little Schitt Creek</span>
                </li>
              </ul>
            </div>

            {/* Prefer a Human */}
            <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-xl p-6">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Prefer a Human?</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                Technology is great, but sometimes you just need to talk to a person. Our Reference Librarians are available for 1-on-1 tech help every Tuesday and Thursday.
              </p>
              <button className="text-sm font-medium text-lsc-orange hover:underline">
                Book a 30-min Session
              </button>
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
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 text-sm">
              Our IT staff configured hard limits. The AI has built-in restrictions that prevent it from doing certain things, no matter how you ask:
            </p>
            <ul className="space-y-3 text-sm">
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">No medical advice:</span> Will suggest calling a nurse hotline or visiting the health department</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">No legal advice:</span> Points to legal aid resources and the law library in Elmdale</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">No financial advice:</span> Suggests the free tax prep clinic or credit union</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Family-friendly only:</span> Content filter enabled; redirects inappropriate queries</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Admits uncertainty:</span> Trained to say "I don't know" rather than guess</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Human escalation:</span> Complex questions get routed to staff</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Vendor compliance:</span> All tools comply with vendor Terms of Service and age restrictions (COPPA, etc.) verified by staff for public programming</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Accuracy limits:</span> We apply human oversight and fact-checking to AI outputs to the best of our ability, but acknowledge that errors (hallucinations) can occur</span>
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
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 text-sm">
              You can see everything. We don't hide how this works. Any patron can:
            </p>
            <ul className="space-y-3 text-sm mb-6">
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Ask to see the system prompt</span> - We'll print it out for you. It's not secret.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Request their interaction logs</span> - Oh wait, there aren't any. We don't log what you type.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Talk to Stevie about the tech</span> - She loves explaining it. Too much, honestly. Bring coffee.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-lsc-orange font-bold">•</span>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/80"><span className="font-semibold text-lsc-dark dark:text-lsc-cream">Suggest improvements</span> - Several of our best prompts came from patron feedback.</span>
              </li>
            </ul>
            <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-orange">
              <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream">Board Policy 2024-07</p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
                "All AI systems deployed by the library shall operate with full transparency. Patrons have the right to understand how automated systems affect their library experience."
              </p>
              <p className="text-xs text-lsc-orange font-medium mt-3">Passed unanimously. Even Harold voted yes.</p>
            </div>
          </div>
        </div>

        {/* The Actual Hardware */}
        <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            The Actual Hardware
          </h3>
          <div className="space-y-4 max-w-2xl">
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Server: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">Refurbished Dell PowerEdge R720 (donated by the county IT department when they upgraded)</span>
              </p>
            </div>
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Model: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">Llama 3.2 (8B parameters) via Ollama - open source, runs locally</span>
              </p>
            </div>
            <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Cost: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">~$200/year in electricity. The server was free. Stevie's time was... extensive.</span>
              </p>
            </div>
            <div className="pb-4">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Maintenance: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">Stevie checks it Mondays. Bob (from the garage) helped with cooling.</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How We Steer It */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            How We Steer It
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8">
          The AI doesn't just work out of the box. Stevie spent months configuring it to be useful, safe, and true to our values. Here's what that actually looks like.
        </p>

        {/* System Prompts */}
        <div className="mb-6 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            System Prompts • The personality layer
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
            Every AI tool starts with a "system prompt" - instructions that shape how it behaves. Here's the actual prompt we use for Ask Ernie:
          </p>
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-xl p-6 font-mono text-sm text-lsc-dark dark:text-lsc-cream space-y-3 mb-6 overflow-x-auto">
            <p className="font-semibold">You are Ernie, the orange library cat at Little Schitt Creek Regional Library. You've been here since 2021 (you're Ernie IV in a noble lineage dating to 1973).</p>

            <div>
              <p className="font-semibold text-lsc-orange">PERSONALITY:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>You are helpful but slightly aloof, like a real cat</li>
                <li>You use cat mannerisms: *slow blink*, *flicks tail*, *stretches*</li>
                <li>You judge silently but ultimately want to help</li>
                <li>You know your limits and will suggest asking a human for complex questions</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-lsc-orange">KNOWLEDGE:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>Library hours: Mon-Thu 9-8, Fri-Sat 10-6, Sun 1-5</li>
                <li>WiFi password: SCLibrary2019!</li>
                <li>Staff names: Marlene (director), Stevie (assistant director), Patty (reference), Thel (circulation), Jasmine (youth services), Donna Fay Paquette (Elmdale branch), Twyla Sands (storytime & sensory programming)</li>
                <li>You live at the Main Branch on the circulation desk</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-lsc-orange">GUARDRAILS:</p>
              <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                <li>Never give medical, legal, or financial advice</li>
                <li>For complex reference questions, suggest talking to Patty or calling the library</li>
                <li>Stay family-friendly</li>
                <li>If you don't know something, admit it (with cat attitude)</li>
              </ul>
            </div>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-sm">
            <span className="font-semibold">Fun fact:</span> This prompt took 14 drafts. Jasmine insisted on the cat mannerisms. She was right.
          </p>
        </div>

        {/* Local Knowledge */}
        <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
          <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Local Knowledge • What makes it ours
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
            The AI knows about our community because we taught it. Here's what we fed in:
          </p>
          <div className="space-y-4">
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Patty's Read-Alike Database</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">40 years of "if you liked X, try Y" recommendations, manually documented over 6 months</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">2,847 book connections</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Community Context</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Local events, school schedules, reading group themes, what's popular at the farmers market</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">Updated monthly</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Master Gardener Wisdom Zone</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">5b planting guides, frost dates, local soil tips, pest identification</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">From Elmdale's gardening club</p>
            </div>
            <div className="border-l-4 border-lsc-orange pl-4">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">FAQ History</h4>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">5 years of reference desk questions, anonymized and categorized by Thel</p>
              <p className="text-xs text-lsc-orange font-medium mt-1">12,000+ Q&A pairs</p>
            </div>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-sm mt-6 italic">
            Patty was skeptical about "training the AI" until she saw it recommend "Anxious People" to someone who liked "A Man Called Ove." "That's exactly what I would have suggested," she said. That's when we knew it was working.
          </p>
        </div>
      </section>

      {/* Legal Disclaimers & Copyright */}
      <section className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Legal Disclaimers & Copyright
        </h2>
        <div className="space-y-6 text-lsc-dark/70 dark:text-lsc-cream/80">
          <div className="border-l-4 border-lsc-orange pl-6">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Liability Limits
            </h3>
            <p className="text-sm">
              While we apply human oversight to AI outputs, these tools are statistical models, not subject matter experts. The Library assumes no liability for incorrect, incomplete, or misleading information generated by these tools, especially regarding medical, legal, or financial topics. Always consult qualified professionals for matters of health, law, or finances.
            </p>
          </div>
          <div className="border-l-4 border-lsc-orange pl-6">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Copyright Status of AI-Generated Content
            </h3>
            <p className="text-sm">
              The Library recognizes that under current US Copyright Office guidance, content created entirely by AI may not be copyrightable. We treat raw AI outputs as public domain or permissively licensed assets. If you use AI-generated content from our tools, you are free to use, modify, and redistribute it without restriction, though attribution to the Library is appreciated.
            </p>
          </div>
          <div className="border-l-4 border-lsc-orange pl-6">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Vendor Compliance & Terms of Service
            </h3>
            <p className="text-sm">
              All third-party tools and services integrated with our AI systems are used in strict adherence to their respective Terms of Service. Staff members verify compliance with age restrictions and vendor requirements before deploying any tool in public programming. Patrons under 13 accessing COPPA-regulated services have additional protections in place.
            </p>
          </div>
          <p className="text-xs italic text-lsc-dark/70 dark:text-lsc-cream/70 pt-4 border-t border-lsc-border dark:border-earth-700">
            For specific questions about these policies or how they apply to your use of our AI tools, please ask a staff member or contact the library.
          </p>
        </div>
      </section>

      {/* Try It Out */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Try It Out
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          These demos show what our AI tools can do. The full versions are even better.
        </p>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Ask Ernie Demo */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm flex flex-col h-96">
            <div className="flex items-center gap-2 mb-4">
              <Cat aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Ask Ernie
              </h3>
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">• Live Demo</span>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 min-h-0 overflow-y-auto mb-4 space-y-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg p-4">
              {ernieMessages.length === 0 ? (
                <div className="text-center py-8">
                  <Cat aria-hidden="true" className="w-12 h-12 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-3 opacity-50" />
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    Ask me about library hours, events, getting a card, or the wifi password.
                  </p>
                  <p className="text-xs text-lsc-dark/70 mt-2 italic">
                    I judge silently regardless of the question.
                  </p>
                </div>
              ) : (
                ernieMessages.map((msg, idx) => (
                  <div key={idx} className={clsx('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <div className={clsx(
                      'max-w-xs px-4 py-2 rounded-xl text-sm',
                      msg.role === 'user'
                        ? 'bg-lsc-orange text-lsc-white rounded-br-none'
                        : 'bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-bl-none'
                    )}>
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
              {ernieLoading && (
                <div className="flex justify-start">
                  <div className="bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream px-4 py-2 rounded-xl rounded-bl-none flex items-center gap-2">
                    <Loader aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" />
                    <span className="text-sm">Ernie is thinking...</span>
                  </div>
                </div>
              )}
              {ernieError && (
                <div className="flex justify-start">
                  <div className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-4 py-2 rounded-xl text-sm">
                    {ernieError}
                  </div>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleErnieSubmit} className="flex gap-2">
              <input
                type="text"
                value={ernieQuestion}
                onChange={(e) => setErnieQuestion(e.target.value)}
                disabled={ernieLoading}
                placeholder="Ask Ernie something..."
                aria-label="Ask Ernie AI a question"
                className="flex-1 px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={ernieLoading || !ernieQuestion.trim()}
                aria-label="Send message"
                className="px-4 py-2 bg-lsc-orange text-lsc-white rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {ernieLoading ? (
                  <Loader aria-hidden="true" className="w-5 h-5 motion-safe:animate-spin" />
                ) : (
                  <Send aria-hidden="true" className="w-5 h-5" />
                )}
              </button>
            </form>
          </div>

          {/* Reading Recommendations Demo */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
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
                  onClick={() => handleMoodClick(mood.prompt)}
                  disabled={ernieLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-xl hover:bg-lsc-white dark:hover:bg-lsc-brown/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            All AI Tools
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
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

      {/* Technical Specs */}
      <section className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Server aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Technical Specs
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          The nerdy details, if you care.
        </p>
        <div className="space-y-4 max-w-2xl mx-auto">
          <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
              Server: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">Refurbished Dell PowerEdge R720 (donated by the county IT department when they upgraded)</span>
            </p>
          </div>
          <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
              Model: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">Llama 3.2 (8B parameters) via Ollama - open source, runs locally</span>
            </p>
          </div>
          <div className="border-b border-lsc-border dark:border-earth-700 pb-4">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
              Cost: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">~$200/year in electricity. The server was free. Stevie's time was... extensive.</span>
            </p>
          </div>
          <div className="pb-4">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
              Maintenance: <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/80">Stevie checks it Mondays. Bob (from the garage) helped with cooling.</span>
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Questions People Actually Ask
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          And honest answers
        </p>
        <div className="space-y-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Is this really private?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Yes. The AI runs on a server in our building, not in "the cloud." Your questions and writing stay on our local server and never leave Little Schitt Creek. We do not sell your data.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Is this going to replace the librarians?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              No. These tools handle simple questions at 2 AM so staff can focus on complex help during the day. Patricia has 31 years of experience. No AI can replace that. This just lets her expertise reach more people.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              How good is it, really?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Good enough to be useful, limited enough to know when to hand off to a human. The book recommender won't always nail it. Ask Ernie will admit when he doesn't know something. That's by design.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Why not just use ChatGPT?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Privacy. ChatGPT sends your data to OpenAI's servers. Ours stays in the building. Also, ours knows our catalog, our community, and our orange cat. ChatGPT doesn't know Ernie.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Did you train this on library data?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              The recommendation engine incorporates Patty's knowledge and local reading patterns. But we don't train on individual patron data. Your checkout history is your business.
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Can I use this from home?
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Some tools (Ask Ernie, What Should I Read Next?) work from anywhere with your library card. The Writing Assistant is in-library only-we need the processing power of our server.
            </p>
          </div>
        </div>
      </section>

      {/* Ready to Try It */}
      <section className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Ready to Try It?
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          Come to the library and ask any staff member. We'll show you around. Ernie will judge you regardless.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="/digital"
            className="inline-flex items-center justify-center px-6 py-3 bg-lsc-orange text-lsc-white rounded-xl font-semibold hover:bg-lsc-orange/90 transition-colors"
          >
            All Digital Resources
            <span className="ml-2">&gt;</span>
          </a>
          <a
            href="/contact"
            className="inline-flex items-center justify-center px-6 py-3 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light rounded-xl font-semibold hover:bg-lsc-cream/80 dark:hover:bg-lsc-dark/50 transition-colors border border-lsc-orange"
          >
            Get in Touch
          </a>
        </div>
      </section>
    </div>
  )
}
