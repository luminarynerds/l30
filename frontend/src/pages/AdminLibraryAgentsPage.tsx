import { useState, useEffect } from 'react'
import {
  Bot, Plus, BarChart2, MessageCircle, BookOpen,
  AlertCircle, Check, X
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { SUCCESS_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import {
  getAgents,
  createAgent,
  updateAgent,
  toggleAgentStatus,
  getAgentStats,
  getConversations,
} from '../api/library-agents-api'
import type {
  LibraryAgent,
  AgentCreateData,
  AgentStats,
  AgentConversation,
} from '../api/library-agents-api'
import { useAuth } from '../contexts/AuthContext'

import { clean } from '@/lib/utils'
import { AdminShell } from '../components/shells'
import { t } from '@/i18n'
import { AgentFormModal } from '../components/library-agents/AgentFormModal'
import { AgentsTab } from '../components/library-agents/AgentsTab'
import { ConversationsTab } from '../components/library-agents/ConversationsTab'
import { KnowledgeTab } from '../components/library-agents/KnowledgeTab'
import { AnalyticsTab } from '../components/library-agents/AnalyticsTab'

type Tab = 'agents' | 'conversations' | 'knowledge' | 'analytics'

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

  useEffect(() => {
    if (!token) return
    const load = async () => {
      try {
        const data = await getAgents(token, clean({ is_active: undefined }))
        setAgents(data)
      } catch {
        setAgentsError('Unable to load agents.')
      } finally {
        setIsLoadingAgents(false)
      }
    }
    void load()
  }, [token])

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

  useEffect(() => {
    if (activeTab !== 'conversations' || !token) return
    const load = async () => {
      setIsLoadingConvs(true)
      try {
        const filter: { helpful?: boolean } = {}
        if (convFilter === 'helpful') filter.helpful = true
        else if (convFilter === 'not_helpful') filter.helpful = false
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
    } catch (_err) {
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
    <AdminShell
      title="Library AI Agents"
      subtitle="Manage AI agents, knowledge base, and review conversation analytics."
      icon={<Bot className="w-7 h-7 text-lsc-orange" />}
      actions={activeTab === 'agents' ? (
        <button
          onClick={() => { setEditingAgent(null); setShowCreateForm(true) }}
          className="px-4 py-2 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Agent
        </button>
      ) : undefined}
    >
    <div className="space-y-6">
      {globalError && (
        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          {globalError}
          <button onClick={() => setGlobalError(null)} className="ml-auto text-red-400 hover:text-red-600" aria-label={t('aria.adminLibraryAgents.dismissError')}>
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

      <nav className="flex gap-1 border-b border-lsc-border dark:border-earth-700" aria-label={t('aria.adminLibraryAgents.adminSections')}>
        {tabs.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                activeTab === tab.id
                  ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                  : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:border-lsc-border dark:hover:border-earth-600'
              )}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          )
        })}
      </nav>

      <div>
        {activeTab === 'agents' && (
          <>
            {isLoadingAgents ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-28 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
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

      {(showCreateForm || editingAgent) && (
        <AgentFormModal
          agent={editingAgent}
          onSave={handleSaveAgent}
          onClose={() => { setShowCreateForm(false); setEditingAgent(null) }}
          isSaving={isSavingAgent}
        />
      )}
    </div>
    </AdminShell>
  )
}
