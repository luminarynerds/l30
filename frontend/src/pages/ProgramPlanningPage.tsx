import { useState, useRef, useCallback, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listTemplates,
  getTemplate,
  createTemplate,
  deleteTemplate,
  createTemplateFromProgram,
  createPlan,
  getPlanByProgram,
  getSuccessMetrics,
  getMarketingReminders,
  updateMarketingMilestone,
  type ProgramTemplateListItem,
  type ProgramTemplate,
  type ProgramMarketingMilestone,
} from '../api/program-planning-api'
import { getEvents, type Event } from '../api/events-api'
import {
  Shield, Plus, Copy, Trash2, FileText, DollarSign, Package,
  Calendar, Users, ClipboardCheck, BarChart3, Bell, ChevronDown, ChevronRight,
  Search, Star, Clock, Target, Loader2, BookOpen, X, Check, MessageSquareText,
  Download, LayoutGrid
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useTranslation} from '@/i18n'
import FocusTrap from 'focus-trap-react'
import ConfirmDialog from "@/components/ConfirmDialog"
import { clean } from '@/lib/utils'
import { AdminShell } from '../components/shells/AdminShell'

const TEMPLATE_CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'summer_reading', label: 'Summer Reading' },
  { value: 'storytime', label: 'Storytime' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'book_club', label: 'Book Club' },
  { value: 'stem', label: 'STEM' },
  { value: 'arts_crafts', label: 'Arts & Crafts' },
  { value: 'technology', label: 'Technology' },
  { value: 'outreach', label: 'Outreach' },
  { value: 'lecture', label: 'Lecture' },
  { value: 'performance', label: 'Performance' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'community', label: 'Community' },
  { value: 'other', label: 'Other' },
]

const AUDIENCES = [
  'children', 'teen', 'adult', 'senior', 'family', 'all_ages',
]

const PROGRAM_TYPES = [
  'storytime', 'workshop', 'book_club', 'lecture', 'performance',
  'educational', 'recreational', 'outreach', 'technology', 'arts_crafts',
  'stem', 'music', 'other',
]

type ActiveTab = 'templates' | 'plans' | 'reminders' | 'metrics'

const TAB_DEFINITIONS = [
  { key: 'templates' as const, label: 'Template Library', icon: BookOpen },
  { key: 'plans' as const, label: 'Program Plans', icon: FileText },
  { key: 'reminders' as const, label: 'Marketing Reminders', icon: Bell },
  { key: 'metrics' as const, label: 'Success Metrics', icon: BarChart3 },
] as const

const TAB_KEYS: ActiveTab[] = TAB_DEFINITIONS.map(t => t.key)

