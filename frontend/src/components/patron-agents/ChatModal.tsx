/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useEffect } from 'react'
import { Send, Loader, ThumbsUp, ThumbsDown, X } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import {
  chatWithAgent,
  submitAgentFeedback,
  getMyChatSessions,
  getChatSessionMessages,
} from '../../api/library-agents-api'
import type { LibraryAgent } from '../../api/library-agents-api'
import { useTranslation } from '@/i18n'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'
import { t } from '@/i18n'
import type { ChatMessage } from './types'
import AgentAvatar from './AgentAvatar'

function ChatInterface({ agent, token }: { agent: LibraryAgent; token: string | null }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [followupEmail, setFollowupEmail] = useState<string>('')
  const [followupEmailSubmitted, setFollowupEmailSubmitted] = useState(false)
  const showFollowupPrompt =
    !token && !followupEmailSubmitted && messages.some((m) => m.role === 'user')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { settings: a11y } = useAccessibility()
  const isInitialMount = useRef(true)

  useEffect(() => {
    let cancelled = false
    const greetingMsg: ChatMessage = {
      role: 'agent',
      content: agent.greeting_message ||
        `Hi! I'm ${agent.name}, ${agent.role}. ${agent.bio} How can I help you today?`,
      timestamp: new Date(),
    }

    if (!token) {
      setMessages([greetingMsg])
      setSessionId(undefined)
      isInitialMount.current = true
      return
    }

    void (async () => {
      try {
        const sessions = await getMyChatSessions(token)
        const mine = sessions
          .filter((s) => s.agent_id === agent.id)
          .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at))
        const latest = mine[0]
        if (cancelled) return
        if (!latest) {
          setMessages([greetingMsg])
          setSessionId(undefined)
          isInitialMount.current = true
          return
        }
        const detail = await getChatSessionMessages(latest.session_id, token)
        if (cancelled) return
        const restored: ChatMessage[] = [
          greetingMsg,
          ...detail.messages.flatMap((m) => {
            const items: ChatMessage[] = []
            if (m.user_message && m.user_message !== '[Staff reply]') {
              items.push({
                role: 'user',
                content: m.user_message,
                timestamp: new Date(m.created_at),
              })
            }
            if (m.agent_response) {
              items.push({
                role: 'agent',
                content: m.agent_response,
                timestamp: new Date(m.created_at),
                conversationId: m.conversation_id,
                isStaffReply: m.is_staff_reply,
                ...(m.staff_name ? { staffName: m.staff_name } : {}),
              })
            }
            return items
          }),
        ]
        setMessages(restored)
        setSessionId(latest.session_id)
        isInitialMount.current = true
      } catch {
        setMessages([greetingMsg])
        setSessionId(undefined)
        isInitialMount.current = true
      }
    })()

    return () => {
      cancelled = true
    }
  }, [agent.id, token]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!token || !sessionId) return
    let cancelled = false
    let lastSeenConvId = messages
      .filter((m) => m.conversationId !== undefined)
      .reduce((max, m) => Math.max(max, m.conversationId as number), 0)

    const tick = async () => {
      try {
        const detail = await getChatSessionMessages(sessionId, token)
        if (cancelled) return
        const newStaffReplies = detail.messages.filter(
          (m) => m.is_staff_reply && m.conversation_id > lastSeenConvId,
        )
        if (newStaffReplies.length > 0) {
          lastSeenConvId = Math.max(
            ...newStaffReplies.map((m) => m.conversation_id),
          )
          setMessages((prev) => [
            ...prev,
            ...newStaffReplies.map((m) => {
              const item: ChatMessage = {
                role: 'agent' as const,
                content: m.agent_response,
                timestamp: new Date(m.created_at),
                conversationId: m.conversation_id,
                isStaffReply: true,
              }
              if (m.staff_name) item.staffName = m.staff_name
              return item
            }),
          ])
          const region = document.getElementById('chat-toast-region')
          if (region) {
            region.textContent = t('patron_agents.chat.toast_new_reply')
          }
        }
      } catch {
        // Silent - poll resumes on the next tick.
      }
    }

    const id = window.setInterval(() => {
      void tick()
    }, 15000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [sessionId, token])  // eslint-disable-line react-hooks/exhaustive-deps


  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }
    messagesEndRef.current?.scrollIntoView({ behavior: a11y.reduceMotion ? 'auto' : 'smooth', block: 'nearest' })
  }, [messages, isLoading])

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return

    setMessages(prev => [...prev, { role: 'user', content: text, timestamp: new Date() }])
    setInput('')
    setIsLoading(true)
    setError(null)

    try {
      const response = await chatWithAgent(
        agent.id,
        text,
        sessionId,
        undefined,
        token || undefined,
        // Only forward the email once the patron has explicitly saved it
        followupEmailSubmitted ? followupEmail : undefined,
      )
      setSessionId(response.session_id)
      setMessages(prev => [...prev, {
        role: 'agent',
        content: response.response,
        timestamp: new Date(),
        ...((response as unknown as Record<string, unknown>).conversation_id != null ? { conversationId: (response as unknown as Record<string, unknown>).conversation_id as number } : {}),
        ...(response.suggested_followups ? { suggestedFollowups: response.suggested_followups } : {}),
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
    if (!msg || !msg.conversationId || msg.feedbackGiven) return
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


  return (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center gap-3 bg-lsc-white dark:bg-earth-800">
        <AgentAvatar agent={agent} size="md" />
        <div>
          <p className="font-bold text-earth-700 dark:text-lsc-cream">{agent.name}</p>
          <p className="text-sm text-lsc-rose dark:text-lsc-rose-light">{agent.role}</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 mr-8">
          <span className="w-2 h-2 rounded-full bg-status-success-500" aria-hidden="true" />
          <span className="text-xs text-earth-600 dark:text-earth-400">Online</span>
        </div>
      </div>


      <div
        id="chat-toast-region"
        role="status"
        aria-live="polite"
        className="sr-only"
      />

      <div
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-earth-50/50 dark:bg-earth-900/30"
        role="log"
        aria-label={`Conversation with ${agent.name}`}
        aria-live="polite"
      >
        {messages.map((msg, idx) => (
          <div key={idx} className={clsx('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
            {msg.role === 'agent' && (
              <div className="mt-0.5">
                {msg.isStaffReply ? (
                  <div
                    className="w-8 h-8 rounded-full bg-status-success-100 dark:bg-status-success-900 flex items-center justify-center text-status-success-700 dark:text-status-success-200 text-sm font-semibold"
                    aria-hidden="true"
                  >
                    {(msg.staffName?.[0] ?? 'S').toUpperCase()}
                  </div>
                ) : (
                  <AgentAvatar agent={agent} size="sm" />
                )}
              </div>
            )}
            <div className={clsx('max-w-[80%] flex flex-col gap-1', msg.role === 'user' ? 'items-end' : 'items-start')}>
              <div className={clsx(
                'px-4 py-3 rounded-xl text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-lsc-rose text-white rounded-br-sm'
                  : 'bg-lsc-white dark:bg-earth-800 text-earth-700 dark:text-lsc-cream rounded-bl-sm shadow-soft-sm'
              )}>
                {msg.isStaffReply && (
                  <p className="text-xs font-medium text-status-success-700 dark:text-status-success-400 mb-1">
                    {msg.staffName ?? t('patron_agents.chat.staff_reply_label')}
                  </p>
                )}
                {msg.content}
              </div>
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs text-earth-600 dark:text-earth-600">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {msg.role === 'agent' && msg.conversationId && !msg.feedbackGiven && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => void handleFeedback(idx, true)}
                      className="text-earth-300 hover:text-status-success-600 transition-colors p-0.5"
                      aria-label={'Mark response as helpful'}
                      title="Helpful"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => void handleFeedback(idx, false)}
                      className="text-earth-300 hover:text-status-danger-600 transition-colors p-0.5"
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
                    msg.feedbackGiven === 'helpful' ? 'text-status-success-600' : 'text-earth-600'
                  )}>
                    {msg.feedbackGiven === 'helpful' ? 'Thanks!' : 'Noted'}
                  </span>
                )}
              </div>
              {msg.role === 'agent' && msg.suggestedFollowups && msg.suggestedFollowups.length > 0 && idx === messages.length - 1 && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {msg.suggestedFollowups.map((fu, i) => (
                    <button
                      key={i}
                      onClick={() => void sendMessage(fu)}
                      className="text-xs px-3 py-1.5 rounded-full border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-rose hover:text-lsc-rose transition-colors bg-lsc-white dark:bg-earth-800"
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
            <AgentAvatar agent={agent} size="sm" />
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl rounded-bl-sm px-4 py-3 shadow-soft-sm flex items-center gap-2">
              <Loader className="w-4 h-4 text-lsc-rose motion-safe:animate-spin" aria-hidden="true" />
              <span className="text-sm text-earth-600 dark:text-earth-400">
                {agent.name} is typing...
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-center">
            <div className="bg-status-danger-50 dark:bg-status-danger-900/20 text-status-danger-600 dark:text-status-danger-400 text-sm px-4 py-2 rounded-xl border border-status-danger-200 dark:border-status-danger-800">
              {error}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {showFollowupPrompt && (
        <div className="px-4 py-2 bg-earth-100 dark:bg-earth-800 border-t border-lsc-border dark:border-earth-700 text-sm">
          <p className="text-earth-700 dark:text-lsc-cream mb-2">
            {t('patron_agents.chat.optional_email_prompt')}
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              value={followupEmail}
              onChange={(e) => setFollowupEmail(e.target.value)}
              placeholder={t('patron_agents.chat.optional_email_placeholder')}
              aria-label={t('patron_agents.chat.optional_email_prompt')}
              className="flex-1 px-2 py-1 rounded border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-900 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (followupEmail.includes('@')) {
                  setFollowupEmailSubmitted(true)
                }
              }}
              className="px-3 py-1 rounded bg-lsc-rose text-white text-sm"
            >
              {t('patron_agents.chat.optional_email_save')}
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 flex gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder={`Ask ${agent.name} something...`}
          aria-label={`Message to ${agent.name}`}
          className="flex-1 px-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50 text-earth-700 dark:text-lsc-cream placeholder-earth-400 focus:outline-none focus:border-lsc-rose disabled:opacity-50 text-sm"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label={t('aria.bookClubDiscussion.sendMessage')}
          className="px-4 py-2.5 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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

interface ChatModalProps {
  agent: LibraryAgent
  token: string | null
  onClose: () => void
}

export default function ChatModal({ agent, token, onClose }: ChatModalProps) {
  const { t } = useTranslation()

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
      <div
        className="absolute inset-0 bg-earth-900/60 dark:bg-black/70 backdrop-blur-sm motion-safe:animate-backdrop-fade"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-2xl h-[min(85vh,700px)] bg-lsc-white dark:bg-earth-800 rounded-xl shadow-soft-xl overflow-hidden motion-safe:animate-scale-in flex flex-col">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 p-2 rounded-full bg-earth-100/80 dark:bg-earth-700/80 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
          aria-label={t('aria.libraryAgents.closeChat')}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
        <ChatInterface agent={agent} token={token} />
      </div>
    </div>
  )
}
