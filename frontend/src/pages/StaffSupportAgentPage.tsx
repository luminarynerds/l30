/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Send, Loader, Bot, Plus, Ticket } from 'lucide-react'
import { AdminShell } from '../components/shells/AdminShell'
import api from '@/lib/api-client'
import toast from 'react-hot-toast'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'

interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  escalation?: TicketDraft | undefined
  reviewMessage?: string | undefined
}

interface TicketDraft {
  summary: string
  description: string
  category: string
  severity: string
  destination: string
}

interface ChatResponse {
  response: string
  session_id: string
  escalation_triggered?: boolean
  ticket_draft?: TicketDraft
  review_message?: string
}

// Must match the backend's accepted values (ticket_generator.py VALID_* sets).
const CATEGORIES = ['configuration', 'bug', 'integration', 'data', 'workflow', 'other']
const SEVERITIES = ['low', 'medium', 'high']
const DESTINATIONS = ['library_team', 'l30_support']

const formatOption = (v: string) =>
  v.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())

function EscalationForm({
  draft,
  reviewMessage,
  onConfirm,
  onCancel,
  isSubmitting,
}: {
  draft: TicketDraft
  reviewMessage?: string | undefined
  onConfirm: (d: TicketDraft) => void
  onCancel: () => void
  isSubmitting: boolean
}) {
  const [form, setForm] = useState<TicketDraft>({ ...draft })
  const set = (field: keyof TicketDraft, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }))

  return (
    <div className="bg-lsc-rose/5 border border-lsc-rose/30 rounded-xl p-4 space-y-3">
      {reviewMessage && (
        <p className="text-sm text-earth-600 dark:text-earth-400 italic">{reviewMessage}</p>
      )}
      <p className="text-sm font-semibold text-earth-700 dark:text-lsc-cream">
        Escalation Ticket Draft
      </p>
      <input
        value={form.summary}
        onChange={e => set('summary', e.target.value)}
        placeholder="Summary"
        className="w-full px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-earth-700 dark:text-lsc-cream"
      />
      <textarea
        value={form.description}
        onChange={e => set('description', e.target.value)}
        placeholder="Description"
        rows={3}
        className="w-full px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-earth-700 dark:text-lsc-cream resize-y"
      />
      <div className="grid grid-cols-3 gap-2">
        <select
          value={form.category}
          onChange={e => set('category', e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-earth-700 dark:text-lsc-cream"
        >
          {CATEGORIES.map(c => <option key={c} value={c}>{formatOption(c)}</option>)}
        </select>
        <select
          value={form.severity}
          onChange={e => set('severity', e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-earth-700 dark:text-lsc-cream"
        >
          {SEVERITIES.map(s => <option key={s} value={s}>{formatOption(s)}</option>)}
        </select>
        <select
          value={form.destination}
          onChange={e => set('destination', e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 text-earth-700 dark:text-lsc-cream"
        >
          {DESTINATIONS.map(d => <option key={d} value={d}>{formatOption(d)}</option>)}
        </select>
      </div>
      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-4 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 text-earth-600 dark:text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-800 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={() => onConfirm(form)}
          disabled={isSubmitting}
          className="px-4 py-2 text-sm rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-2"
        >
          {isSubmitting && <Loader className="w-4 h-4 motion-safe:animate-spin" />}
          Confirm &amp; Submit
        </button>
      </div>
    </div>
  )
}

export default function StaffSupportAgentPage() {
  const { settings: a11y } = useAccessibility()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [submittingTicket, setSubmittingTicket] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const isInitial = useRef(true)

  useEffect(() => {
    setMessages([{
      role: 'agent',
      content: "Hi! I'm the L30 support agent. I can help with system questions, troubleshoot issues, or escalate a ticket if needed. What's going on?",
      timestamp: new Date(),
    }])
  }, [])

  useEffect(() => {
    if (isInitial.current) {
      isInitial.current = false
      return
    }
    messagesEndRef.current?.scrollIntoView({
      behavior: a11y.reduceMotion ? 'auto' : 'smooth',
      block: 'nearest',
    })
  }, [messages, isLoading]) // eslint-disable-line react-hooks/exhaustive-deps

  const sendMessage = useCallback(async () => {
    const text = input.trim()
    if (!text || isLoading) return

    setMessages(prev => [...prev, { role: 'user' as const, content: text, timestamp: new Date() }])
    setInput('')
    setIsLoading(true)

    try {
      const data = await api.post<ChatResponse>('/support-agent/chat', {
        message: text,
        ...(sessionId ? { session_id: sessionId } : {}),
      })
      setSessionId(data.session_id)

      const agentMsg: ChatMessage = {
        role: 'agent',
        content: data.response,
        timestamp: new Date(),
      }
      if (data.escalation_triggered && data.ticket_draft) {
        agentMsg.escalation = data.ticket_draft
        agentMsg.reviewMessage = data.review_message
      }
      setMessages(prev => [...prev, agentMsg])
    } catch {
      toast.error('Failed to get a response. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [input, isLoading, sessionId])

  const confirmTicket = useCallback(async (msgIndex: number, draft: TicketDraft) => {
    setSubmittingTicket(true)
    try {
      await api.post('/support-agent/tickets/confirm', {
        session_id: sessionId,
        draft,
      })
      toast.success('Ticket submitted successfully.')
      setMessages(prev => prev.map((m, i): ChatMessage =>
        i === msgIndex ? { ...m, escalation: undefined, content: m.content + '\n\n[Ticket submitted]' } : m
      ))
    } catch {
      toast.error('Failed to submit ticket.')
    } finally {
      setSubmittingTicket(false)
    }
  }, [sessionId])

  const cancelTicket = useCallback((msgIndex: number) => {
    setMessages(prev => prev.map((m, i): ChatMessage =>
      i === msgIndex ? { ...m, escalation: undefined, content: m.content + '\n\n[Escalation cancelled]' } : m
    ))
  }, [])

  const newConversation = useCallback(() => {
    setSessionId(null)
    setMessages([{
      role: 'agent',
      content: "Starting a new conversation. How can I help?",
      timestamp: new Date(),
    }])
    setInput('')
    isInitial.current = true
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendMessage()
    }
  }

  return (
    <AdminShell title="Support Agent">
      <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
        {/* Main chat area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="px-5 py-3 border-b border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-lsc-rose/10 flex items-center justify-center">
              <Bot className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-earth-700 dark:text-lsc-cream">Support Agent</p>
              <p className="text-xs text-earth-500 dark:text-earth-400">Staff support &amp; troubleshooting</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-status-success-500" aria-hidden="true" />
              <span className="text-xs text-earth-600 dark:text-earth-400">Online</span>
            </div>
          </div>

          {/* Messages */}
          <div
            className="flex-1 overflow-y-auto p-4 space-y-4 bg-earth-50/50 dark:bg-earth-900/30"
            role="log"
            aria-label="Support agent conversation"
            aria-live="polite"
          >
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'agent' && (
                  <div className="w-8 h-8 rounded-full bg-lsc-rose/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
                  </div>
                )}
                <div className={`max-w-[75%] flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-3 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-lsc-rose/10 text-earth-700 dark:text-lsc-cream rounded-br-sm'
                      : 'bg-lsc-white dark:bg-earth-800 text-earth-700 dark:text-lsc-cream rounded-bl-sm shadow-soft-sm'
                  }`}>
                    {msg.content}
                  </div>
                  {msg.escalation && (
                    <EscalationForm
                      draft={msg.escalation}
                      reviewMessage={msg.reviewMessage}
                      onConfirm={d => void confirmTicket(idx, d)}
                      onCancel={() => cancelTicket(idx)}
                      isSubmitting={submittingTicket}
                    />
                  )}
                  <span className="text-xs text-earth-500 dark:text-earth-600 px-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start" role="status" aria-label="Agent is thinking">
                <div className="w-8 h-8 rounded-full bg-lsc-rose/10 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
                </div>
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl rounded-bl-sm px-4 py-3 shadow-soft-sm flex items-center gap-2">
                  <Loader className="w-4 h-4 text-lsc-rose motion-safe:animate-spin" aria-hidden="true" />
                  <span className="text-sm text-earth-600 dark:text-earth-400">Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={e => { e.preventDefault(); void sendMessage() }}
            className="p-4 border-t border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 flex gap-3"
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Describe your issue..."
              aria-label="Message to support agent"
              rows={1}
              className="flex-1 px-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50 text-earth-700 dark:text-lsc-cream placeholder-earth-400 focus:outline-none focus:border-lsc-rose disabled:opacity-50 text-sm resize-none"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="px-4 py-2.5 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors self-end"
            >
              {isLoading ? (
                <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </form>
        </div>

        {/* Sidebar */}
        <div className="w-56 border-l border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 p-4 flex flex-col gap-4 hidden lg:flex">
          <button
            onClick={newConversation}
            className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-lsc-rose text-white hover:bg-lsc-rose/90 transition-colors w-full justify-center"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Conversation
          </button>
          <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
            <p className="text-xs font-semibold text-earth-500 dark:text-earth-400 uppercase tracking-wider mb-2">
              Quick Links
            </p>
            <Link
              to="/staff/support/ai-tickets"
              className="flex items-center gap-2 text-sm text-earth-600 dark:text-earth-400 hover:text-lsc-rose transition-colors py-1.5"
            >
              <Ticket className="w-4 h-4" aria-hidden="true" />
              View Tickets
            </Link>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}
