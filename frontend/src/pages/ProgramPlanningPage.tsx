import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listTemplates,
  getTemplate,
  createTemplate,
  deleteTemplate,
  createTemplateFromProgram,
  getSuccessMetrics,
  getMarketingReminders,
  type ProgramTemplateListItem,
  type ProgramTemplate,
} from '../api/program-planning-api'
import {
  Shield, Plus, Copy, Trash2, FileText, DollarSign, Package,
  Calendar, Users, ClipboardCheck, BarChart3, Bell, ChevronRight,
  Search, Star, Clock, Target, Loader2, BookOpen, X
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useTranslation} from '@/i18n'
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

type ActiveTab = 'templates' | 'reminders' | 'metrics'

export default function ProgramPlanningPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<ActiveTab>('templates')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<ProgramTemplate | null>(null)
  const [showCopyFromProgramModal, setShowCopyFromProgramModal] = useState(false)

  if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Staff-Only Area</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">{t('programPlanning.staffOrAdminAccessRequired')}</p>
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
            <ClipboardCheck className="w-8 h-8 text-earth-600 dark:text-earth-300" />
            <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              Program Planning Tools
            </h1>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            Your program planning toolkit. Reuse what worked, track what you need, and see what made a difference.
          </p>
        </div>

        {/* Quick Stats */}
        <QuickStats />

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 border-b border-earth-200 dark:border-earth-700">
          {[
            { key: 'templates' as const, label: 'Template Library', icon: BookOpen },
            { key: 'reminders' as const, label: 'Marketing Reminders', icon: Bell },
            { key: 'metrics' as const, label: 'Success Metrics', icon: BarChart3 },
          ].map(tab => (
            <button
              key={tab.key}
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
        {activeTab === 'reminders' && <MarketingRemindersTab />}
        {activeTab === 'metrics' && <SuccessMetricsTab />}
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

  const stats = [
    { label: 'Templates', value: templates?.length ?? 0, icon: BookOpen, color: 'text-lsc-orange dark:text-lsc-orange-light' },
    { label: 'Upcoming Reminders', value: reminders?.length ?? 0, icon: Bell, color: 'text-amber-600' },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {stats.map(stat => (
        <div key={stat.label} className="bg-white dark:bg-earth-800 rounded-lg p-4 shadow-sm border border-earth-200 dark:border-earth-700">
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
    mutationFn: deleteTemplate,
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
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
        >
          {TEMPLATE_CATEGORIES.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <button
          onClick={() => setShowCopyFromProgramModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200 hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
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
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-earth-600 dark:text-earth-200" />
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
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
    <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-5 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-300">
          {categoryLabel}
        </span>
        <button
          onClick={onDelete}
          className="text-lsc-dark/40 hover:text-red-500 dark:text-lsc-cream/70 dark:hover:text-red-400 transition-colors"
          title="Deactivate template"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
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
        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm bg-earth-50 dark:bg-earth-700 text-earth-700 dark:text-earth-200 hover:bg-earth-100 dark:hover:bg-earth-600 transition-colors"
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
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl w-full max-w-3xl max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-earth-800 px-6 py-4 border-b border-earth-200 dark:border-earth-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{template.name}</h2>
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
        </div>
      </div>
    </div>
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

// ==================== Create Template Modal ====================

function CreateTemplateModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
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
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-earth-800 px-6 py-4 border-b border-earth-200 dark:border-earth-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">New Template</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData(d => ({ ...d, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Description</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={e => setFormData(d => ({ ...d, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Category *</label>
              <select
                value={formData.category}
                onChange={e => setFormData(d => ({ ...d, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              >
                {TEMPLATE_CATEGORIES.filter(c => c.value).map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Audience *</label>
              <select
                value={formData.target_audience}
                onChange={e => setFormData(d => ({ ...d, target_audience: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              >
                {AUDIENCES.map(a => (
                  <option key={a} value={a}>{a.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Program Type *</label>
              <select
                value={formData.program_type}
                onChange={e => setFormData(d => ({ ...d, program_type: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              >
                {PROGRAM_TYPES.map(t => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Duration (min)</label>
              <input
                type="number"
                min={15}
                max={480}
                value={formData.default_duration_minutes}
                onChange={e => setFormData(d => ({ ...d, default_duration_minutes: parseInt(e.target.value) || 60 }))}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                value={formData.recommended_capacity}
                onChange={e => setFormData(d => ({ ...d, recommended_capacity: e.target.value }))}
                placeholder={t('placeholder.programPlanning.unlimited')}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Est. Budget ($)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={formData.estimated_budget}
                onChange={e => setFormData(d => ({ ...d, estimated_budget: e.target.value }))}
                placeholder={t('placeholder.staff.000')}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Volunteers</label>
              <input
                type="number"
                min={0}
                value={formData.volunteers_needed}
                onChange={e => setFormData(d => ({ ...d, volunteers_needed: parseInt(e.target.value) || 0 }))}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.registration_required}
              onChange={e => setFormData(d => ({ ...d, registration_required: e.target.checked }))}
              className="rounded border-earth-300 text-earth-600 dark:text-earth-200"
            />
            <label className="text-sm text-lsc-dark dark:text-lsc-cream">Registration required</label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-earth-200 dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700"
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
  )
}

// ==================== Copy From Program Modal ====================

function CopyFromProgramModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [programId, setProgramId] = useState('')
  const [templateName, setTemplateName] = useState('')

  const copyMutation = useMutation({
    mutationFn: () => createTemplateFromProgram(parseInt(programId), templateName),
    onSuccess: () => {
      toast.success(t('programPlanning.templateCreatedFromProgram'))
      queryClient.invalidateQueries({ queryKey: ['program-templates'] })
      onClose()
    },
    onError: () => toast.error(t('programPlanning.failedToCreateTemplateFrom')),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    copyMutation.mutate()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl w-full max-w-md">
        <div className="px-6 py-4 border-b border-earth-200 dark:border-earth-700 flex justify-between items-center">
          <h2 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">{t('programPlanning.copyFromPastProgram')}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-earth-100 dark:hover:bg-earth-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
            Create a template from a successful past program. Budget, supplies, and marketing timeline will be copied.
          </p>
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Program ID *</label>
            <input
              type="number"
              required
              min={1}
              value={programId}
              onChange={e => setProgramId(e.target.value)}
              placeholder={t('placeholder.programPlanning.enterProgramId')}
              className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Template Name *</label>
            <input
              type="text"
              required
              value={templateName}
              onChange={e => setTemplateName(e.target.value)}
              placeholder={t('placeholder.programPlanning.egSummerReading2026')}
              className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream">
              Cancel
            </button>
            <button
              type="submit"
              disabled={copyMutation.isPending}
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
  )
}

// ==================== Marketing Reminders Tab ====================

function MarketingRemindersTab() {
  const { t } = useTranslation();
  const [daysAhead, setDaysAhead] = useState(14)

  const { data: reminders, isLoading } = useQuery({
    queryKey: ['marketing-reminders', daysAhead],
    queryFn: () => getMarketingReminders(daysAhead),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
          Upcoming Marketing Milestones
        </h2>
        <select
          value={daysAhead}
          onChange={e => setDaysAhead(parseInt(e.target.value))}
          className="px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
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
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
          <Bell className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">{t('programPlanning.noUpcomingMarketingMilestonesAll')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reminders.map(reminder => (
            <div
              key={reminder.id}
              className="flex items-center gap-4 p-4 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700"
            >
              <div className={`w-2 h-2 rounded-full ${
                new Date(reminder.due_date) <= new Date() ? 'bg-red-500' : 'bg-amber-500'
              }`} />
              <div className="flex-1">
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{reminder.description}</p>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
                  {reminder.milestone_type.replace(/_/g, ' ')} &middot; Due: {new Date(reminder.due_date).toLocaleDateString()}
                </p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                new Date(reminder.due_date) <= new Date()
                  ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
              }`}>
                {new Date(reminder.due_date) <= new Date() ? 'Overdue' : 'Upcoming'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== Success Metrics Tab ====================

function SuccessMetricsTab() {
  const { t } = useTranslation();
  const [programType, setProgramType] = useState('')

  const { data: metricsData, isLoading } = useQuery({
    queryKey: ['success-metrics', programType],
    queryFn: () => getSuccessMetrics(clean({
      program_type: programType || undefined,
      limit: 20,
    })),
  })

  return (

    <AdminShell title="Program Planning">    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
          Success Metrics Comparison
        </h2>
        <select
          value={programType}
          onChange={e => setProgramType(e.target.value)}
          className="px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
        >
          <option value="">All Types</option>
          {PROGRAM_TYPES.map(t => (
            <option key={t} value={t}>{t.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      {/* Summary */}
      {metricsData?.summary && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 uppercase mb-1">Total Programs</p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {(metricsData.summary as Record<string, number>).total_programs ?? 0}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 uppercase mb-1">Avg Attendance</p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {(metricsData.summary as Record<string, number>).average_attendance ?? '---'}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 uppercase mb-1">Recommended Repeat</p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              {(metricsData.summary as Record<string, number>).programs_recommended_repeat ?? 0}
            </p>
          </div>
        </div>
      )}

      {/* Comparison Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-earth-600 dark:text-earth-200" />
        </div>
      ) : !metricsData?.programs.length ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
          <BarChart3 className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">{t('programPlanning.noCompletedProgramsWithMetrics')}</p>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-earth-200 dark:border-earth-700">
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
