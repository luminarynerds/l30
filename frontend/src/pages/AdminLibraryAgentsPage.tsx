import { useState, useEffect } from 'react'
import {
  Bot, Plus, Edit2, ToggleLeft, ToggleRight, Trash2, Search,
  MessageCircle, ThumbsUp, ThumbsDown, BarChart2, BookOpen, Loader,
  ChevronDown, ChevronUp, Users, TrendingUp, Clock, Star, Tag,
  AlertCircle, Check, X
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { SUCCESS_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import {
  getAgents,
  createAgent,
  updateAgent,
  toggleAgentStatus,
  searchKnowledgeBase,
  createKnowledgeBaseEntry,
  getAgentStats,
  getConversations,
  AGENT_DEPARTMENTS,
  AGENT_PERSONALITIES,
  KNOWLEDGE_CATEGORIES,
} from '../api/library-agents-api'
import type {
  LibraryAgent,
  AgentCreateData,
  KnowledgeBaseEntry,
  KnowledgeBaseCreateData,
  AgentStats,
  AgentConversation,
} from '../api/library-agents-api'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '@/i18n'

// ==================== Helpers ====================

type Tab = 'agents' | 'conversations' | 'knowledge' | 'analytics'

function StatCard({
  label,
  value,
  icon: Icon,
  sublabel,
}: {
  label: string
  value: string | number
  icon: React.ElementType
  sublabel?: string
}) {
  const { t } = useTranslation()
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{label}</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-1">{value}</p>
          {sublabel && (
            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-0.5">{sublabel}</p>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

// ==================== Agent Form Modal ====================

interface AgentFormProps {
  agent?: LibraryAgent | null
  onSave: (data: AgentCreateData) => Promise<void>
  onClose: () => void
  isSaving: boolean
}

function AgentFormModal({ agent, onSave, onClose, isSaving }: AgentFormProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<AgentCreateData>({
    name: agent?.name || '',
    nickname: agent?.nickname || '',
    role: agent?.role || '',
    department: agent?.department || AGENT_DEPARTMENTS[0],
    bio: agent?.bio || '',
    personality: agent?.personality || 'friendly',
    tone: agent?.tone || '',
    specialties: agent?.specialties || [],
    can_help_with: agent?.can_help_with || [],
    avatar_color: agent?.avatar_color || 'orange',
    initials: agent?.initials || '',
    emoji: agent?.emoji || '',
    greeting_message: agent?.greeting_message || '',
  })
  const [specialtyInput, setSpecialtyInput] = useState('')
  const [helpInput, setHelpInput] = useState('')
  const [error, setError] = useState<string | null>(null)

  const setField = <K extends keyof AgentCreateData>(key: K, value: AgentCreateData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const addSpecialty = () => {
    if (specialtyInput.trim() && !form.specialties?.includes(specialtyInput.trim())) {
      setField('specialties', [...(form.specialties || []), specialtyInput.trim()])
      setSpecialtyInput('')
    }
  }

  const removeSpecialty = (s: string) => {
    setField('specialties', (form.specialties || []).filter(x => x !== s))
  }

  const addHelp = () => {
    if (helpInput.trim() && !form.can_help_with?.includes(helpInput.trim())) {
      setField('can_help_with', [...(form.can_help_with || []), helpInput.trim()])
      setHelpInput('')
    }
  }

  const removeHelp = (h: string) => {
    setField('can_help_with', (form.can_help_with || []).filter(x => x !== h))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.role.trim() || !form.bio.trim()) {
      setError('Name, role, and bio are required.')
      return
    }
    setError(null)
    await onSave(form)
  }

  const inputClass = "w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-cream/30 dark:bg-earth-900/50 text-sm text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:border-brand-accent"
  const labelClass = "block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div
        className="bg-brand-white dark:bg-earth-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={agent ? 'Edit agent' : 'Create new agent'}
      >
        <div className="sticky top-0 bg-brand-white dark:bg-earth-900 border-b border-brand-border dark:border-earth-700 px-6 py-4 flex items-center justify-between">
          <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream text-lg">
            {agent ? `Edit ${agent.name}` : 'Create New Agent'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="agent-name" className={labelClass}>Name *</label>
              <input id="agent-name" type="text" value={form.name} onChange={e => setField('name', e.target.value)} className={inputClass} placeholder="e.g. Marlene" required />
            </div>
            <div>
              <label htmlFor="agent-nickname" className={labelClass}>Nickname</label>
              <input id="agent-nickname" type="text" value={form.nickname || ''} onChange={e => setField('nickname', e.target.value)} className={inputClass} placeholder="e.g. The Director" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="agent-role" className={labelClass}>Role *</label>
              <input id="agent-role" type="text" value={form.role} onChange={e => setField('role', e.target.value)} className={inputClass} placeholder="e.g. Library Director" required />
            </div>
            <div>
              <label htmlFor="agent-department" className={labelClass}>Department *</label>
              <select id="agent-department" value={form.department} onChange={e => setField('department', e.target.value)} className={inputClass}>
                {AGENT_DEPARTMENTS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="agent-bio" className={labelClass}>Bio *</label>
            <textarea
              id="agent-bio"
              value={form.bio}
              onChange={e => setField('bio', e.target.value)}
              rows={3}
              className={inputClass}
              placeholder={t('admin.adminLibraryAgents.aBriefDescriptionOfWho')}
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="agent-personality" className={labelClass}>Personality</label>
              <select id="agent-personality" value={form.personality || 'friendly'} onChange={e => setField('personality', e.target.value)} className={inputClass}>
                {AGENT_PERSONALITIES.map(p => (
                  <option key={p.value} value={p.value}>{p.label} — {p.description}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="agent-tone" className={labelClass}>Tone</label>
              <input id="agent-tone" type="text" value={form.tone || ''} onChange={e => setField('tone', e.target.value)} className={inputClass} placeholder="e.g. warm and conversational" />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="agent-emoji" className={labelClass}>Emoji Avatar</label>
              <input id="agent-emoji" type="text" value={form.emoji || ''} onChange={e => setField('emoji', e.target.value)} className={inputClass} placeholder="e.g. 📚" maxLength={4} />
            </div>
            <div>
              <label htmlFor="agent-initials" className={labelClass}>Initials</label>
              <input id="agent-initials" type="text" value={form.initials || ''} onChange={e => setField('initials', e.target.value)} className={inputClass} placeholder="e.g. MH" maxLength={3} />
            </div>
            <div>
              <label htmlFor="agent-color" className={labelClass}>Avatar Color</label>
              <select id="agent-color" value={form.avatar_color || 'orange'} onChange={e => setField('avatar_color', e.target.value)} className={inputClass}>
                {['orange', 'blue', 'green', 'purple', 'teal', 'indigo', 'pink', 'red'].map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="agent-greeting" className={labelClass}>Greeting Message</label>
            <textarea
              id="agent-greeting"
              value={form.greeting_message || ''}
              onChange={e => setField('greeting_message', e.target.value)}
              rows={2}
              className={inputClass}
              placeholder={t('admin.adminLibraryAgents.whatTheAgentSaysWhen')}
            />
          </div>

          {/* Specialties */}
          <div>
            <label className={labelClass}>Specialties</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={specialtyInput}
                onChange={e => setSpecialtyInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSpecialty())}
                className={inputClass}
                placeholder="Add a specialty..."
              />
              <button type="button" onClick={addSpecialty} className="px-3 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 transition-colors whitespace-nowrap">
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {form.specialties?.map(s => (
                <span key={s} className="flex items-center gap-1 px-2 py-1 bg-brand-cream dark:bg-earth-700 rounded-lg text-xs text-brand-dark dark:text-brand-cream">
                  {s}
                  <button type="button" onClick={() => removeSpecialty(s)} className="text-brand-dark/50 dark:text-brand-cream/50 hover:text-red-600" aria-label={`Remove specialty: ${s}`}>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Can Help With */}
          <div>
            <label className={labelClass}>Can Help With</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={helpInput}
                onChange={e => setHelpInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addHelp())}
                className={inputClass}
                placeholder={t('admin.adminLibraryAgents.addAHelpTopic')}
              />
              <button type="button" onClick={addHelp} className="px-3 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 transition-colors whitespace-nowrap">
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {form.can_help_with?.map(h => (
                <span key={h} className="flex items-center gap-1 px-2 py-1 bg-brand-cream dark:bg-earth-700 rounded-lg text-xs text-brand-dark dark:text-brand-cream">
                  {h}
                  <button type="button" onClick={() => removeHelp(h)} className="text-brand-dark/50 dark:text-brand-cream/50 hover:text-red-600" aria-label={`Remove topic: ${h}`}>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 text-sm text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-earth-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-brand-accent text-white text-sm font-medium hover:bg-brand-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {isSaving && <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />}
              {agent ? 'Save Changes' : 'Create Agent'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ==================== Knowledge Base Form ====================

interface KBFormProps {
  onSave: (data: KnowledgeBaseCreateData) => Promise<void>
  onClose: () => void
  isSaving: boolean
}

function KBFormModal({ onSave, onClose, isSaving }: KBFormProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<KnowledgeBaseCreateData>({
    category: KNOWLEDGE_CATEGORIES[0],
    question: '',
    answer: '',
    tags: [],
    department: null,
  })
  const [tagInput, setTagInput] = useState('')
  const [error, setError] = useState<string | null>(null)

  const inputClass = "w-full px-3 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-cream/30 dark:bg-earth-900/50 text-sm text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:border-brand-accent"
  const labelClass = "block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1"

  const addTag = () => {
    if (tagInput.trim() && !form.tags?.includes(tagInput.trim())) {
      setForm(p => ({ ...p, tags: [...(p.tags || []), tagInput.trim()] }))
      setTagInput('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.question.trim() || !form.answer.trim()) {
      setError('Question and answer are required.')
      return
    }
    setError(null)
    await onSave(form)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div
        className="bg-brand-white dark:bg-earth-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={t('admin.adminLibraryAgents.addKnowledgeBaseEntry')}
      >
        <div className="sticky top-0 bg-brand-white dark:bg-earth-900 border-b border-brand-border dark:border-earth-700 px-6 py-4 flex items-center justify-between">
          <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream text-lg">
            Add Knowledge Base Entry
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-800 transition-colors" aria-label="Close">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="kb-category" className={labelClass}>Category *</label>
              <select id="kb-category" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className={inputClass}>
                {KNOWLEDGE_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="kb-department" className={labelClass}>Department</label>
              <select id="kb-department" value={form.department || ''} onChange={e => setForm(p => ({ ...p, department: e.target.value || null }))} className={inputClass}>
                <option value="">All departments</option>
                {AGENT_DEPARTMENTS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="kb-question" className={labelClass}>Question *</label>
            <input id="kb-question" type="text" value={form.question} onChange={e => setForm(p => ({ ...p, question: e.target.value }))} className={inputClass} placeholder="e.g. What are the library hours?" required />
          </div>

          <div>
            <label htmlFor="kb-answer" className={labelClass}>Answer *</label>
            <textarea id="kb-answer" rows={4} value={form.answer} onChange={e => setForm(p => ({ ...p, answer: e.target.value }))} className={inputClass} placeholder={t('admin.adminLibraryAgents.theAnswerToThisQuestion')} required />
          </div>

          <div>
            <label className={labelClass}>Tags</label>
            <div className="flex gap-2 mb-2">
              <input type="text" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())} className={inputClass} placeholder="Add a tag..." />
              <button type="button" onClick={addTag} className="px-3 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 transition-colors">Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {form.tags?.map(t => (
                <span key={t} className="flex items-center gap-1 px-2 py-1 bg-brand-cream dark:bg-earth-700 rounded-lg text-xs text-brand-dark dark:text-brand-cream">
                  {t}
                  <button type="button" onClick={() => setForm(p => ({ ...p, tags: p.tags?.filter(x => x !== t) }))} className="text-brand-dark/50 dark:text-brand-cream/50 hover:text-red-600" aria-label={`Remove tag: ${t}`}>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 text-sm text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-earth-800 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="px-4 py-2 rounded-lg bg-brand-accent text-white text-sm font-medium hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2 transition-colors">
              {isSaving && <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />}
              Add Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ==================== Agents Tab ====================

function AgentsTab({
  agents,
  onEdit,
  onToggle,
  isTogglingId,
  token,
}: {
  agents: LibraryAgent[]
  onEdit: (agent: LibraryAgent) => void
  onToggle: (agent: LibraryAgent) => void
  isTogglingId: number | null
  token: string
}) {
  return (
    <div className="space-y-3">
      {agents.length === 0 && (
        <div className="text-center py-12 text-brand-dark/50 dark:text-brand-cream/70">
          <Bot className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
          <p>{t('admin.adminLibraryAgents.noAgentsFoundCreateOne')}</p>
        </div>
      )}
      {agents.map(agent => (
        <div
          key={agent.id}
          className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5 flex items-start gap-4"
        >
          {/* Avatar */}
          <div className={clsx(
            'w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-lg',
            'bg-brand-cream dark:bg-brand-surface text-brand-accent dark:text-brand-accent-light'
          )}>
            {agent.emoji || agent.initials || agent.name?.charAt(0) || '?'}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
                {agent.name}
              </h3>
              {agent.nickname && (
                <span className="text-sm text-brand-dark/50 dark:text-brand-cream/70 italic">
                  "{agent.nickname}"
                </span>
              )}
              <span className={clsx(
                'text-xs px-2 py-0.5 rounded-full font-medium',
                agent.is_active
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                  : 'bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-300'
              )}>
                {agent.is_active ? 'Active' : 'Disabled'}
              </span>
            </div>
            <p className="text-sm text-brand-accent dark:text-brand-accent-light">{agent.role}</p>
            <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-1 line-clamp-2">{agent.bio}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70 capitalize">
                {agent.personality}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70">
                {agent.department}
              </span>
              {agent.specialties.slice(0, 2).map(s => (
                <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark/50 dark:text-brand-cream/70">
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => onEdit(agent)}
              className="p-2 rounded-lg text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
              aria-label={`Edit ${agent.name}`}
              title="Edit agent"
            >
              <Edit2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              onClick={() => onToggle(agent)}
              disabled={isTogglingId === agent.id}
              className={clsx(
                'p-2 rounded-lg transition-colors',
                agent.is_active
                  ? 'text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20'
                  : 'text-brand-dark/40 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-700'
              )}
              aria-label={agent.is_active ? `Disable ${agent.name}` : `Enable ${agent.name}`}
              title={agent.is_active ? 'Disable' : 'Enable'}
            >
              {isTogglingId === agent.id ? (
                <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
              ) : agent.is_active ? (
                <ToggleRight className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ToggleLeft className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ==================== Conversations Tab ====================

function ConversationsTab({
  conversations,
  isLoading,
  onFilterChange,
  currentFilter,
}: {
  conversations: AgentConversation[]
  isLoading: boolean
  onFilterChange: (f: string) => void
  currentFilter: string
}) {
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const toggleExpand = (id: number) => {
    setExpandedId(prev => prev === id ? null : id)
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-brand-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: 'all', label: 'All' },
          { value: 'helpful', label: 'Helpful' },
          { value: 'not_helpful', label: 'Not Helpful' },
          { value: 'no_feedback', label: 'No Feedback' },
        ].map(f => (
          <button
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            className={clsx(
              'px-3 py-1.5 rounded-lg text-sm transition-colors',
              currentFilter === f.value
                ? 'bg-brand-accent text-white'
                : 'bg-brand-cream dark:bg-earth-800 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream/80 dark:hover:bg-earth-700'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {conversations.length === 0 && (
        <div className="text-center py-10 text-brand-dark/50 dark:text-brand-cream/70">
          <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
          <p>No conversations found.</p>
        </div>
      )}

      {conversations.map(conv => (
        <div
          key={conv.id}
          className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden"
        >
          <button
            onClick={() => toggleExpand(conv.id)}
            className="w-full p-4 flex items-start gap-3 text-left hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors"
            aria-expanded={expandedId === conv.id}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-xs font-medium text-brand-accent dark:text-brand-accent-light">
                  Agent #{conv.agent_id}
                </span>
                <span className="text-xs text-brand-dark/40 dark:text-brand-cream/70">
                  {new Date(conv.created_at).toLocaleDateString()} {new Date(conv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {conv.response_time_ms && (
                  <span className="text-xs text-brand-dark/40 dark:text-brand-cream/70 flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {conv.response_time_ms}ms
                  </span>
                )}
                {conv.helpful !== null && (
                  <span className={clsx(
                    'text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1',
                    conv.helpful
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                  )}>
                    {conv.helpful ? (
                      <><ThumbsUp className="w-3 h-3" aria-hidden="true" /> Helpful</>
                    ) : (
                      <><ThumbsDown className="w-3 h-3" aria-hidden="true" /> Not helpful</>
                    )}
                  </span>
                )}
                {conv.detected_intent && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70">
                    {conv.detected_intent.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
              <p className="text-sm text-brand-dark dark:text-brand-cream font-medium truncate">
                Q: {conv.user_message}
              </p>
            </div>
            {expandedId === conv.id ? (
              <ChevronUp className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70 flex-shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70 flex-shrink-0 mt-0.5" aria-hidden="true" />
            )}
          </button>
          {expandedId === conv.id && (
            <div className="px-4 pb-4 border-t border-brand-border dark:border-earth-700 pt-3 space-y-3">
              <div>
                <p className="text-xs font-medium text-brand-dark/50 dark:text-brand-cream/70 mb-1 uppercase tracking-wide">User asked:</p>
                <p className="text-sm text-brand-dark dark:text-brand-cream bg-brand-cream/50 dark:bg-earth-900/50 rounded-lg px-3 py-2">
                  {conv.user_message}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-brand-dark/50 dark:text-brand-cream/70 mb-1 uppercase tracking-wide">Agent responded:</p>
                <p className="text-sm text-brand-dark dark:text-brand-cream bg-brand-accent/5 dark:bg-brand-accent/10 rounded-lg px-3 py-2">
                  {conv.agent_response}
                </p>
              </div>
              {conv.feedback_note && (
                <div>
                  <p className="text-xs font-medium text-brand-dark/50 dark:text-brand-cream/70 mb-1 uppercase tracking-wide">Feedback note:</p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 italic">{conv.feedback_note}</p>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ==================== Knowledge Base Tab ====================

function KnowledgeTab({
  token,
  onEntryAdded,
}: {
  token: string
  onEntryAdded: () => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<KnowledgeBaseEntry[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || query.length < 2) return
    setIsSearching(true)
    setError(null)
    setHasSearched(true)
    try {
      const data = await searchKnowledgeBase(query, { limit: 20 }, token)
      setResults(data)
    } catch {
      setError('Search failed. Please try again.')
      setResults([])
    } finally {
      setIsSearching(false)
    }
  }

  const handleAddEntry = async (data: KnowledgeBaseCreateData) => {
    setIsSaving(true)
    try {
      await createKnowledgeBaseEntry(token, data)
      setShowForm(false)
      setSuccessMsg('Entry added successfully!')
      setTimeout(() => setSuccessMsg(null), SUCCESS_FEEDBACK_DURATION_MS)
      onEntryAdded()
    } catch (err) {
      setError('Failed to add entry. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {successMsg && (
        <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-sm px-4 py-3 rounded-lg flex items-center gap-2">
          <Check className="w-4 h-4" aria-hidden="true" />
          {successMsg}
        </div>
      )}

      {/* Actions bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1">
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search knowledge base..."
            aria-label="Search knowledge base"
            className="flex-1 px-3 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-cream/30 dark:bg-earth-900/50 text-sm text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:border-brand-accent"
          />
          <button type="submit" disabled={isSearching || query.length < 2} className="px-3 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 transition-colors">
            {isSearching ? <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" /> : <Search className="w-4 h-4" aria-hidden="true" />}
          </button>
        </form>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-brand-accent text-white rounded-lg text-sm font-medium hover:bg-brand-accent/90 transition-colors flex items-center gap-2 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Entry
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {hasSearched && results.length === 0 && !isSearching && !error && (
        <div className="text-center py-10 text-brand-dark/50 dark:text-brand-cream/70 text-sm">
          No entries found for "{query}".
        </div>
      )}

      {!hasSearched && (
        <div className="text-center py-8 text-brand-dark/50 dark:text-brand-cream/70 text-sm">
          <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" aria-hidden="true" />
          Search the knowledge base above, or add a new entry.
        </div>
      )}

      <div className="space-y-3">
        {results.map(entry => (
          <div key={entry.id} className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {entry.is_frequently_asked && (
                    <Star className="w-3.5 h-3.5 text-brand-accent flex-shrink-0" aria-label="Frequently asked" />
                  )}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70">
                    {entry.category}
                  </span>
                  {entry.department && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark/60 dark:text-brand-cream/70">
                      {entry.department}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-brand-dark dark:text-brand-cream">
                  {entry.question}
                </p>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                  {entry.answer}
                </p>
                {entry.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {entry.tags.map(t => (
                      <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-brand-cream dark:bg-earth-700 text-brand-dark/50 dark:text-brand-cream/70 flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" aria-hidden="true" /> {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <KBFormModal onSave={handleAddEntry} onClose={() => setShowForm(false)} isSaving={isSaving} />
      )}
    </div>
  )
}

// ==================== Analytics Tab ====================

function AnalyticsTab({ stats, isLoading }: { stats: AgentStats | null; isLoading: boolean }) {
  if (isLoading) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="h-28 bg-brand-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
        ))}
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="text-center py-10 text-brand-dark/50 dark:text-brand-cream/70 text-sm">
        <BarChart2 className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
        Unable to load analytics.
      </div>
    )
  }

  const helpRate = stats.avg_helpfulness_rate * 100

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total Agents" value={stats.total_agents} icon={Bot} sublabel={`${stats.active_agents} active`} />
        <StatCard label="Total Conversations" value={stats.total_conversations.toLocaleString()} icon={MessageCircle} />
        <StatCard label="Feedback Received" value={stats.total_feedback.toLocaleString()} icon={ThumbsUp} />
        <StatCard
          label="Avg Helpfulness Rate"
          value={`${helpRate.toFixed(1)}%`}
          icon={TrendingUp}
          sublabel={stats.total_feedback > 0 ? `Based on ${stats.total_feedback} ratings` : 'No feedback yet'}
        />
        <StatCard label="Knowledge Base Entries" value={stats.knowledge_base_entries.toLocaleString()} icon={BookOpen} />
        <StatCard label="Active Agents" value={stats.active_agents} icon={Users} />
      </div>

      {/* Helpfulness bar */}
      {stats.total_feedback > 0 && (
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-4">
            Overall Helpfulness
          </h3>
          <div className="flex items-center gap-3">
            <ThumbsUp className="w-4 h-4 text-green-600 flex-shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <div className="h-3 bg-brand-cream dark:bg-earth-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full transition-all"
                  style={{ width: `${Math.min(helpRate, 100)}%` }}
                  role="progressbar"
                  aria-valuenow={Math.round(helpRate)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            </div>
            <span className="text-sm font-semibold text-brand-dark dark:text-brand-cream w-12 text-right">
              {helpRate.toFixed(0)}%
            </span>
          </div>
          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-2">
            {stats.total_feedback} total ratings across all conversations
          </p>
        </div>
      )}

      <div className="bg-brand-cream dark:bg-brand-dark/20 border border-brand-border dark:border-earth-700 rounded-xl p-5">
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
          <strong className="text-brand-dark dark:text-brand-cream">Note:</strong> Per-agent analytics (conversation trends, top intents) are available via the API at{' '}
          <code className="text-xs bg-brand-cream dark:bg-earth-700 px-1 py-0.5 rounded">/library-agents/admin/{'{agent_id}'}/analytics</code>.
          Extended reporting dashboards are planned for a future release.
        </p>
      </div>
    </div>
  )
}

// ==================== Main Admin Page ====================

export default function AdminLibraryAgentsPage(): React.ReactElement {
  const { token } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('agents')
  const [agents, setAgents] = useState<LibraryAgent[]>([])
  const [isLoadingAgents, setIsLoadingAgents] = useState(true)
  const [agentsError, setAgentsError] = useState<string | null>(null)
  const [editingAgent, setEditingAgent] = useState<LibraryAgent | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [isSavingAgent, setIsSavingAgent] = useState(false)
  const [isTogglingId, setIsTogglingId] = useState<number | null>(null)
  const [conversations, setConversations] = useState<AgentConversation[]>([])
  const [isLoadingConvs, setIsLoadingConvs] = useState(false)
  const [convFilter, setConvFilter] = useState('all')
  const [stats, setStats] = useState<AgentStats | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(false)
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(null), SUCCESS_FEEDBACK_DURATION_MS)
  }

  // Load agents
  useEffect(() => {
    if (!token) return
    const load = async () => {
      try {
        const data = await getAgents(token, { is_active: undefined })
        setAgents(data)
      } catch {
        setAgentsError('Unable to load agents.')
      } finally {
        setIsLoadingAgents(false)
      }
    }
    void load()
  }, [token])

  // Load stats when analytics tab active
  useEffect(() => {
    if (activeTab !== 'analytics' || !token) return
    const load = async () => {
      setIsLoadingStats(true)
      try {
        const s = await getAgentStats(token)
        setStats(s)
      } catch {
        // non-critical
      } finally {
        setIsLoadingStats(false)
      }
    }
    void load()
  }, [activeTab, token])

  // Load conversations when tab is active
  useEffect(() => {
    if (activeTab !== 'conversations' || !token) return
    const load = async () => {
      setIsLoadingConvs(true)
      try {
        const filter: { helpful?: boolean } = {}
        if (convFilter === 'helpful') filter.helpful = true
        else if (convFilter === 'not_helpful') filter.helpful = false
        // 'all' and 'no_feedback' handled server-side but we do basic client filter
        const result = await getConversations(token, { per_page: 50, ...filter })
        let convs = result.conversations
        if (convFilter === 'no_feedback') {
          convs = convs.filter(c => c.helpful === null)
        }
        setConversations(convs)
      } catch {
        setConversations([])
      } finally {
        setIsLoadingConvs(false)
      }
    }
    void load()
  }, [activeTab, token, convFilter])

  const handleSaveAgent = async (data: AgentCreateData) => {
    if (!token) return
    setIsSavingAgent(true)
    setGlobalError(null)
    try {
      if (editingAgent) {
        const updated = await updateAgent(token, editingAgent.id, data)
        setAgents(prev => prev.map(a => a.id === editingAgent.id ? updated : a))
        showSuccess(`${updated.name} updated successfully.`)
      } else {
        const created = await createAgent(token, data)
        setAgents(prev => [...prev, created])
        showSuccess(`${created.name} created successfully.`)
      }
      setEditingAgent(null)
      setShowCreateForm(false)
    } catch (err) {
      setGlobalError('Failed to save agent. Please try again.')
    } finally {
      setIsSavingAgent(false)
    }
  }

  const handleToggle = async (agent: LibraryAgent) => {
    if (!token) return
    setIsTogglingId(agent.id)
    try {
      const updated = await toggleAgentStatus(token, agent.id, !agent.is_active)
      setAgents(prev => prev.map(a => a.id === agent.id ? { ...a, is_active: updated.is_active } : a))
      showSuccess(`${agent.name} ${updated.is_active ? 'enabled' : 'disabled'}.`)
    } catch {
      setGlobalError(`Failed to toggle ${agent.name}'s status.`)
    } finally {
      setIsTogglingId(null)
    }
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'agents', label: 'Agents', icon: Bot },
    { id: 'conversations', label: 'Conversations', icon: MessageCircle },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Library AI Agents
          </h1>
          <p className="text-brand-dark/60 dark:text-brand-cream/70 mt-1 text-sm">
            Manage AI agents, knowledge base, and review conversation analytics.
          </p>
        </div>
        {activeTab === 'agents' && (
          <button
            onClick={() => { setEditingAgent(null); setShowCreateForm(true) }}
            className="px-4 py-2 bg-brand-accent text-white rounded-xl font-medium hover:bg-brand-accent/90 transition-colors flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Agent
          </button>
        )}
      </div>

      {/* Global messages */}
      {globalError && (
        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          {globalError}
          <button onClick={() => setGlobalError(null)} className="ml-auto text-red-400 hover:text-red-600" aria-label="Dismiss error">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          {successMsg}
        </div>
      )}

      {/* Tabs */}
      <nav className="flex gap-1 border-b border-brand-border dark:border-earth-700" aria-label="Admin sections">
        {tabs.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                activeTab === tab.id
                  ? 'border-brand-accent text-brand-accent dark:text-brand-accent-light'
                  : 'border-transparent text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream hover:border-brand-border dark:hover:border-earth-600'
              )}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          )
        })}
      </nav>

      {/* Tab content */}
      <div>
        {activeTab === 'agents' && (
          <>
            {isLoadingAgents ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-28 bg-brand-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
                ))}
              </div>
            ) : agentsError ? (
              <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-xl">
                {agentsError}
              </div>
            ) : (
              <AgentsTab
                agents={agents}
                onEdit={(a) => { setEditingAgent(a); setShowCreateForm(true) }}
                onToggle={handleToggle}
                isTogglingId={isTogglingId}
                token={token || ''}
              />
            )}
          </>
        )}

        {activeTab === 'conversations' && (
          <ConversationsTab
            conversations={conversations}
            isLoading={isLoadingConvs}
            onFilterChange={setConvFilter}
            currentFilter={convFilter}
          />
        )}

        {activeTab === 'knowledge' && token && (
          <KnowledgeTab
            token={token}
            onEntryAdded={() => {
              // Could refresh stats
            }}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsTab stats={stats} isLoading={isLoadingStats} />
        )}
      </div>

      {/* Agent form modal */}
      {(showCreateForm || editingAgent) && (
        <AgentFormModal
          agent={editingAgent}
          onSave={handleSaveAgent}
          onClose={() => { setShowCreateForm(false); setEditingAgent(null) }}
          isSaving={isSavingAgent}
        />
      )}
    </div>
  )
}
