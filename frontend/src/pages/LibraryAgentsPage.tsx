import { useState, useRef, useEffect, useCallback } from 'react'
import {
  Send, Loader, ThumbsUp, ThumbsDown,
  MessageCircle, Search, BookOpen, Star, Sparkles, X,
  Building2, Cpu, Heart, Gamepad2, ArrowLeftRight, MapPin,
  Shield, Users, ChevronDown,
} from 'lucide-react'
import { clsx, safeInitial } from '@/utils/helpers'
import {
  getAgents,
  chatWithAgent,
  submitAgentFeedback,
  searchKnowledgeBase,
} from '../api/library-agents-api'
import type {
  LibraryAgent,
  KnowledgeBaseEntry,
} from '../api/library-agents-api'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

// ==================== Types ====================

interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  conversationId?: number
  suggestedFollowups?: string[]
  feedbackGiven?: 'helpful' | 'not-helpful'
}

interface LibraryZone {
  id: string
  name: string
  icon: React.ElementType
  description: string
  colors: {
    accent: string
    bg: string
    iconBg: string
    iconText: string
    text: string
  }
  gridClass: string
  matchAgent: (agent: LibraryAgent) => boolean
}

// ==================== Zone Definitions ====================
// Each zone maps to a physical area of the library.
// Agents are matched to zones by their role/department.

const LIBRARY_ZONES: LibraryZone[] = [
  {
    id: 'directors-office',
    name: "Director's Office",
    icon: Building2,
    description: 'Leadership, strategy & community partnerships',
    colors: {
      accent: 'border-amber-500 dark:border-amber-400',
      bg: 'bg-amber-50/50 dark:bg-amber-900/10',
      iconBg: 'bg-amber-100 dark:bg-amber-900/30',
      iconText: 'text-amber-600 dark:text-amber-400',
      text: 'text-amber-700 dark:text-amber-300',
    },
    gridClass: '',
    matchAgent: (a) => {
      const r = a.role.toLowerCase()
      return r.includes('director') && !r.includes('assistant') && !r.includes('branch')
    },
  },
  {
    id: 'tech-hub',
    name: 'Tech Hub & Makerspace',
    icon: Cpu,
    description: '3D printing, digital tools & innovation',
    colors: {
      accent: 'border-brand-accent/50 dark:border-earth-400',
      bg: 'bg-earth-50/50 dark:bg-earth-800/10',
      iconBg: 'bg-earth-100 dark:bg-earth-800/30',
      iconText: 'text-brand-accent dark:text-brand-accent-light',
      text: 'text-brand-accent dark:text-brand-accent-light',
    },
    gridClass: 'md:col-span-2',
    matchAgent: (a) => a.department === 'Technology',
  },
  {
    id: 'reference-desk',
    name: 'Reference Desk',
    icon: BookOpen,
    description: 'Research, local history & genealogy',
    colors: {
      accent: 'border-brand-accent',
      bg: 'bg-brand-cream/50 dark:bg-brand-surface/10',
      iconBg: 'bg-brand-accent/10 dark:bg-brand-accent/20',
      iconText: 'text-brand-accent dark:text-brand-accent-light',
      text: 'text-brand-accent dark:text-brand-accent-light',
    },
    gridClass: '',
    matchAgent: (a) => a.department === 'Adult Services' || a.role.toLowerCase().includes('reference'),
  },
  {
    id: 'childrens-room',
    name: "Children's Room",
    icon: Heart,
    description: 'Story time, reading programs & bilingual fun',
    colors: {
      accent: 'border-pink-500 dark:border-pink-400',
      bg: 'bg-pink-50/50 dark:bg-pink-900/10',
      iconBg: 'bg-pink-100 dark:bg-pink-900/30',
      iconText: 'text-pink-600 dark:text-pink-400',
      text: 'text-pink-700 dark:text-pink-300',
    },
    gridClass: '',
    matchAgent: (a) => a.role.toLowerCase().includes('children'),
  },
  {
    id: 'youth-lounge',
    name: 'Youth Lounge',
    icon: Gamepad2,
    description: 'Teen programs, book clubs & gaming',
    colors: {
      accent: 'border-purple-500 dark:border-purple-400',
      bg: 'bg-purple-50/50 dark:bg-purple-900/10',
      iconBg: 'bg-purple-100 dark:bg-purple-900/30',
      iconText: 'text-purple-600 dark:text-purple-400',
      text: 'text-purple-700 dark:text-purple-300',
    },
    gridClass: '',
    matchAgent: (a) => {
      const r = a.role.toLowerCase()
      return r.includes('youth') || r.includes('teen')
    },
  },
  {
    id: 'circulation',
    name: 'Circulation Desk',
    icon: ArrowLeftRight,
    description: 'Checkouts, holds, accounts & library cards',
    colors: {
      accent: 'border-rose-500 dark:border-rose-400',
      bg: 'bg-rose-50/50 dark:bg-rose-900/10',
      iconBg: 'bg-rose-100 dark:bg-rose-900/30',
      iconText: 'text-rose-600 dark:text-rose-400',
      text: 'text-rose-700 dark:text-rose-300',
    },
    gridClass: '',
    matchAgent: (a) => a.department === 'Circulation',
  },
  {
    id: 'elmdale',
    name: 'Elmdale Branch',
    icon: MapPin,
    description: 'Our community branch — small but mighty',
    colors: {
      accent: 'border-green-500 dark:border-green-400',
      bg: 'bg-green-50/50 dark:bg-green-900/10',
      iconBg: 'bg-green-100 dark:bg-green-900/30',
      iconText: 'text-green-600 dark:text-green-400',
      text: 'text-green-700 dark:text-green-300',
    },
    gridClass: 'md:col-span-2',
    matchAgent: (a) => a.role.toLowerCase().includes('branch'),
  },
]

