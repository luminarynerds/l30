import { useState, useRef, useEffect } from 'react'
import {
  Bot, Send, Loader, ThumbsUp, ThumbsDown, ChevronRight,
  MessageCircle, Search, BookOpen, Star, Users, Sparkles, X
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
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

// ==================== Types ====================

interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  conversationId?: number
  suggestedFollowups?: string[]
  feedbackGiven?: 'helpful' | 'not-helpful'
}

// ==================== Helpers ====================

function getAvatarStyles(agent: LibraryAgent): { bg: string; text: string } {
  const colorMap: Record<string, { bg: string; text: string }> = {
    blue: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-300' },
    green: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300' },
    purple: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-300' },
    orange: { bg: 'bg-lsc-cream dark:bg-lsc-brown', text: 'text-lsc-orange dark:text-lsc-orange-light' },
    red: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300' },
    teal: { bg: 'bg-teal-100 dark:bg-teal-900/30', text: 'text-teal-700 dark:text-teal-300' },
    indigo: { bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-700 dark:text-indigo-300' },
    pink: { bg: 'bg-pink-100 dark:bg-pink-900/30', text: 'text-pink-700 dark:text-pink-300' },
  }
  return colorMap[agent.avatar_color || 'orange'] || colorMap['orange']
}

function AgentAvatar({ agent, size = 'md' }: { agent: LibraryAgent; size?: 'sm' | 'md' | 'lg' }) {
  const styles = getAvatarStyles(agent)
  const sizeClasses = {
    sm: 'w-10 h-10 text-base',
    md: 'w-14 h-14 text-xl',
    lg: 'w-20 h-20 text-3xl',
  }

  return (
    <div className={clsx(
      'rounded-full flex items-center justify-center flex-shrink-0 font-bold',
      styles.bg, styles.text, sizeClasses[size]
    )}>
      {agent.emoji || agent.initials || agent.name.charAt(0)}
    </div>
  )
}

function PersonalityBadge({ personality }: { personality: string }) {
  const colors: Record<string, string> = {
    friendly: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    enthusiastic: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
    calm: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    witty: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    quirky: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
    professional: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  }
  return (
    <span className={clsx(
      'text-xs px-2 py-0.5 rounded-full font-medium capitalize',
      colors[personality] || colors.friendly
    )}>
      {personality}
    </span>
  )
}

// ==================== Agent Card ====================

function AgentCard({
  agent,
  onSelect,
  isSelected,
}: {
  agent: LibraryAgent
  onSelect: (agent: LibraryAgent) => void
  isSelected: boolean
}) {
  return (
    <button
      onClick={() => onSelect(agent)}
      className={clsx(
        'w-full text-left p-5 rounded-xl transition-all border-2',
        isSelected
          ? 'border-lsc-orange bg-lsc-cream/50 dark:bg-lsc-brown/20 shadow-md'
          : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:border-lsc-orange/50 hover:shadow-sm'
      )}
      aria-pressed={isSelected}
      aria-label={`Chat with ${agent.name}, ${agent.role}`}
    >
      <div className="flex gap-4 items-start">
        <AgentAvatar agent={agent} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {agent.name}
            </h3>
            {agent.nickname && (
              <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 italic">
                "{agent.nickname}"
              </span>
            )}
          </div>
          <p className="text-sm text-lsc-orange dark:text-lsc-orange-light font-medium mt-0.5">
            {agent.role}
          </p>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-1 line-clamp-2">
            {agent.bio}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-3">
            <PersonalityBadge personality={agent.personality} />
            <span className="text-xs px-2 py-0.5 rounded-full bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/80">
              {agent.department}
            </span>
          </div>
          {agent.specialties.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {agent.specialties.slice(0, 3).map(s => (
                <span
                  key={s}
                  className="text-xs px-1.5 py-0.5 rounded bg-lsc-cream dark:bg-earth-700 text-lsc-dark/60 dark:text-lsc-cream/70"
                >
                  {s}
                </span>
              ))}
              {agent.specialties.length > 3 && (
                <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50 self-center">
                  +{agent.specialties.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
        <ChevronRight
          className={clsx(
            'w-5 h-5 flex-shrink-0 mt-1 transition-colors',
            isSelected ? 'text-lsc-orange' : 'text-lsc-dark/30 dark:text-lsc-cream/40'
          )}
          aria-hidden="true"
        />
      </div>
    </button>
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

  // Start with greeting
  useEffect(() => {
    const greeting = agent.greeting_message ||
      `Hi! I'm ${agent.name}, ${agent.role}. ${agent.bio} How can I help you today?`
    setMessages([{
      role: 'agent',
      content: greeting,
      timestamp: new Date(),
    }])
    setSessionId(undefined)
  }, [agent.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsLoading(true)
    setError(null)

    try {
      const response = await chatWithAgent(
        agent.id,
        text,
        sessionId,
        undefined,
        token || undefined
      )

      setSessionId(response.session_id)

      const agentMsg: ChatMessage = {
        role: 'agent',
        content: response.response,
        timestamp: new Date(),
        conversationId: response.conversation_id,
        suggestedFollowups: response.suggested_followups || undefined,
      }
      setMessages(prev => [...prev, agentMsg])
    } catch (err) {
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
        i === msgIndex
          ? { ...m, feedbackGiven: helpful ? 'helpful' : 'not-helpful' }
          : m
      ))
    } catch {
      // Silently fail - feedback is nice to have
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendMessage(input)
  }

  const handleFollowup = (text: string) => {
    void sendMessage(text)
  }

  const avatarStyles = getAvatarStyles(agent)

  return (
    <div className="flex flex-col h-full">
      {/* Chat header */}
      <div className="px-4 py-3 border-b border-lsc-border dark:border-earth-700 flex items-center gap-3 bg-lsc-white dark:bg-earth-800 rounded-t-xl">
        <AgentAvatar agent={agent} size="sm" />
        <div>
          <p className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-sm">
            {agent.name}
          </p>
          <p className="text-xs text-lsc-orange dark:text-lsc-orange-light">
            {agent.role}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-500" aria-hidden="true" />
          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-lsc-cream/30 dark:bg-earth-900/30"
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
                {agent.emoji || agent.initials || agent.name.charAt(0)}
              </div>
            )}
            <div className={clsx('max-w-[80%]', msg.role === 'user' ? 'items-end' : 'items-start', 'flex flex-col gap-1')}>
              <div className={clsx(
                'px-4 py-3 rounded-2xl text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-lsc-orange text-white rounded-br-sm'
                  : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream rounded-bl-sm shadow-sm'
              )}>
                {msg.content}
              </div>
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/40">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {msg.role === 'agent' && msg.conversationId && !msg.feedbackGiven && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => void handleFeedback(idx, true)}
                      className="text-lsc-dark/30 dark:text-lsc-cream/40 hover:text-green-600 transition-colors p-0.5"
                      aria-label="Mark response as helpful"
                      title="Helpful"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => void handleFeedback(idx, false)}
                      className="text-lsc-dark/30 dark:text-lsc-cream/40 hover:text-red-600 transition-colors p-0.5"
                      aria-label="Mark response as not helpful"
                      title="Not helpful"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
                {msg.feedbackGiven && (
                  <span className={clsx(
                    'text-xs font-medium',
                    msg.feedbackGiven === 'helpful' ? 'text-green-600' : 'text-lsc-dark/50 dark:text-lsc-cream/50'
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
                      onClick={() => handleFollowup(fu)}
                      className="text-xs px-3 py-1.5 rounded-full border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/80 hover:border-lsc-orange hover:text-lsc-orange transition-colors bg-lsc-white dark:bg-earth-800"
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
              {agent.emoji || agent.initials || agent.name.charAt(0)}
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex items-center gap-2">
              <Loader className="w-4 h-4 text-lsc-orange motion-safe:animate-spin" aria-hidden="true" />
              <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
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
        className="p-4 border-t border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 rounded-b-xl flex gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder={`Ask ${agent.name} something...`}
          aria-label={`Message to ${agent.name}`}
          className="flex-1 px-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-900/50 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/50 focus:outline-none focus:border-lsc-orange disabled:opacity-50 text-sm"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
          className="px-4 py-2.5 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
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

// ==================== Knowledge Base Search ====================

function KnowledgeBasePanel() {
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
      const data = await searchKnowledgeBase(query, { limit: 8 })
      setResults(data)
    } catch {
      setError('Search failed. Please try again.')
      setResults([])
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          Knowledge Base
        </h3>
      </div>
      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-4">
        Search frequently asked questions and library information.
      </p>
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search hours, events, services..."
          aria-label="Search knowledge base"
          className="flex-1 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-900/50 text-sm text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/50 focus:outline-none focus:border-lsc-orange"
        />
        <button
          type="submit"
          disabled={isSearching || query.length < 2}
          aria-label="Search"
          className="px-3 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSearching ? (
            <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Search className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400 mb-3">{error}</p>
      )}

      {hasSearched && results.length === 0 && !isSearching && !error && (
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 text-center py-4">
          No results found. Try a different search term or ask an agent directly.
        </p>
      )}

      <div className="space-y-3">
        {results.map((entry) => (
          <div
            key={entry.id}
            className="border border-lsc-border dark:border-earth-700 rounded-lg p-3 hover:border-lsc-orange/50 transition-colors"
          >
            <div className="flex items-start gap-2">
              {entry.is_frequently_asked && (
                <Star className="w-3.5 h-3.5 text-lsc-orange flex-shrink-0 mt-0.5" aria-label="Frequently asked" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  {entry.question}
                </p>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-1 line-clamp-3">
                  {entry.answer}
                </p>
                <div className="flex flex-wrap gap-1 mt-2">
                  <span className="text-xs px-1.5 py-0.5 rounded bg-lsc-cream dark:bg-earth-700 text-lsc-dark/60 dark:text-lsc-cream/70">
                    {entry.category}
                  </span>
                  {entry.tags.slice(0, 2).map(tag => (
                    <span
                      key={tag}
                      className="text-xs px-1.5 py-0.5 rounded bg-lsc-cream dark:bg-earth-700 text-lsc-dark/50 dark:text-lsc-cream/60"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ==================== Main Page ====================

export default function LibraryAgentsPage(): React.ReactElement {
  const { token } = useAuth()
  const [agents, setAgents] = useState<LibraryAgent[]>([])
  const [selectedAgent, setSelectedAgent] = useState<LibraryAgent | null>(null)
  const [isLoadingAgents, setIsLoadingAgents] = useState(true)
  const [agentsError, setAgentsError] = useState<string | null>(null)
  const [chatKey, setChatKey] = useState(0) // force remount chat on agent switch
  const [showMobileChat, setShowMobileChat] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getAgents(token || undefined)
        setAgents(data)
        if (data.length > 0) setSelectedAgent(data[0])
      } catch {
        setAgentsError('Unable to load agents. Please refresh and try again.')
      } finally {
        setIsLoadingAgents(false)
      }
    }
    void load()
  }, [token])

  const handleSelectAgent = (agent: LibraryAgent) => {
    setSelectedAgent(agent)
    setChatKey(k => k + 1)
    setShowMobileChat(true)
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Users className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        </div>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          Meet Our Library Team
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          Chat with our AI-powered library specialists. Each one reflects the personality
          and expertise of our real staff.
        </p>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-2 max-w-2xl mx-auto">
          From reader's advisory to Makerspace guidance, get personalized help any time.
          Conversations are private and not stored long-term.
        </p>
      </div>

      {/* Privacy notice */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl px-5 py-4 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
            Local & Private
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-0.5">
            These agents run on our library's own servers. Your conversations stay in Little Schitt Creek.
            No data is shared with third parties or used to train commercial AI models.
          </p>
        </div>
      </div>

      {/* Main layout */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Agent list - left column */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <MessageCircle className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
            <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Choose an Agent
            </h2>
          </div>

          {isLoadingAgents && (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div
                  key={i}
                  className="h-32 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse"
                  aria-hidden="true"
                />
              ))}
            </div>
          )}

          {agentsError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-600 dark:text-red-400">
              {agentsError}
            </div>
          )}

          {!isLoadingAgents && !agentsError && agents.length === 0 && (
            <div className="text-center py-8 text-lsc-dark/60 dark:text-lsc-cream/70 text-sm">
              No agents are available right now. Please check back soon.
            </div>
          )}

          {agents.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onSelect={handleSelectAgent}
              isSelected={selectedAgent?.id === agent.id}
            />
          ))}
        </div>

        {/* Chat + Knowledge Base - right column */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          {/* Chat window */}
          {selectedAgent ? (
            <>
              {/* Mobile: show/hide toggle */}
              <div className="lg:hidden">
                {!showMobileChat ? (
                  <button
                    onClick={() => setShowMobileChat(true)}
                    className="w-full py-3 bg-lsc-orange text-white rounded-xl font-medium flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    Chat with {selectedAgent.name}
                  </button>
                ) : (
                  <div className="relative">
                    <button
                      onClick={() => setShowMobileChat(false)}
                      className="absolute right-3 top-3 z-10 p-1.5 rounded-full bg-lsc-cream/80 dark:bg-earth-700 text-lsc-dark/60 dark:text-lsc-cream/60 hover:bg-lsc-cream dark:hover:bg-earth-600"
                      aria-label="Close chat"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <div className="h-[500px] border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
                      <ChatInterface key={chatKey} agent={selectedAgent} token={token} />
                    </div>
                  </div>
                )}
              </div>

              {/* Desktop chat */}
              <div className="hidden lg:block h-[560px] border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden shadow-sm">
                <ChatInterface key={chatKey} agent={selectedAgent} token={token} />
              </div>

              {/* Agent specialty details */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
                <div className="flex items-center gap-3 mb-4">
                  <AgentAvatar agent={selectedAgent} size="sm" />
                  <div>
                    <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                      {selectedAgent.name} can help with:
                    </h3>
                    <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                      {selectedAgent.department}
                    </p>
                  </div>
                </div>
                {selectedAgent.can_help_with.length > 0 && (
                  <ul className="grid sm:grid-cols-2 gap-2">
                    {selectedAgent.can_help_with.map(item => (
                      <li key={item} className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-lsc-orange flex-shrink-0" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : !isLoadingAgents && (
            <div className="h-[400px] border-2 border-dashed border-lsc-border dark:border-earth-700 rounded-xl flex items-center justify-center">
              <div className="text-center text-lsc-dark/50 dark:text-lsc-cream/50">
                <Bot className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
                <p className="font-medium">Select an agent to start chatting</p>
              </div>
            </div>
          )}

          {/* Knowledge Base search */}
          <KnowledgeBasePanel />
        </div>
      </div>

      {/* How it works */}
      <section className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          How Our AI Agents Work
        </h2>
        <div className="grid md:grid-cols-3 gap-6 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
          <div>
            <div className="w-10 h-10 rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center mb-3">
              <span className="font-serif font-bold text-lsc-orange text-lg">1</span>
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Choose a specialist</h3>
            <p>Each agent has a unique personality based on our real staff, with specific areas of expertise.</p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center mb-3">
              <span className="font-serif font-bold text-lsc-orange text-lg">2</span>
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Ask naturally</h3>
            <p>Type your question in plain language. Agents understand context and keep track of your conversation.</p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center mb-3">
              <span className="font-serif font-bold text-lsc-orange text-lg">3</span>
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Rate the response</h3>
            <p>Your thumbs up/down helps us improve. If an agent can't help, they'll connect you with the right person.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