export default function ProgramPlanningPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<ActiveTab>('templates')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const handleTabKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TAB_KEYS.indexOf(activeTab)
    let newIndex: number | null = null

    switch (e.key) {
      case 'ArrowRight':
        newIndex = (currentIndex + 1) % TAB_KEYS.length
        break
      case 'ArrowLeft':
        newIndex = (currentIndex - 1 + TAB_KEYS.length) % TAB_KEYS.length
        break
      case 'Home':
        newIndex = 0
        break
      case 'End':
        newIndex = TAB_KEYS.length - 1
        break
      default:
        return
    }

    e.preventDefault()
    const newKey = TAB_KEYS[newIndex]
    if (newKey) {
      setActiveTab(newKey)
      tabRefs.current[newIndex]?.focus()
    }
  }, [activeTab])

  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<ProgramTemplate | null>(null)
  const [showCopyFromProgramModal, setShowCopyFromProgramModal] = useState(false)

  if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-4" />
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Staff-Only Area</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">{t('programPlanning.staffOrAdminAccessRequired')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <ClipboardCheck className="w-8 h-8 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Program Planning Tools
            </h1>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Your program planning toolkit. Reuse what worked, track what you need, and see what made a difference.
          </p>
        </div>

        {/* Quick Stats */}
        <QuickStats />

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 border-b border-lsc-border dark:border-earth-700" role="tablist" onKeyDown={handleTabKeyDown}>
          {TAB_DEFINITIONS.map((tab, index) => (
            <button
              key={tab.key}
              ref={el => { tabRefs.current[index] = el }}
              id={`tab-${tab.key}`}
              role="tab"
              aria-selected={activeTab === tab.key}
              aria-controls={`tabpanel-${tab.key}`}
              tabIndex={activeTab === tab.key ? 0 : -1}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-earth-600 text-earth-700 dark:border-earth-400 dark:text-earth-300'
                  : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div role="tabpanel" id={`tabpanel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
          {activeTab === 'templates' && (
            <TemplateLibraryTab
              categoryFilter={categoryFilter}
              setCategoryFilter={setCategoryFilter}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              showCreateModal={showCreateModal}
              setShowCreateModal={setShowCreateModal}
              selectedTemplate={selectedTemplate}
              setSelectedTemplate={setSelectedTemplate}
              showCopyFromProgramModal={showCopyFromProgramModal}
              setShowCopyFromProgramModal={setShowCopyFromProgramModal}
            />
          )}
          {activeTab === 'plans' && <ProgramPlansTab />}
          {activeTab === 'reminders' && <MarketingRemindersTab />}
          {activeTab === 'metrics' && <SuccessMetricsTab />}
        </div>
      </div>
    </div>
  )
}

// ==================== Quick Stats ====================

function QuickStats() {
  const { data: templates } = useQuery({
    queryKey: ['program-templates', '', true],
    queryFn: () => listTemplates({ active_only: true }),
    staleTime: 60_000,
  })

  const { data: reminders } = useQuery({
    queryKey: ['marketing-reminders', 7],
    queryFn: () => getMarketingReminders(7),
    staleTime: 60_000,
  })

  const { data: metrics } = useQuery({
    queryKey: ['success-metrics'],
    queryFn: () => getSuccessMetrics({ limit: 100 }),
    staleTime: 60_000,
  })

  const overdueCount = reminders?.filter(r => new Date(r.due_date) <= new Date()).length ?? 0

  const stats = [
    { label: 'Templates', value: templates?.length ?? 0, icon: BookOpen, color: 'text-lsc-orange dark:text-lsc-orange-light' },
    { label: 'Upcoming Reminders', value: reminders?.length ?? 0, icon: Bell, color: 'text-amber-600' },
    { label: 'Overdue Tasks', value: overdueCount, icon: Clock, color: 'text-red-500' },
    { label: 'Programs Tracked', value: metrics?.programs?.length ?? 0, icon: Target, color: 'text-green-600' },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {stats.map(stat => (
        <div key={stat.label} className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 mb-1">
            <stat.icon className={`w-4 h-4 ${stat.color}`} />
            <span className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/70 uppercase tracking-wide">
              {stat.label}
            </span>
          </div>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stat.value}</p>
        </div>
      ))}
    </div>
  )
}

// ==================== Template Library Tab ====================

function TemplateLibraryTab({
  categoryFilter, setCategoryFilter,
  searchQuery, setSearchQuery,
  showCreateModal, setShowCreateModal,
  selectedTemplate, setSelectedTemplate,
  showCopyFromProgramModal, setShowCopyFromProgramModal,
}: {
  categoryFilter: string
  setCategoryFilter: (v: string) => void
  searchQuery: string
  setSearchQuery: (v: string) => void
  showCreateModal: boolean
  setShowCreateModal: (v: boolean) => void
  selectedTemplate: ProgramTemplate | null
  setSelectedTemplate: (v: ProgramTemplate | null) => void
  showCopyFromProgramModal: boolean
  setShowCopyFromProgramModal: (v: boolean) => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const { data: templates, isLoading } = useQuery({
    queryKey: ['program-templates', categoryFilter, true],
    queryFn: () => listTemplates(clean({ category: categoryFilter || undefined, active_only: true })),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTemplate(id),
    onSuccess: () => {
      toast.success(t('toast.programPlanning.templateDeactivated'))
      queryClient.invalidateQueries({ queryKey: ['program-templates'] })
    },
    onError: () => toast.error(t('programPlanning.failedToDeleteTemplate')),
  })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  const filteredTemplates = templates?.filter(t =>
    !searchQuery || t.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) ?? []

  return (
    <div>
      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          <input
            type="text"
            placeholder={t('placeholder.programPlanning.searchTemplates')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
        >
          {TEMPLATE_CATEGORIES.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <button
          onClick={() => setShowCopyFromProgramModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
        >
          <Copy className="w-4 h-4" />
          Copy from Program
        </button>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-600 text-white hover:bg-earth-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Template
        </button>
      </div>

      {/* Templates Grid */}
      <div aria-live="polite">
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-earth-600 dark:text-earth-200" />
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <FileText className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">{t('programPlanning.noTemplatesFoundCreateOne')}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              onView={async () => {
                const full = await getTemplate(template.id)
                setSelectedTemplate(full)
              }}
              onDelete={() => {
                setPendingAction(() => () => deleteMutation.mutate(template.id))
                setConfirmOpen(true)
              }}
            />
          ))}
        </div>
      )}
      </div>

      {/* Create Template Modal */}
      {showCreateModal && (
        <CreateTemplateModal onClose={() => setShowCreateModal(false)} />
      )}

      {/* Copy From Program Modal */}
      {showCopyFromProgramModal && (
        <CopyFromProgramModal onClose={() => setShowCopyFromProgramModal(false)} />
      )}

      {/* Template Detail Modal */}
      {selectedTemplate && (
        <TemplateDetailModal
          template={selectedTemplate}
          onClose={() => setSelectedTemplate(null)}
        />
      )}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Deactivate this template?"
        message="The template will no longer be available for use."
        confirmText="Deactivate"
        confirmVariant="warning"
        onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null) }}
      />
    </div>
  )
}

// ==================== Template Card ====================

function TemplateCard({
  template,
  onView,
  onDelete,
}: {
  template: ProgramTemplateListItem
  onView: () => void
  onDelete: () => void
}) {
  const categoryLabel = TEMPLATE_CATEGORIES.find(c => c.value === template.category)?.label || template.category

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-5 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
          {categoryLabel}
        </span>
        <button
          onClick={onDelete}
          className="text-lsc-dark/40 hover:text-red-500 dark:text-lsc-cream/70 dark:hover:text-red-400 transition-colors"
          aria-label={`Deactivate ${template.name}`}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
        {template.name}
      </h3>

      {template.description && (
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-3 line-clamp-2" title={template.description}>
          {template.description}
        </p>
      )}

      <div className="flex flex-wrap gap-2 mb-4 text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {template.target_audience}
        </span>
        <span className="flex items-center gap-1">
          <Star className="w-3 h-3" />
          Used {template.times_used}x
        </span>
      </div>

      <button
        onClick={onView}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm bg-earth-50 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:hover:bg-earth-600 transition-colors"
      >
        View Details
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  )
}

// ==================== Template Detail Modal ====================

function TemplateDetailModal({
  template,
  onClose,
}: {
  template: ProgramTemplate
  onClose: () => void
}) {
  const previousActiveElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    previousActiveElement.current = document.activeElement as HTMLElement
    return () => { previousActiveElement.current?.focus() }
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
  }, [onClose])

  const queryClient = useQueryClient()
  const [showUseForm, setShowUseForm] = useState(false)
  const [programId, setProgramId] = useState('')
  const [planningNotes, setPlanningNotes] = useState('')

  const useTemplateMutation = useMutation({
    mutationFn: (data: { program_id: number; template_id: number; planning_notes?: string }) =>
      createPlan(data),
    onSuccess: () => {
      toast.success('Plan created from template')
      queryClient.invalidateQueries({ queryKey: ['program-templates'] })
      onClose()
    },
    onError: () => toast.error('Failed to create plan from template'),
  })

  const handleUseTemplate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!programId) return
    useTemplateMutation.mutate({
      program_id: parseInt(programId),
      template_id: template.id,
      ...(planningNotes.trim() ? { planning_notes: planningNotes.trim() } : {}),
    })
  }

  return (
    <FocusTrap
      focusTrapOptions={{
        allowOutsideClick: false,
        escapeDeactivates: false,
        returnFocusOnDeactivate: true,
      }}
    >
    <div
      className="fixed inset-0 z-50"
      role="presentation"
      onKeyDown={handleKeyDown}
    >
      <div className="fixed inset-0 bg-black/50" aria-hidden="true" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-detail-title"
        className="bg-lsc-white dark:bg-earth-800 rounded-xl w-full max-w-3xl max-h-[85vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex justify-between items-center">
          <h2 id="template-detail-title" className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">{template.name}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700">
            <X className="w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/70" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <InfoCard icon={Users} label="Audience" value={template.target_audience} />
            <InfoCard icon={Clock} label="Duration" value={`${template.default_duration_minutes} min`} />
            <InfoCard icon={Target} label="Capacity" value={template.recommended_capacity?.toString() ?? 'No limit'} />
            <InfoCard icon={DollarSign} label="Est. Budget" value={template.estimated_budget ? `$${template.estimated_budget}` : 'N/A'} />
          </div>

          {template.description && (
            <div>
              <h3 className="text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/70 uppercase mb-1">Description</h3>
              <p className="text-lsc-dark dark:text-lsc-cream">{template.description}</p>
            </div>
          )}

          {/* Budget Items */}
          {template.template_budget_items.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/70 uppercase mb-2">
                <DollarSign className="w-4 h-4" /> Budget Items ({template.template_budget_items.length})
              </h3>
              <div className="space-y-1">
                {template.template_budget_items.map(item => (
                  <div key={item.id} className="flex justify-between items-center py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                    <span className="text-sm text-lsc-dark dark:text-lsc-cream">{item.description}</span>
                    <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">${item.estimated_amount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Supply Items */}
          {template.template_supply_items.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/70 uppercase mb-2">
                <Package className="w-4 h-4" /> Supply Checklist ({template.template_supply_items.length})
              </h3>
              <div className="space-y-1">
                {template.template_supply_items.map(item => (
                  <div key={item.id} className="flex justify-between items-center py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                    <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                      {item.item_name} (x{item.quantity})
                    </span>
                    {item.estimated_cost && (
                      <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">~${item.estimated_cost}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Marketing Milestones */}
          {template.template_marketing_milestones.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/70 uppercase mb-2">
                <Calendar className="w-4 h-4" /> Marketing Timeline ({template.template_marketing_milestones.length})
              </h3>
              <div className="space-y-1">
                {template.template_marketing_milestones.map(m => (
                  <div key={m.id} className="flex justify-between items-center py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                    <span className="text-sm text-lsc-dark dark:text-lsc-cream">{m.description}</span>
                    <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">{m.days_before_program}d before</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Equipment & Volunteers */}
          <div className="grid grid-cols-2 gap-4">
            {template.equipment_needed && template.equipment_needed.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/70 uppercase mb-2">Equipment Needed</h3>
                <div className="flex flex-wrap gap-1">
                  {template.equipment_needed.map(e => (
                    <span key={e} className="px-2 py-0.5 rounded-full text-xs bg-earth-100 dark:bg-earth-800 text-lsc-orange dark:text-lsc-orange-light/80">
                      {e}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {template.volunteer_roles_needed && template.volunteer_roles_needed.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/70 uppercase mb-2">
                  Volunteer Roles ({template.volunteers_needed} needed)
                </h3>
                <div className="flex flex-wrap gap-1">
                  {template.volunteer_roles_needed.map(r => (
                    <span key={r} className="px-2 py-0.5 rounded-full text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200">
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Use This Template */}
          <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
            {!showUseForm ? (
              <button
                type="button"
                onClick={() => setShowUseForm(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-earth-600 text-white hover:bg-earth-700 transition-colors font-medium"
              >
                <ClipboardCheck className="w-5 h-5" />
                Use This Template
              </button>
            ) : (
              <form onSubmit={handleUseTemplate} className="space-y-3">
                <div>
                  <label htmlFor="use-template-program-id" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Program to apply this template to *
                  </label>
                  <input
                    id="use-template-program-id"
                    type="number"
                    required
                    min={1}
                    value={programId}
                    onChange={e => setProgramId(e.target.value)}
                    placeholder="Program ID"
                    className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label htmlFor="use-template-planning-notes" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Planning Notes
                  </label>
                  <textarea
                    id="use-template-planning-notes"
                    rows={2}
                    value={planningNotes}
                    onChange={e => setPlanningNotes(e.target.value)}
                    placeholder="Optional notes for this plan..."
                    className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowUseForm(false); setProgramId(''); setPlanningNotes('') }}
                    className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!programId || useTemplateMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-600 text-white hover:bg-earth-700 disabled:opacity-50"
                  >
                    {useTemplateMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                    <ClipboardCheck className="w-4 h-4" />
                    Create Plan
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
    </FocusTrap>
  )
}

function InfoCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="bg-earth-50 dark:bg-earth-700 rounded-lg p-3">
      <div className="flex items-center gap-1 text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mb-1">
        <Icon className="w-3 h-3" />
        {label}
      </div>
      <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{value}</p>
    </div>
  )
}

// ==================== Form Section (collapsible) ====================

function FormSection({ title, defaultOpen = true, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border border-lsc-border dark:border-earth-700 rounded-lg">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700 rounded-lg"
        aria-expanded={open}
      >
        {title}
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-4 pb-4 space-y-4">{children}</div>}
    </div>
  )
}

// ==================== Create Template Modal ====================

function CreateTemplateModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const previousActiveElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    previousActiveElement.current = document.activeElement as HTMLElement
    return () => { previousActiveElement.current?.focus() }
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
  }, [onClose])

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'workshop',
    target_audience: 'all_ages',
    program_type: 'workshop',
    default_duration_minutes: 60,
    recommended_capacity: '',
    registration_required: false,
    estimated_budget: '',
    volunteers_needed: 0,
    marketing_lead_days: 14,
  })

  const createMutation = useMutation({
    mutationFn: (data: Parameters<typeof createTemplate>[0]) => createTemplate(data),
    onSuccess: () => {
      toast.success(t('toast.adminBanTracker.templateCreated'))
      queryClient.invalidateQueries({ queryKey: ['program-templates'] })
      onClose()
    },
    onError: () => toast.error(t('programPlanning.failedToCreateTemplate')),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate({
      ...formData,
      recommended_capacity: formData.recommended_capacity ? parseInt(formData.recommended_capacity) : null,
      estimated_budget: formData.estimated_budget ? parseFloat(formData.estimated_budget) : null,
    } as Parameters<typeof createTemplate>[0])
  }

  return (
    <FocusTrap
      focusTrapOptions={{
        allowOutsideClick: false,
        escapeDeactivates: false,
        returnFocusOnDeactivate: true,
      }}
    >
    <div
      className="fixed inset-0 z-50"
      role="presentation"
      onKeyDown={handleKeyDown}
    >
      <div className="fixed inset-0 bg-black/50" aria-hidden="true" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-template-title"
        className="bg-lsc-white dark:bg-earth-800 rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex justify-between items-center">
          <h2 id="create-template-title" className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">New Template</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Section 1: Basic Info (always visible) */}
          <div className="space-y-4">
            <div>
              <label htmlFor="template-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Name *</label>
              <input
                id="template-name"
                type="text"
                required
                value={formData.name}
                onChange={e => setFormData(d => ({ ...d, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>

            <div>
              <label htmlFor="template-description" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Description</label>
              <textarea
                id="template-description"
                rows={3}
                value={formData.description}
                onChange={e => setFormData(d => ({ ...d, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>

            <div>
              <label htmlFor="template-category" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Category *</label>
              <select
                id="template-category"
                value={formData.category}
                onChange={e => setFormData(d => ({ ...d, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              >
                {TEMPLATE_CATEGORIES.filter(c => c.value).map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 2: Audience & Type (collapsible, default open) */}
          <FormSection title="Audience & Type" defaultOpen={true}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="template-audience" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Audience</label>
                <select
                  id="template-audience"
                  value={formData.target_audience}
                  onChange={e => setFormData(d => ({ ...d, target_audience: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                >
                  {AUDIENCES.map(a => (
                    <option key={a} value={a}>{a.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="template-program-type" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Program Type</label>
                <select
                  id="template-program-type"
                  value={formData.program_type}
                  onChange={e => setFormData(d => ({ ...d, program_type: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                >
                  {PROGRAM_TYPES.map(t => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="template-duration" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Duration (min)</label>
              <input
                id="template-duration"
                type="number"
                min={15}
                max={480}
                value={formData.default_duration_minutes}
                onChange={e => setFormData(d => ({ ...d, default_duration_minutes: parseInt(e.target.value) || 60 }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
          </FormSection>

          {/* Section 3: Capacity & Resources (collapsible, default collapsed) */}
          <FormSection title="Capacity & Resources" defaultOpen={false}>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label htmlFor="template-capacity" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Capacity</label>
                <input
                  id="template-capacity"
                  type="number"
                  min={1}
                  value={formData.recommended_capacity}
                  onChange={e => setFormData(d => ({ ...d, recommended_capacity: e.target.value }))}
                  placeholder={t('placeholder.programPlanning.unlimited')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label htmlFor="template-budget" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Est. Budget ($)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={formData.estimated_budget}
                  onChange={e => setFormData(d => ({ ...d, estimated_budget: e.target.value }))}
                  placeholder={t('placeholder.staff.000')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label htmlFor="template-volunteers" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Volunteers</label>
                <input
                  id="template-volunteers"
                  type="number"
                  min={0}
                  value={formData.volunteers_needed}
                  onChange={e => setFormData(d => ({ ...d, volunteers_needed: parseInt(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="template-registration-required"
                type="checkbox"
                checked={formData.registration_required}
                onChange={e => setFormData(d => ({ ...d, registration_required: e.target.checked }))}
                className="rounded border-lsc-border text-earth-600 dark:text-earth-200"
              />
              <label htmlFor="template-registration-required" className="text-sm text-lsc-dark dark:text-lsc-cream">Registration required</label>
            </div>

            <div>
              <label htmlFor="template-marketing-lead-days" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Marketing lead days</label>
              <input
                id="template-marketing-lead-days"
                type="number"
                min={0}
                value={formData.marketing_lead_days}
                onChange={e => setFormData(d => ({ ...d, marketing_lead_days: parseInt(e.target.value) || 14 }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
          </FormSection>

          <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-600 text-white hover:bg-earth-700 disabled:opacity-50"
            >
              {createMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Create Template
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
    </FocusTrap>
  )
}

// ==================== Copy From Program Modal ====================

function CopyFromProgramModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const previousActiveElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    previousActiveElement.current = document.activeElement as HTMLElement
    return () => { previousActiveElement.current?.focus() }
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
  }, [onClose])

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProgram, setSelectedProgram] = useState<{ id: number; title: string; date: string; category: string | null } | null>(null)
  const [showDropdown, setShowDropdown] = useState(false)
  const [searchResults, setSearchResults] = useState<Event[]>([])
  const [searching, setSearching] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Click-outside detection
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      setShowDropdown(false)
      return
    }
    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        const result = await getEvents({ search: searchQuery.trim(), upcoming: false, per_page: 15 })
        setSearchResults(result.data)
        setShowDropdown(true)
      } catch {
        setSearchResults([])
      } finally {
        setSearching(false)
      }
    }, 300)
    return () => { clearTimeout(timer); setSearching(false) }
  }, [searchQuery])

  const copyMutation = useMutation({
    mutationFn: () => createTemplateFromProgram(selectedProgram!.id, templateName),
    onSuccess: () => {
      toast.success(t('programPlanning.templateCreatedFromProgram'))
      queryClient.invalidateQueries({ queryKey: ['program-templates'] })
      onClose()
    },
    onError: () => toast.error(t('programPlanning.failedToCreateTemplateFrom')),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProgram) return
    copyMutation.mutate()
  }

  const handleSelectProgram = (event: Event) => {
    setSelectedProgram({
      id: event.id,
      title: event.title,
      date: event.start_time,
      category: event.category ?? null,
    })
    setSearchQuery('')
    setShowDropdown(false)
    setSearchResults([])
  }

  const handleClearSelection = () => {
    setSelectedProgram(null)
    setTimeout(() => searchInputRef.current?.focus(), 0)
  }

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    } catch {
      return iso
    }
  }

  return (
    <FocusTrap
      focusTrapOptions={{
        allowOutsideClick: false,
        escapeDeactivates: false,
        returnFocusOnDeactivate: true,
      }}
    >
    <div
      className="fixed inset-0 z-50"
      role="presentation"
      onKeyDown={handleKeyDown}
    >
      <div className="fixed inset-0 bg-black/50" aria-hidden="true" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="copy-from-program-title"
        className="bg-lsc-white dark:bg-earth-800 rounded-xl w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex justify-between items-center">
          <h2 id="copy-from-program-title" className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream">{t('programPlanning.copyFromPastProgram')}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
            Create a template from a successful past program. Budget, supplies, and marketing timeline will be copied.
          </p>
          <div ref={dropdownRef} className="relative">
            <label htmlFor="copy-program-search" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Program *</label>
            {selectedProgram ? (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900">
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-sm text-lsc-dark dark:text-lsc-cream truncate block">{selectedProgram.title}</span>
                  <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                    {formatDate(selectedProgram.date)}
                    {selectedProgram.category && ` · ${selectedProgram.category}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="p-0.5 rounded hover:bg-earth-200 dark:hover:bg-earth-700 flex-shrink-0"
                  aria-label="Clear selected program"
                >
                  <X className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60" />
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 pointer-events-none" />
                  <input
                    id="copy-program-search"
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onFocus={() => { if (searchResults.length) setShowDropdown(true) }}
                    placeholder="Search past programs..."
                    autoComplete="off"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                  {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 motion-safe:animate-spin text-lsc-dark/40 dark:text-lsc-cream/40" />}
                </div>
                {showDropdown && (
                  <ul
                    role="listbox"
                    aria-live="polite"
                    className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 shadow-lg z-10"
                  >
                    {searchResults.length === 0 ? (
                      <li className="px-3 py-2 text-sm text-lsc-dark/50 dark:text-lsc-cream/50">No programs found</li>
                    ) : (
                      searchResults.map(ev => (
                        <li
                          key={ev.id}
                          role="option"
                          aria-selected={false}
                          onClick={() => handleSelectProgram(ev)}
                          className="px-3 py-2 cursor-pointer hover:bg-earth-100 dark:hover:bg-earth-700 border-b last:border-b-0 border-earth-100 dark:border-earth-800"
                        >
                          <span className="font-medium text-sm text-lsc-dark dark:text-lsc-cream block truncate">{ev.title}</span>
                          <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                            {formatDate(ev.start_time)}
                            {ev.category && ` · ${ev.category}`}
                          </span>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </>
            )}
          </div>
          <div>
            <label htmlFor="copy-template-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Template Name *</label>
            <input
              id="copy-template-name"
              type="text"
              required
              value={templateName}
              onChange={e => setTemplateName(e.target.value)}
              placeholder={t('placeholder.programPlanning.egSummerReading2026')}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedProgram || !templateName.trim() || copyMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-600 text-white hover:bg-earth-700 disabled:opacity-50"
            >
              {copyMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              <Copy className="w-4 h-4" />
              Create Template
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
    </FocusTrap>
  )
}


// ==================== Status Badge Helper ====================

function StatusBadge({ status, colorMap }: { status: string; colorMap?: Record<string, string> }) {
  const defaultColors: Record<string, string> = {
    confirmed: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    completed: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    received: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    on_hand: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    paid: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
    requested: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
    needed: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
    ordered: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
    declined: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
    no_show: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
    overdue: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
    unavailable: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
  }
  const colors = { ...defaultColors, ...colorMap }
  const cls = colors[status] ?? 'bg-earth-100 text-earth-700 dark:bg-earth-700 dark:text-earth-200'
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

// ==================== Program Plans Tab ====================

function ProgramPlansTab() {
  const [programIdInput, setProgramIdInput] = useState('')
  const [lookupId, setLookupId] = useState<number | null>(null)

  const { data: plan, isLoading, isError, error } = useQuery({
    queryKey: ['program-plan-by-program', lookupId],
    queryFn: () => getPlanByProgram(lookupId!),
    enabled: lookupId !== null,
    retry: false,
  })

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault()
    const id = parseInt(programIdInput)
    if (id > 0) setLookupId(id)
  }

  const remaining = plan ? plan.total_budget - plan.total_spent : 0

  return (
    <div>
      {/* Lookup Bar */}
      <form onSubmit={handleLookup} className="flex items-end gap-3 mb-6">
        <div className="flex-1 max-w-xs">
          <label htmlFor="plan-lookup-program" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            Program ID
          </label>
          <input
            id="plan-lookup-program"
            type="number"
            min={1}
            value={programIdInput}
            onChange={e => setProgramIdInput(e.target.value)}
            placeholder="Enter program ID"
            className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          />
        </div>
        <button
          type="submit"
          disabled={!programIdInput || isLoading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-600 text-white hover:bg-earth-700 disabled:opacity-50 transition-colors"
        >
          {isLoading ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search className="w-4 h-4" />}
          Look Up
        </button>
      </form>

      <div aria-live="polite">
      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-earth-600 dark:text-earth-200" />
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <FileText className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">
            {(error as Error)?.message?.includes('404') || (error as Error)?.message?.includes('not found')
              ? `No plan found for program #${lookupId}`
              : 'Failed to load plan. Check the program ID and try again.'}
          </p>
        </div>
      )}

      {/* No lookup yet */}
      {!lookupId && !isLoading && (
        <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <FileText className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">Enter a program ID to view its plan details.</p>
        </div>
      )}
      </div>

      {/* Plan Data */}
      {plan && !isLoading && (
        <div className="space-y-6">
          {/* Plan Header Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <InfoCard icon={DollarSign} label="Total Budget" value={`$${plan.total_budget.toFixed(2)}`} />
            <InfoCard icon={DollarSign} label="Total Spent" value={`$${plan.total_spent.toFixed(2)}`} />
            <InfoCard icon={DollarSign} label="Remaining" value={`$${remaining.toFixed(2)}`} />
            <div className="bg-earth-50 dark:bg-earth-700 rounded-lg p-3">
              <div className="flex items-center gap-1 text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mb-1">
                <ClipboardCheck className="w-3 h-3" />
                Planning Status
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                plan.planning_complete
                  ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
              }`}>
                {plan.planning_complete ? 'Complete' : 'In Progress'}
              </span>
            </div>
          </div>

          {/* Planning Notes */}
          {plan.planning_notes && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4">
              <h3 className="text-sm font-semibold text-lsc-dark/60 dark:text-lsc-cream/70 uppercase mb-1">Planning Notes</h3>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">{plan.planning_notes}</p>
            </div>
          )}

          {/* Budget Items */}
          <FormSection title={`Budget Items (${plan.budget_items.length})`} defaultOpen={plan.budget_items.length > 0}>
            {plan.budget_items.length === 0 ? (
              <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/60">No budget items.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-lsc-border dark:border-earth-700">
                      <th className="text-left p-2 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Description</th>
                      <th className="text-left p-2 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Category</th>
                      <th className="text-right p-2 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Estimated</th>
                      <th className="text-right p-2 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Actual</th>
                      <th className="text-center p-2 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.budget_items.map(item => (
                      <tr key={item.id} className="border-b border-earth-100 dark:border-earth-700 last:border-0">
                        <td className="p-2 text-lsc-dark dark:text-lsc-cream">{item.description}</td>
                        <td className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70">{item.category}</td>
                        <td className="p-2 text-right text-lsc-dark dark:text-lsc-cream">${item.estimated_amount.toFixed(2)}</td>
                        <td className="p-2 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                          {item.actual_amount != null ? `$${item.actual_amount.toFixed(2)}` : '---'}
                        </td>
                        <td className="p-2 text-center">
                          {item.is_paid
                            ? <StatusBadge status="paid" />
                            : <StatusBadge status="pending" />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </FormSection>

          {/* Supply Checklist */}
          <FormSection title={`Supply Checklist (${plan.supply_items.length})`} defaultOpen={plan.supply_items.length > 0}>
            {plan.supply_items.length === 0 ? (
              <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/60">No supply items.</p>
            ) : (
              <div className="space-y-2">
                {plan.supply_items.map(item => (
                  <div key={item.id} className="flex items-center justify-between py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{item.item_name}</span>
                      <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 ml-2">
                        {item.quantity_on_hand}/{item.quantity_needed} {item.unit ?? 'units'}
                      </span>
                      {item.vendor && (
                        <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50 ml-2">
                          ({item.vendor})
                        </span>
                      )}
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
              </div>
            )}
          </FormSection>

          {/* Volunteers */}
          <FormSection title={`Volunteers (${plan.volunteer_assignments.length})`} defaultOpen={plan.volunteer_assignments.length > 0}>
            {plan.volunteer_assignments.length === 0 ? (
              <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/60">No volunteer assignments.</p>
            ) : (
              <div className="space-y-2">
                {plan.volunteer_assignments.map(v => (
                  <div key={v.id} className="flex items-center justify-between py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{v.role}</span>
                      {v.hours_worked != null && (
                        <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 ml-2">
                          {v.hours_worked}h worked
                        </span>
                      )}
                    </div>
                    <StatusBadge status={v.status} />
                  </div>
                ))}
              </div>
            )}
          </FormSection>

          {/* Room & Equipment */}
          <FormSection
            title={`Room & Equipment (${plan.room_bookings.length + plan.equipment_bookings.length})`}
            defaultOpen={plan.room_bookings.length + plan.equipment_bookings.length > 0}
          >
            {plan.room_bookings.length === 0 && plan.equipment_bookings.length === 0 ? (
              <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/60">No room or equipment bookings.</p>
            ) : (
              <div className="space-y-3">
                {plan.room_bookings.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-lsc-dark/50 dark:text-lsc-cream/60 uppercase mb-2">Rooms</h4>
                    <div className="space-y-2">
                      {plan.room_bookings.map(r => (
                        <div key={r.id} className="flex items-center justify-between py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              Room {r.room_id ?? 'TBD'}
                            </span>
                            {(r.setup_time_minutes || r.teardown_time_minutes) && (
                              <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 ml-2">
                                {r.setup_time_minutes ? `${r.setup_time_minutes}m setup` : ''}
                                {r.setup_time_minutes && r.teardown_time_minutes ? ' / ' : ''}
                                {r.teardown_time_minutes ? `${r.teardown_time_minutes}m teardown` : ''}
                              </span>
                            )}
                          </div>
                          <StatusBadge status={r.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {plan.equipment_bookings.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-lsc-dark/50 dark:text-lsc-cream/60 uppercase mb-2">Equipment</h4>
                    <div className="space-y-2">
                      {plan.equipment_bookings.map(eq => (
                        <div key={eq.id} className="flex items-center justify-between py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              {eq.equipment_type_requested}
                            </span>
                            <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 ml-2">
                              x{eq.quantity}
                            </span>
                          </div>
                          <StatusBadge status={eq.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </FormSection>

          {/* Marketing Milestones */}
          <FormSection title={`Marketing Milestones (${plan.marketing_milestones.length})`} defaultOpen={plan.marketing_milestones.length > 0}>
            {plan.marketing_milestones.length === 0 ? (
              <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/60">No marketing milestones.</p>
            ) : (
              <div className="space-y-2">
                {plan.marketing_milestones.map(m => (
                  <div key={m.id} className="flex items-center justify-between py-2 px-3 bg-earth-50 dark:bg-earth-700 rounded">
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{m.description}</span>
                      <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 ml-2">
                        {m.milestone_type.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50 ml-2">
                        Due: {new Date(m.due_date).toLocaleDateString()}
                      </span>
                    </div>
                    {m.completed
                      ? <StatusBadge status="completed" />
                      : new Date(m.due_date) <= new Date()
                        ? <StatusBadge status="overdue" />
                        : <StatusBadge status="pending" />}
                  </div>
                ))}
              </div>
            )}
          </FormSection>

          {/* Evaluation */}
          <FormSection title="Evaluation" defaultOpen={plan.evaluation !== null}>
            {!plan.evaluation ? (
              <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/60">No evaluation yet.</p>
            ) : (
              <div className="space-y-4">
                {/* Ratings */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Overall', value: plan.evaluation.overall_rating },
                    { label: 'Content', value: plan.evaluation.content_quality_rating },
                    { label: 'Logistics', value: plan.evaluation.logistics_rating },
                    { label: 'Engagement', value: plan.evaluation.engagement_rating },
                  ].map(r => (
                    <div key={r.label} className="bg-earth-50 dark:bg-earth-700 rounded-lg p-3">
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mb-1">{r.label}</p>
                      {r.value ? (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          r.value === 'excellent' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' :
                          r.value === 'good' ? 'bg-earth-100 text-lsc-orange dark:bg-earth-800 dark:text-lsc-orange-light/80' :
                          r.value === 'fair' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200' :
                          'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
                        }`}>{r.value}</span>
                      ) : (
                        <span className="text-sm text-lsc-dark/40 dark:text-lsc-cream/50">---</span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Attendance */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <InfoCard icon={Users} label="Expected" value={plan.evaluation.expected_attendance?.toString() ?? '---'} />
                  <InfoCard icon={Users} label="Actual" value={plan.evaluation.actual_attendance?.toString() ?? '---'} />
                  <InfoCard icon={Users} label="New Patrons" value={plan.evaluation.new_patron_count?.toString() ?? '---'} />
                  <InfoCard icon={Users} label="Repeats" value={plan.evaluation.repeat_attendee_count?.toString() ?? '---'} />
                </div>

                {/* Budget Variance */}
                {plan.evaluation.budget_variance != null && (
                  <div className="bg-earth-50 dark:bg-earth-700 rounded-lg p-3">
                    <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mb-1">Budget Variance</p>
                    <p className={`text-sm font-medium ${
                      plan.evaluation.budget_variance > 0 ? 'text-red-600' :
                      plan.evaluation.budget_variance < 0 ? 'text-green-600' :
                      'text-lsc-dark dark:text-lsc-cream'
                    }`}>
                      {plan.evaluation.budget_variance > 0 ? '+' : ''}${plan.evaluation.budget_variance.toFixed(2)}
                      {plan.evaluation.budget_variance > 0 ? ' over budget' : plan.evaluation.budget_variance < 0 ? ' under budget' : ' on budget'}
                    </p>
                  </div>
                )}

                {/* Qualitative Notes */}
                <div className="space-y-3">
                  {plan.evaluation.what_went_well && (
                    <div>
                      <h4 className="text-xs font-semibold text-lsc-dark/50 dark:text-lsc-cream/60 uppercase mb-1">What Went Well</h4>
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">{plan.evaluation.what_went_well}</p>
                    </div>
                  )}
                  {plan.evaluation.what_to_improve && (
                    <div>
                      <h4 className="text-xs font-semibold text-lsc-dark/50 dark:text-lsc-cream/60 uppercase mb-1">What to Improve</h4>
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">{plan.evaluation.what_to_improve}</p>
                    </div>
                  )}
                  {plan.evaluation.staff_notes && (
                    <div>
                      <h4 className="text-xs font-semibold text-lsc-dark/50 dark:text-lsc-cream/60 uppercase mb-1">Staff Notes</h4>
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">{plan.evaluation.staff_notes}</p>
                    </div>
                  )}
                  {plan.evaluation.attendee_feedback_summary && (
                    <div>
                      <h4 className="text-xs font-semibold text-lsc-dark/50 dark:text-lsc-cream/60 uppercase mb-1">Attendee Feedback</h4>
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">{plan.evaluation.attendee_feedback_summary}</p>
                    </div>
                  )}
                </div>

                {/* Repeat Recommendation */}
                {plan.evaluation.recommend_repeat != null && (
                  <div className="flex items-center gap-2 bg-earth-50 dark:bg-earth-700 rounded-lg p-3">
                    <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70">Recommend Repeat:</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      plan.evaluation.recommend_repeat
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                        : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
                    }`}>
                      {plan.evaluation.recommend_repeat ? 'Yes' : 'No'}
                    </span>
                    {plan.evaluation.recommended_changes && (
                      <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 ml-2">
                        -- {plan.evaluation.recommended_changes}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </FormSection>
        </div>
      )}
    </div>
  )
}

// ==================== Marketing Reminders Tab ====================

function MarketingRemindersTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [daysAhead, setDaysAhead] = useState(14)
  const [expandedNotes, setExpandedNotes] = useState<Set<number>>(new Set())
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({})

  const { data: reminders, isLoading } = useQuery({
    queryKey: ['marketing-reminders', daysAhead],
    queryFn: () => getMarketingReminders(daysAhead),
  })

  const toggleComplete = useMutation({
    mutationFn: ({ id, completed }: { id: number; completed: boolean }) =>
      updateMarketingMilestone(id, { completed }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-reminders'] })
      toast.success('Milestone updated')
    },
    onError: () => toast.error('Failed to update milestone'),
  })

  const saveNotes = useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string }) =>
      updateMarketingMilestone(id, { notes: notes || null }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-reminders'] })
      setExpandedNotes(prev => { const next = new Set(prev); next.delete(vars.id); return next })
      toast.success('Notes saved')
    },
    onError: () => toast.error('Failed to save notes'),
  })

  const handleToggleNotes = (reminder: ProgramMarketingMilestone) => {
    setExpandedNotes(prev => {
      const next = new Set(prev)
      if (next.has(reminder.id)) {
        next.delete(reminder.id)
      } else {
        next.add(reminder.id)
        setNotesDraft(d => ({ ...d, [reminder.id]: reminder.notes ?? '' }))
      }
      return next
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
          Upcoming Marketing Milestones
        </h2>
        <select
          value={daysAhead}
          onChange={e => setDaysAhead(parseInt(e.target.value))}
          className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
        >
          <option value={7}>Next 7 days</option>
          <option value={14}>Next 14 days</option>
          <option value={30}>Next 30 days</option>
          <option value={60}>Next 60 days</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-earth-600 dark:text-earth-200" />
        </div>
      ) : !reminders?.length ? (
        <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <Bell className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">{t('programPlanning.noUpcomingMarketingMilestonesAll')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reminders.map(reminder => {
            const isOverdue = new Date(reminder.due_date) <= new Date()
            const notesOpen = expandedNotes.has(reminder.id)
            return (
              <div key={reminder.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
                <div className={`flex items-center gap-3 p-4 ${reminder.completed ? 'opacity-60' : ''}`}>
                  <button
                    type="button"
                    onClick={() => toggleComplete.mutate({ id: reminder.id, completed: !reminder.completed })}
                    className={`flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                      reminder.completed
                        ? 'bg-green-600 border-green-600 text-white'
                        : 'border-lsc-border dark:border-earth-600 hover:border-green-500'
                    }`}
                    aria-label={reminder.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {reminder.completed && <Check className="w-3 h-3" />}
                  </button>
                  <div aria-hidden="true" className={`w-2 h-2 rounded-full flex-shrink-0 ${isOverdue ? 'bg-red-500' : 'bg-amber-500'}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium text-lsc-dark dark:text-lsc-cream ${reminder.completed ? 'line-through' : ''}`}>
                      {reminder.description}
                    </p>
                    <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
                      {reminder.milestone_type.replace(/_/g, ' ')} &middot; Due: {new Date(reminder.due_date).toLocaleDateString()}
                    </p>
                    {!notesOpen && reminder.notes && (
                      <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50 truncate mt-0.5">{reminder.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotes(reminder)}
                    className={`flex-shrink-0 p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors ${
                      reminder.notes ? 'text-blue-500 dark:text-blue-400' : 'text-lsc-dark/30 dark:text-lsc-cream/40'
                    }`}
                    aria-label="Toggle notes"
                  >
                    <MessageSquareText className="w-4 h-4" />
                  </button>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                    reminder.completed
                      ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                      : isOverdue
                        ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
                  }`}>
                    {reminder.completed ? 'Done' : isOverdue ? 'Overdue' : 'Upcoming'}
                  </span>
                </div>
                {notesOpen && (
                  <div className="px-4 pb-4 flex gap-2">
                    <input
                      type="text"
                      value={notesDraft[reminder.id] ?? ''}
                      onChange={e => setNotesDraft(d => ({ ...d, [reminder.id]: e.target.value }))}
                      onKeyDown={e => {
                        if (e.key === 'Enter') saveNotes.mutate({ id: reminder.id, notes: notesDraft[reminder.id] ?? '' })
                      }}
                      placeholder="Add a note..."
                      className="flex-1 px-3 py-1.5 text-sm rounded border border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/30 dark:placeholder:text-lsc-cream/40"
                    />
                    <button
                      type="button"
                      onClick={() => saveNotes.mutate({ id: reminder.id, notes: notesDraft[reminder.id] ?? '' })}
                      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      Save
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ==================== Success Metrics Tab ====================

function SuccessMetricsTab() {
  const { t } = useTranslation();
  const [programType, setProgramType] = useState('')
  const [view, setView] = useState<'table' | 'matrix'>('table')

  const { data: metricsData, isLoading } = useQuery({
    queryKey: ['success-metrics', programType],
    queryFn: () => getSuccessMetrics(clean({
      program_type: programType || undefined,
      limit: 20,
    })),
  })

  const downloadMetricsCSV = () => {
    if (!metricsData) return
    const summary = metricsData.summary as Record<string, number> | null
    const headers = ['Program', 'Date', 'Attendance', 'Target', 'Rate (%)', 'Budget ($)', 'Cost/Person ($)', 'Rating', 'Recommend Repeat']
    const rows: string[][] = [headers]
    if (summary) {
      rows.push([
        'SUMMARY',
        '',
        String(summary.average_attendance ?? ''),
        '',
        '',
        '',
        '',
        '',
        String(summary.programs_recommended_repeat ?? ''),
      ])
    }
    for (const p of metricsData.programs) {
      rows.push([
        p.program_title,
        p.program_date,
        p.attendance != null ? String(p.attendance) : '',
        p.target_attendance != null ? String(p.target_attendance) : '',
        p.attendance_rate != null ? String(p.attendance_rate) : '',
        p.total_spent != null ? String(p.total_spent) : '',
        p.cost_per_attendee != null ? String(p.cost_per_attendee) : '',
        p.overall_rating ?? '',
        p.recommend_repeat != null ? (p.recommend_repeat ? 'Yes' : 'No') : '',
      ])
    }
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `program-metrics-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const renderMatrix = () => {
    if (!metricsData?.programs.length) return null
    const eligible = metricsData.programs.filter(p => p.attendance_rate != null && p.cost_per_attendee != null)
    if (eligible.length < 2) {
      return (
        <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <LayoutGrid className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">Need at least 2 programs with attendance rate and cost data for the matrix view.</p>
        </div>
      )
    }
    const rates = eligible.map(p => p.attendance_rate!).sort((a, b) => a - b)
    const costs = eligible.map(p => p.cost_per_attendee!).sort((a, b) => a - b)
    const median = (arr: number[]): number => {
      const mid = Math.floor(arr.length / 2)
      return arr.length % 2 ? arr[mid]! : (arr[mid - 1]! + arr[mid]!) / 2
    }
    const medianRate = median(rates)!
    const medianCost = median(costs)!

    const quadrants = {
      stars: eligible.filter(p => p.attendance_rate! >= medianRate && p.cost_per_attendee! <= medianCost),
      expensiveHits: eligible.filter(p => p.attendance_rate! >= medianRate && p.cost_per_attendee! > medianCost),
      tryMarketing: eligible.filter(p => p.attendance_rate! < medianRate && p.cost_per_attendee! <= medianCost),
      retire: eligible.filter(p => p.attendance_rate! < medianRate && p.cost_per_attendee! > medianCost),
    }

    const quadrantStyle = "rounded-lg p-4 min-h-[140px]"
    const titleStyle = "font-semibold text-sm mb-2"
    const listStyle = "text-xs space-y-1"

    return (
      <div>
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mb-3 text-center">
          Median attendance rate: {medianRate}% &middot; Median cost/person: ${medianCost.toFixed(2)}
        </p>
        <div className="grid grid-cols-2 gap-3">
          {/* Top-left: Expensive Hits (high attendance, high cost) */}
          <div className={`${quadrantStyle} bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800`}>
            <p className={`${titleStyle} text-amber-800 dark:text-amber-200`}>Expensive Hits</p>
            <ul className={`${listStyle} text-amber-700 dark:text-amber-300`}>
              {quadrants.expensiveHits.length ? quadrants.expensiveHits.map(p => (
                <li key={p.program_id}>{p.program_title} ({p.attendance_rate}%, ${p.cost_per_attendee})</li>
              )) : <li className="italic opacity-60">None</li>}
            </ul>
          </div>
          {/* Top-right: Stars (high attendance, low cost) */}
          <div className={`${quadrantStyle} bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800`}>
            <p className={`${titleStyle} text-green-800 dark:text-green-200`}>Stars &mdash; Repeat These</p>
            <ul className={`${listStyle} text-green-700 dark:text-green-300`}>
              {quadrants.stars.length ? quadrants.stars.map(p => (
                <li key={p.program_id}>{p.program_title} ({p.attendance_rate}%, ${p.cost_per_attendee})</li>
              )) : <li className="italic opacity-60">None</li>}
            </ul>
          </div>
          {/* Bottom-left: Consider Retiring (low attendance, high cost) */}
          <div className={`${quadrantStyle} bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800`}>
            <p className={`${titleStyle} text-red-800 dark:text-red-200`}>Consider Retiring</p>
            <ul className={`${listStyle} text-red-700 dark:text-red-300`}>
              {quadrants.retire.length ? quadrants.retire.map(p => (
                <li key={p.program_id}>{p.program_title} ({p.attendance_rate}%, ${p.cost_per_attendee})</li>
              )) : <li className="italic opacity-60">None</li>}
            </ul>
          </div>
          {/* Bottom-right: Try Better Marketing (low attendance, low cost) */}
          <div className={`${quadrantStyle} bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800`}>
            <p className={`${titleStyle} text-blue-800 dark:text-blue-200`}>Try Better Marketing</p>
            <ul className={`${listStyle} text-blue-700 dark:text-blue-300`}>
              {quadrants.tryMarketing.length ? quadrants.tryMarketing.map(p => (
                <li key={p.program_id}>{p.program_title} ({p.attendance_rate}%, ${p.cost_per_attendee})</li>
              )) : <li className="italic opacity-60">None</li>}
            </ul>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-[10px] text-lsc-dark/40 dark:text-lsc-cream/40">
          <p className="text-right">High Cost &larr;</p>
          <p>&rarr; Low Cost</p>
        </div>
      </div>
    )
  }

  return (

    <AdminShell title="Program Planning">    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
          Success Metrics Comparison
        </h2>
        <div className="flex items-center gap-2">
          {metricsData?.programs.length ? (
            <button
              onClick={downloadMetricsCSV}
              className="bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 rounded-lg px-3 py-2 flex items-center gap-1.5 text-sm hover:opacity-80 transition-opacity"
            >
              <Download className="w-4 h-4" />
              Download CSV
            </button>
          ) : null}
          <select
            value={programType}
            onChange={e => setProgramType(e.target.value)}
            className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          >
            <option value="">All Types</option>
            {PROGRAM_TYPES.map(t => (
              <option key={t} value={t}>{t.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary */}
      {metricsData?.summary && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 uppercase mb-1">Total Programs</p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {(metricsData.summary as Record<string, number>).total_programs ?? 0}
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 uppercase mb-1">Avg Attendance</p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {(metricsData.summary as Record<string, number>).average_attendance ?? '---'}
            </p>
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 uppercase mb-1">Recommended Repeat</p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {(metricsData.summary as Record<string, number>).programs_recommended_repeat ?? 0}
            </p>
          </div>
        </div>
      )}

      {/* View Toggle */}
      {metricsData?.programs.length ? (
        <div className="flex gap-1 mb-4">
          <button
            onClick={() => setView('table')}
            className={`px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 transition-colors ${
              view === 'table'
                ? 'bg-earth-200 dark:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium'
                : 'text-lsc-dark/60 dark:text-lsc-cream/60 hover:bg-earth-100 dark:hover:bg-earth-700'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Table
          </button>
          <button
            onClick={() => setView('matrix')}
            className={`px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 transition-colors ${
              view === 'matrix'
                ? 'bg-earth-200 dark:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium'
                : 'text-lsc-dark/60 dark:text-lsc-cream/60 hover:bg-earth-100 dark:hover:bg-earth-700'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Matrix
          </button>
        </div>
      ) : null}

      {/* Content */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-earth-600 dark:text-earth-200" />
        </div>
      ) : !metricsData?.programs.length ? (
        <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <BarChart3 className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">{t('programPlanning.noCompletedProgramsWithMetrics')}</p>
        </div>
      ) : view === 'matrix' ? (
        renderMatrix()
      ) : (
        <div className="overflow-x-auto bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lsc-border dark:border-earth-700">
                <th className="text-left p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Program</th>
                <th className="text-left p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Date</th>
                <th className="text-right p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Attendance</th>
                <th className="text-right p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Target</th>
                <th className="text-right p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Rate</th>
                <th className="text-right p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Budget</th>
                <th className="text-right p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Cost/Person</th>
                <th className="text-center p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Rating</th>
                <th className="text-center p-3 text-lsc-dark/60 dark:text-lsc-cream/70 font-medium">Repeat?</th>
              </tr>
            </thead>
            <tbody>
              {metricsData.programs.map(p => (
                <tr key={p.program_id} className="border-b border-earth-100 dark:border-earth-700 last:border-0">
                  <td className="p-3 text-lsc-dark dark:text-lsc-cream font-medium">{p.program_title}</td>
                  <td className="p-3 text-lsc-dark/70 dark:text-lsc-cream/70">{new Date(p.program_date).toLocaleDateString()}</td>
                  <td className="p-3 text-right text-lsc-dark dark:text-lsc-cream">{p.attendance ?? '---'}</td>
                  <td className="p-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">{p.target_attendance ?? '---'}</td>
                  <td className="p-3 text-right">
                    {p.attendance_rate != null ? (
                      <span className={p.attendance_rate >= 80 ? 'text-green-600' : p.attendance_rate >= 50 ? 'text-amber-600' : 'text-red-600'}>
                        {p.attendance_rate}%
                      </span>
                    ) : '---'}
                  </td>
                  <td className="p-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                    {p.total_spent != null ? `$${p.total_spent}` : '---'}
                  </td>
                  <td className="p-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                    {p.cost_per_attendee != null ? `$${p.cost_per_attendee}` : '---'}
                  </td>
                  <td className="p-3 text-center">
                    {p.overall_rating ? (
                      <span className={`px-2 py-0.5 rounded-full text-xs ${
                        p.overall_rating === 'excellent' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' :
                        p.overall_rating === 'good' ? 'bg-earth-100 text-lsc-orange dark:bg-earth-800 dark:text-lsc-orange-light/80' :
                        'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
                      }`}>
                        {p.overall_rating}
                      </span>
                    ) : '---'}
                  </td>
                  <td className="p-3 text-center">
                    {p.recommend_repeat != null ? (p.recommend_repeat ? 'Yes' : 'No') : '---'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </AdminShell>
  )
}