// ==================== Helpers ====================

function assignAgentsToZones(agents: LibraryAgent[]): Map<string, LibraryAgent[]> {
  const map = new Map<string, LibraryAgent[]>()
  const assigned = new Set<number>()
  for (const z of LIBRARY_ZONES) map.set(z.id, [])

  for (const agent of agents) {
    for (const zone of LIBRARY_ZONES) {
      if (zone.matchAgent(agent)) {
        map.get(zone.id)!.push(agent)
        assigned.add(agent.id)
        break
      }
    }
  }

  // Catch-all for agents that don't match any zone
  const unassigned = agents.filter(a => !assigned.has(a.id))
  if (unassigned.length > 0) {
    // Add them to the first zone that has space, or Reference Desk as default
    const fallback = map.get('reference-desk')!
    fallback.push(...unassigned)
  }

  return map
}

function getAvatarStyles(agent: LibraryAgent): { bg: string; text: string } {
  const colorMap: Record<string, { bg: string; text: string }> = {
    blue: { bg: 'bg-earth-100 dark:bg-earth-800/30', text: 'text-brand-accent dark:text-brand-accent-light' },
    green: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300' },
    purple: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-300' },
    orange: { bg: 'bg-brand-cream dark:bg-brand-surface', text: 'text-brand-accent dark:text-brand-accent-light' },
    red: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300' },
    teal: { bg: 'bg-teal-100 dark:bg-teal-900/30', text: 'text-teal-700 dark:text-teal-300' },
    indigo: { bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-700 dark:text-indigo-300' },
    pink: { bg: 'bg-pink-100 dark:bg-pink-900/30', text: 'text-pink-700 dark:text-pink-300' },
    rose: { bg: 'bg-rose-100 dark:bg-rose-900/30', text: 'text-rose-700 dark:text-rose-300' },
    sky: { bg: 'bg-sky-100 dark:bg-sky-900/30', text: 'text-sky-700 dark:text-sky-300' },
    amber: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
    lsc: { bg: 'bg-brand-cream dark:bg-brand-surface', text: 'text-brand-accent dark:text-brand-accent-light' },
  }
  // Extract base color name from e.g. "bg-earth-500" -> "blue"
  const raw = agent.avatar_color?.replace(/^bg-/, '').replace(/-\d+$/, '') || 'orange'
  return colorMap[raw] || colorMap['orange']
}

// ==================== Avatar ====================

function AgentAvatar({ agent, size = 'md' }: { agent: LibraryAgent; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const styles = getAvatarStyles(agent)
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-12 h-12 text-lg',
    lg: 'w-16 h-16 text-2xl',
    xl: 'w-20 h-20 text-3xl',
  }
  return (
    <div className={clsx(
      'rounded-full flex items-center justify-center flex-shrink-0 font-bold',
      styles.bg, styles.text, sizeClasses[size]
    )}>
      {agent.emoji || agent.initials || safeInitial(agent.name)}
    </div>
  )
}

// ==================== Zone Card ====================

function ZoneCard({
  zone,
  agents,
  isSelected,
  onSelect,
}: {
  zone: LibraryZone
  agents: LibraryAgent[]
  isSelected: boolean
  onSelect: () => void
}) {
  const Icon = zone.icon
  if (agents.length === 0) return null

  return (
    <button
      onClick={onSelect}
      className={clsx(
        'group w-full text-left rounded-2xl border-2 transition-all duration-200 p-5',
        zone.gridClass,
        isSelected
          ? clsx(zone.colors.accent, zone.colors.bg, 'shadow-soft-lg')
          : 'border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 hover:shadow-soft-md hover:-translate-y-0.5'
      )}
      aria-pressed={isSelected}
      aria-label={`${zone.name} — ${agents.map(a => a.name).join(', ')}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', zone.colors.iconBg)}>
          <Icon className={clsx('w-5 h-5', zone.colors.iconText)} aria-hidden="true" />
        </div>
        <ChevronDown
          className={clsx(
            'w-4 h-4 transition-transform duration-200',
            isSelected ? 'rotate-180 text-brand-accent' : 'text-earth-400 dark:text-earth-500'
          )}
          aria-hidden="true"
        />
      </div>

      <h3 className="font-bold text-earth-700 dark:text-brand-cream mb-1">
        {zone.name}
      </h3>
      <p className="text-sm text-earth-500 dark:text-earth-400 mb-4">
        {zone.description}
      </p>

      <div className="flex items-center gap-2">
        <div className="flex -space-x-2">
          {agents.map(agent => (
            <div key={agent.id} className="ring-2 ring-brand-white dark:ring-earth-800 rounded-full">
              <AgentAvatar agent={agent} size="sm" />
            </div>
          ))}
        </div>
        <div className="flex flex-col ml-1">
          {agents.map(a => (
            <span key={a.id} className="text-xs text-earth-600 dark:text-earth-300 font-medium leading-tight">
              {a.name}
            </span>
          ))}
        </div>
      </div>
    </button>
  )
}

// ==================== Agent Detail Panel ====================
// Expands below the zone grid when a zone is selected.

function AgentDetailPanel({
  agents,
  zone,
  onStartChat,
}: {
  agents: LibraryAgent[]
  zone: LibraryZone
  onStartChat: (agent: LibraryAgent) => void
}) {
  return (
    <div className={clsx(
      'rounded-2xl border-2 p-6 motion-safe:animate-scale-in',
      zone.colors.accent, zone.colors.bg
    )}>
      <div className={clsx('text-xs font-semibold uppercase tracking-wider mb-4', zone.colors.text)}>
        {zone.name}
      </div>
      <div className={clsx('grid gap-6', agents.length > 1 ? 'md:grid-cols-2' : 'grid-cols-1')}>
        {agents.map(agent => (
          <div
            key={agent.id}
            className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700 shadow-soft-sm"
          >
            <div className="flex items-start gap-4 mb-4">
              <AgentAvatar agent={agent} size="lg" />
              <div className="flex-1 min-w-0">
                <h4 className="text-lg font-bold text-earth-700 dark:text-brand-cream">
                  {agent.name}
                </h4>
                <p className={clsx('text-sm font-medium', zone.colors.text)}>
                  {agent.role}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className={clsx(
                    'text-xs px-2 py-0.5 rounded-full font-medium capitalize',
                    zone.colors.iconBg, zone.colors.iconText
                  )}>
                    {agent.personality}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300">
                    {agent.department}
                  </span>
                </div>
              </div>
            </div>

            {/* Greeting quote */}
            <div className="bg-earth-50 dark:bg-earth-900/50 rounded-lg p-3 mb-4 border border-earth-100 dark:border-earth-700">
              <p className="text-sm text-earth-600 dark:text-earth-300 italic leading-relaxed">
                &ldquo;{agent.greeting_message || agent.bio}&rdquo;
              </p>
            </div>

            {/* Can help with */}
            {agent.can_help_with.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-earth-500 dark:text-earth-400 uppercase tracking-wider mb-2">
                  Can help with
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {agent.can_help_with.map(item => (
                    <span
                      key={item}
                      className="text-xs px-2 py-1 rounded-lg bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => onStartChat(agent)}
              className="w-full py-3 rounded-xl font-semibold text-white transition-all bg-brand-accent hover:bg-brand-accent/90 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              Chat with {agent.name}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ==================== Chat Modal ====================
// Full-screen overlay for conversations.

function ChatModal({
  agent,
  token,
  onClose,
}: {
  agent: LibraryAgent
  token: string | null
  onClose: () => void
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-earth-900/60 dark:bg-black/70 backdrop-blur-sm motion-safe:animate-backdrop-fade"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Modal container */}
      <div className="relative w-full max-w-2xl h-[min(85vh,700px)] bg-brand-white dark:bg-earth-800 rounded-2xl shadow-soft-xl overflow-hidden motion-safe:animate-scale-in flex flex-col">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 p-2 rounded-full bg-earth-100/80 dark:bg-earth-700/80 text-earth-600 dark:text-earth-300 hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
          aria-label="Close chat"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
        <ChatInterface agent={agent} token={token} />
      </div>
    </div>
  )
}

// ==================== Chat Interface ====================

function ChatInterface({ agent, token }: { agent: LibraryAgent; token: string | null }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const greeting = agent.greeting_message ||
      `Hi! I'm ${agent.name}, ${agent.role}. ${agent.bio} How can I help you today?`
    setMessages([{ role: 'agent', content: greeting, timestamp: new Date() }])
    setSessionId(undefined)
  }, [agent.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return

    setMessages(prev => [...prev, { role: 'user', content: text, timestamp: new Date() }])
    setInput('')
    setIsLoading(true)
    setError(null)

    try {
      const response = await chatWithAgent(agent.id, text, sessionId, undefined, token || undefined)
      setSessionId(response.session_id)
      setMessages(prev => [...prev, {
        role: 'agent',
        content: response.response,
        timestamp: new Date(),
        conversationId: (response as Record<string, unknown>).conversation_id as number | undefined,
        suggestedFollowups: response.suggested_followups || undefined,
      }])
    } catch {
      setError('Unable to get a response right now. Please try again.')
      setMessages(prev => prev.slice(0, -1))
    } finally {
      setIsLoading(false)
    }
  }

  const handleFeedback = async (msgIndex: number, helpful: boolean) => {
    const msg = messages[msgIndex]
    if (!msg.conversationId || msg.feedbackGiven) return
    try {
      await submitAgentFeedback(msg.conversationId, helpful)
      setMessages(prev => prev.map((m, i) =>
        i === msgIndex ? { ...m, feedbackGiven: helpful ? 'helpful' : 'not-helpful' } : m
      ))
    } catch { /* feedback is nice-to-have */ }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendMessage(input)
  }

  const avatarStyles = getAvatarStyles(agent)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-brand-border dark:border-earth-700 flex items-center gap-3 bg-brand-white dark:bg-earth-800">
        <AgentAvatar agent={agent} size="md" />
        <div>
          <p className="font-bold text-earth-700 dark:text-brand-cream">{agent.name}</p>
          <p className="text-sm text-brand-accent dark:text-brand-accent-light">{agent.role}</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 mr-8">
          <span className="w-2 h-2 rounded-full bg-green-500" aria-hidden="true" />
          <span className="text-xs text-earth-500 dark:text-earth-400">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-earth-50/50 dark:bg-earth-900/30"
        role="log"
        aria-label={`Conversation with ${agent.name}`}
        aria-live="polite"
      >
        {messages.map((msg, idx) => (
          <div key={idx} className={clsx('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
            {msg.role === 'agent' && (
              <div className={clsx(
                'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold mt-0.5',
                avatarStyles.bg, avatarStyles.text
              )}>
                {agent.emoji || agent.initials || safeInitial(agent.name)}
              </div>
            )}
            <div className={clsx('max-w-[80%] flex flex-col gap-1', msg.role === 'user' ? 'items-end' : 'items-start')}>
              <div className={clsx(
                'px-4 py-3 rounded-2xl text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-brand-accent text-white rounded-br-sm'
                  : 'bg-brand-white dark:bg-earth-800 text-earth-700 dark:text-brand-cream rounded-bl-sm shadow-soft-sm'
              )}>
                {msg.content}
              </div>
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs text-earth-400 dark:text-earth-500">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {msg.role === 'agent' && msg.conversationId && !msg.feedbackGiven && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => void handleFeedback(idx, true)}
                      className="text-earth-300 hover:text-green-600 transition-colors p-0.5"
                      aria-label={'Mark response as helpful'}
                      title="Helpful"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => void handleFeedback(idx, false)}
                      className="text-earth-300 hover:text-red-600 transition-colors p-0.5"
                      aria-label={'Mark response as not helpful'}
                      title="Not helpful"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
                {msg.feedbackGiven && (
                  <span className={clsx(
                    'text-xs font-medium',
                    msg.feedbackGiven === 'helpful' ? 'text-green-600' : 'text-earth-500'
                  )}>
                    {msg.feedbackGiven === 'helpful' ? 'Thanks!' : 'Noted'}
                  </span>
                )}
              </div>
              {/* Suggested follow-ups */}
              {msg.role === 'agent' && msg.suggestedFollowups && msg.suggestedFollowups.length > 0 && idx === messages.length - 1 && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {msg.suggestedFollowups.map((fu, i) => (
                    <button
                      key={i}
                      onClick={() => void sendMessage(fu)}
                      className="text-xs px-3 py-1.5 rounded-full border border-brand-border dark:border-earth-700 text-earth-600 dark:text-earth-300 hover:border-brand-accent hover:text-brand-accent transition-colors bg-brand-white dark:bg-earth-800"
                    >
                      {fu}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className={clsx(
              'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold',
              avatarStyles.bg, avatarStyles.text
            )}>
              {agent.emoji || agent.initials || safeInitial(agent.name)}
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-2xl rounded-bl-sm px-4 py-3 shadow-soft-sm flex items-center gap-2">
              <Loader className="w-4 h-4 text-brand-accent motion-safe:animate-spin" aria-hidden="true" />
              <span className="text-sm text-earth-500 dark:text-earth-400">
                {agent.name} is typing...
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-center">
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-2 rounded-xl border border-red-200 dark:border-red-800">
              {error}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 flex gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder={`Ask ${agent.name} something...`}
          aria-label={`Message to ${agent.name}`}
          className="flex-1 px-4 py-2.5 rounded-xl border border-brand-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50 text-earth-700 dark:text-brand-cream placeholder-earth-400 focus:outline-none focus:border-brand-accent disabled:opacity-50 text-sm"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
          className="px-4 py-2.5 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? (
            <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </form>
    </div>
  )
}

// ==================== Knowledge Base ====================

function KnowledgeBaseSection() {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<KnowledgeBaseEntry[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || query.length < 2) return
    setIsSearching(true)
    setError(null)
    setHasSearched(true)
    try {
      const data = await searchKnowledgeBase(query, { limit: 6 })
      setResults(data)
    } catch {
      setError('Search failed. Please try again.')
      setResults([])
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <section className="bg-brand-white dark:bg-earth-800 rounded-2xl border border-brand-border dark:border-earth-700 p-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-brand-accent/10 dark:bg-brand-accent/20 flex items-center justify-center">
          <Search className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-bold text-earth-700 dark:text-brand-cream">Quick Answers</h2>
          <p className="text-sm text-earth-500 dark:text-earth-400">
            Search our knowledge base for instant answers
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 mt-4 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('libraryAgents.searchHoursEventsServices')}
          aria-label="Search knowledge base"
          className="flex-1 px-4 py-2.5 rounded-xl border border-brand-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50 text-sm text-earth-700 dark:text-brand-cream placeholder-earth-400 focus:outline-none focus:border-brand-accent"
        />
        <button
          type="submit"
          disabled={isSearching || query.length < 2}
          aria-label="Search"
          className="px-4 py-2.5 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSearching ? (
            <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Search className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </form>

      {error && <p className="text-sm text-red-600 dark:text-red-400 mb-3">{error}</p>}

      {hasSearched && results.length === 0 && !isSearching && !error && (
        <p className="text-sm text-earth-500 dark:text-earth-400 text-center py-4">
          No results found. Try a different search or ask an agent directly.
        </p>
      )}

      {results.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-3">
          {results.map((entry) => (
            <div
              key={entry.id}
              className="border border-brand-border dark:border-earth-700 rounded-xl p-4 hover:border-brand-accent/50 transition-colors"
            >
              <div className="flex items-start gap-2">
                {entry.is_frequently_asked && (
                  <Star className="w-3.5 h-3.5 text-brand-accent flex-shrink-0 mt-0.5" aria-label="Frequently asked" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-earth-700 dark:text-brand-cream">
                    {entry.question}
                  </p>
                  <p className="text-sm text-earth-500 dark:text-earth-400 mt-1 line-clamp-3">
                    {entry.answer}
                  </p>
                  <span className="inline-block text-xs px-1.5 py-0.5 rounded bg-earth-100 dark:bg-earth-700 text-earth-500 dark:text-earth-400 mt-2">
                    {entry.category}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

// ==================== Main Page ====================

export default function LibraryAgentsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { token } = useAuth()
  const [agents, setAgents] = useState<LibraryAgent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null)
  const [chatAgent, setChatAgent] = useState<LibraryAgent | null>(null)
  const [spotlightIndex, setSpotlightIndex] = useState(0)
  const detailRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getAgents(token || undefined)
        setAgents(data.filter(a => a.is_active))
      } catch {
        setLoadError('Unable to load agents. Please refresh and try again.')
      } finally {
        setIsLoading(false)
      }
    }
    void load()
  }, [token])

  // Rotate spotlight every 8 seconds
  useEffect(() => {
    if (agents.length === 0) return
    const interval = setInterval(() => {
      setSpotlightIndex(i => (i + 1) % agents.length)
    }, 8000)
    return () => clearInterval(interval)
  }, [agents.length])

  const zoneMap = assignAgentsToZones(agents)

  const handleZoneClick = (zoneId: string) => {
    setSelectedZoneId(prev => prev === zoneId ? null : zoneId)
    setTimeout(() => {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 100)
  }

  const handleStartChat = useCallback((agent: LibraryAgent) => {
    setChatAgent(agent)
  }, [])

  const selectedZone = LIBRARY_ZONES.find(z => z.id === selectedZoneId)
  const selectedAgents = selectedZoneId ? zoneMap.get(selectedZoneId) || [] : []
  const spotlightAgent = agents[spotlightIndex] || null
  const departments = new Set(agents.map(a => a.department))

  return (
    <>
      <div className="space-y-10">

        {/* ===== HERO ===== */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-earth-700 via-brand-surface to-earth-800 dark:from-earth-900 dark:via-earth-800 dark:to-earth-950 px-6 py-12 md:px-12 md:py-16">
          {/* Subtle dot pattern */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
            aria-hidden="true"
          />

          <div className="relative max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-accent/20 text-brand-accent-light text-xs font-semibold mb-6 motion-safe:animate-fade-in">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              AI-Powered Library Assistants
            </div>

            <h1 className="text-3xl md:text-5xl font-bold text-brand-cream mb-4 leading-tight motion-safe:animate-fade-in">
              Your Library Team,{' '}
              <span className="text-brand-accent-light">Always Here</span>
            </h1>

            <p className="text-lg text-earth-300 dark:text-earth-400 mb-8 max-w-2xl mx-auto leading-relaxed motion-safe:animate-fade-in">
              Real personalities. Real expertise. Chat with AI versions of our staff &mdash;
              each one crafted from the people who make {libraryConfig.city} special.
            </p>

            {/* Stats */}
            {!isLoading && agents.length > 0 && (
              <div className="flex items-center justify-center gap-6 md:gap-10 text-earth-300 motion-safe:animate-fade-in">
                <div className="text-center">
                  <p className="text-2xl font-bold text-brand-cream">{agents.length}</p>
                  <p className="text-xs uppercase tracking-wider">Specialists</p>
                </div>
                <div className="w-px h-8 bg-earth-600" aria-hidden="true" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-brand-cream">{departments.size}</p>
                  <p className="text-xs uppercase tracking-wider">Departments</p>
                </div>
                <div className="w-px h-8 bg-earth-600" aria-hidden="true" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-brand-cream">24/7</p>
                  <p className="text-xs uppercase tracking-wider">Available</p>
                </div>
              </div>
            )}
          </div>

          {/* Privacy badge */}
          <div className="relative mt-8 flex justify-center motion-safe:animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-earth-600/50 dark:bg-earth-700/50 border border-earth-500/30 text-earth-300 text-xs">
              <Shield className="w-3.5 h-3.5 text-green-400" aria-hidden="true" />
              Runs on our servers &middot; Conversations stay private &middot; No third-party tracking
            </div>
          </div>
        </section>

        {/* ===== AGENT SPOTLIGHT ===== */}
        {spotlightAgent && !isLoading && (
          <section className="motion-safe:animate-fade-in">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-brand-accent" aria-hidden="true" />
              <h2 className="font-bold text-earth-700 dark:text-brand-cream text-sm uppercase tracking-wider">
                Meet a Team Member
              </h2>
            </div>

            <div className="bg-brand-white dark:bg-earth-800 rounded-2xl border border-brand-border dark:border-earth-700 p-6 md:p-8 shadow-soft-sm">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="flex items-center gap-4 flex-shrink-0">
                  <AgentAvatar agent={spotlightAgent} size="xl" />
                  {/* Mobile-only name under avatar */}
                  <div className="md:hidden">
                    <h3 className="text-xl font-bold text-earth-700 dark:text-brand-cream">
                      {spotlightAgent.name}
                    </h3>
                    <p className="text-sm text-brand-accent dark:text-brand-accent-light font-medium">
                      {spotlightAgent.role}
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  {/* Desktop name */}
                  <div className="hidden md:block mb-2">
                    <h3 className="text-xl font-bold text-earth-700 dark:text-brand-cream">
                      {spotlightAgent.name}
                    </h3>
                    <p className="text-sm text-brand-accent dark:text-brand-accent-light font-medium">
                      {spotlightAgent.role}
                    </p>
                  </div>

                  <p className="text-earth-600 dark:text-earth-300 leading-relaxed mb-4">
                    {spotlightAgent.bio}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {spotlightAgent.specialties.map(s => (
                      <span
                        key={s}
                        className="text-xs px-2 py-1 rounded-lg bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => handleStartChat(spotlightAgent)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-accent text-white rounded-xl font-semibold hover:bg-brand-accent/90 active:scale-[0.98] transition-all"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    Chat with {spotlightAgent.name}
                  </button>
                </div>

                {/* Spotlight navigation dots */}
                <div className="flex md:flex-col gap-2 flex-shrink-0 self-center">
                  {agents.map((a, i) => (
                    <button
                      key={a.id}
                      onClick={() => setSpotlightIndex(i)}
                      className={clsx(
                        'w-2.5 h-2.5 rounded-full transition-all',
                        i === spotlightIndex
                          ? 'bg-brand-accent scale-125'
                          : 'bg-earth-200 dark:bg-earth-600 hover:bg-earth-300'
                      )}
                      aria-label={`Show ${a.name}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ===== EXPLORE THE LIBRARY ===== */}
        <section>
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-5 h-5 text-brand-accent" aria-hidden="true" />
            <h2 className="text-2xl font-bold text-earth-700 dark:text-brand-cream">
              Explore the Library
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-400 mb-6 max-w-2xl">
            Click on any area to meet the staff and start a conversation.
          </p>

          {/* Loading skeletons */}
          {isLoading && (
            <div className="grid md:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div
                  key={i}
                  className={clsx(
                    'h-48 bg-earth-100 dark:bg-earth-800 rounded-2xl motion-safe:animate-pulse',
                    (i === 2 || i === 6) && 'md:col-span-2'
                  )}
                  aria-hidden="true"
                />
              ))}
            </div>
          )}

          {loadError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-5 text-sm text-red-600 dark:text-red-400">
              {loadError}
            </div>
          )}

          {!isLoading && !loadError && (
            <div className="grid md:grid-cols-3 gap-4">
              {LIBRARY_ZONES.map(zone => {
                const zoneAgents = zoneMap.get(zone.id) || []
                if (zoneAgents.length === 0) return null
                return (
                  <ZoneCard
                    key={zone.id}
                    zone={zone}
                    agents={zoneAgents}
                    isSelected={selectedZoneId === zone.id}
                    onSelect={() => handleZoneClick(zone.id)}
                  />
                )
              })}

              {/* Expanded agent detail panel */}
              {selectedZone && selectedAgents.length > 0 && (
                <div ref={detailRef} className="col-span-full">
                  <AgentDetailPanel
                    agents={selectedAgents}
                    zone={selectedZone}
                    onStartChat={handleStartChat}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section className="bg-earth-50 dark:bg-earth-800/50 rounded-2xl border border-brand-border dark:border-earth-700 p-6 md:p-8">
          <h2 className="text-xl font-bold text-earth-700 dark:text-brand-cream mb-6">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '1',
                title: 'Pick a spot',
                desc: 'Explore the library map above and find the right specialist for your question.',
              },
              {
                step: '2',
                title: 'Start chatting',
                desc: 'Ask your question in plain language. Our agents understand context and keep track of the conversation.',
              },
              {
                step: '3',
                title: 'Rate & return',
                desc: 'Thumbs up or down helps us improve. Come back anytime \u2014 your library team is always here.',
              },
            ].map(item => (
              <div key={item.step} className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-brand-accent/10 dark:bg-brand-accent/20 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-brand-accent text-lg">{item.step}</span>
                </div>
                <div>
                  <h3 className="font-bold text-earth-700 dark:text-brand-cream mb-1">{item.title}</h3>
                  <p className="text-sm text-earth-500 dark:text-earth-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ===== KNOWLEDGE BASE ===== */}
        <KnowledgeBaseSection />
      </div>

      {/* ===== CHAT MODAL ===== */}
      {chatAgent && (
        <ChatModal
          agent={chatAgent}
          token={token}
          onClose={() => setChatAgent(null)}
        />
      )}
    </>
  )
}
