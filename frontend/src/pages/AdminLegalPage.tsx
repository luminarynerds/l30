import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Scale,
  Users,
  FileText,
  BookOpen,
  MapPin,
  Calculator,
  Star,
  BarChart3,
  Plus,
  Search,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  Calendar,
  Phone,
  Globe,
  Shield,
  RefreshCw,
  Eye,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import {
  getLegalClinics,
  createLegalClinic,
  getLegalProviders,
  createLegalProvider,
  getLegalForms,
  createLegalForm,
  getLegalGuides,
  createLegalGuide,
  publishLegalGuide,
  getLegalCourts,
  createCourt,
  getDeadlineRules,
  getLegalGlossaryTerms,
  getLegalReviewCycles,
  getLegalTopics,
  type LegalClinicSummary,
  type LegalProviderSummary,
  type LegalForm,
  type LegalGuideSummary,
  type LegalTopic,
  type DeadlineRule,
  type LegalGlossaryTerm,
} from '@/api/legal-api'
import { useTranslation } from '@/i18n'

type AdminTab =
  | 'overview'
  | 'clinics'
  | 'providers'
  | 'forms'
  | 'guides'
  | 'courts'
  | 'calculators'
  | 'reviews'
  | 'reporting'

const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'clinics', label: 'Clinics', icon: <Calendar className="w-4 h-4" /> },
  { id: 'providers', label: 'Providers', icon: <Users className="w-4 h-4" /> },
  { id: 'forms', label: 'Forms', icon: <FileText className="w-4 h-4" /> },
  { id: 'guides', label: 'Guides', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'courts', label: 'Courts', icon: <MapPin className="w-4 h-4" /> },
  { id: 'calculators', label: 'Calculators', icon: <Calculator className="w-4 h-4" /> },
  { id: 'reviews', label: 'Reviews', icon: <Star className="w-4 h-4" /> },
  { id: 'reporting', label: 'Reporting', icon: <BarChart3 className="w-4 h-4" /> },
]

// ==================== Clinic Form Modal ====================
interface ClinicFormModalProps {
  onClose: () => void
  onSave: (data: Record<string, unknown>) => void
  topics: LegalTopic[]
  saving: boolean
}

function ClinicFormModal({ onClose, onSave, topics, saving }: ClinicFormModalProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    title: '',
    topic_id: '',
    description: '',
    date: '',
    start_time: '',
    end_time: '',
    is_virtual: false,
    location_name: '',
    location_address: '',
    capacity: 20,
    registration_required: true,
    eligibility_notes: '',
    public_notes: '',
  })

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-lg font-semibold text-brand-dark dark:text-earth-50">Schedule Legal Clinic</h2>
          <button onClick={onClose} className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg">
            <XCircle className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              placeholder="e.g., Family Law Free Consultation Clinic"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Topic</label>
              <select
                value={form.topic_id}
                onChange={e => setForm(f => ({ ...f, topic_id: e.target.value }))}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              >
                <option value="">Select topic...</option>
                {topics.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Capacity</label>
              <input
                type="number"
                value={form.capacity}
                onChange={e => setForm(f => ({ ...f, capacity: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
                min={1}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Date *</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Start Time *</label>
              <input
                type="time"
                value={form.start_time}
                onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">End Time *</label>
              <input
                type="time"
                value={form.end_time}
                onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_virtual"
              checked={form.is_virtual}
              onChange={e => setForm(f => ({ ...f, is_virtual: e.target.checked }))}
              className="w-4 h-4 accent-brand-accent"
            />
            <label htmlFor="is_virtual" className="text-sm text-brand-dark dark:text-earth-50">Virtual Clinic</label>
          </div>
          {!form.is_virtual && (
            <>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Location Name</label>
                <input
                  type="text"
                  value={form.location_name}
                  onChange={e => setForm(f => ({ ...f, location_name: e.target.value }))}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
                  placeholder="e.g., Main Library - Meeting Room A"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Location Address</label>
                <input
                  type="text"
                  value={form.location_address}
                  onChange={e => setForm(f => ({ ...f, location_address: e.target.value }))}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              placeholder={t('admin.adminLegal.whatWillBeCoveredAt')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Eligibility Notes</label>
            <textarea
              value={form.eligibility_notes}
              onChange={e => setForm(f => ({ ...f, eligibility_notes: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              placeholder={t('admin.adminLegal.whoIsEligibleToAttend')}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-6 border-t border-brand-border dark:border-earth-700">
          <button onClick={onClose} className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-earth-50 hover:bg-brand-cream dark:hover:bg-earth-700 text-sm">
            Cancel
          </button>
          <button
            onClick={() => onSave({
              ...form,
              topic_id: form.topic_id ? Number(form.topic_id) : null,
            })}
            disabled={saving || !form.title || !form.date || !form.start_time || !form.end_time}
            className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            Schedule Clinic
          </button>
        </div>
      </div>
    </div>
  )
}

// ==================== Guide Form Modal ====================
interface GuideFormModalProps {
  onClose: () => void
  onSave: (data: Record<string, unknown>) => void
  topics: LegalTopic[]
  saving: boolean
}

function GuideFormModal({ onClose, onSave, topics, saving }: GuideFormModalProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    title: '',
    slug: '',
    topic_id: '',
    summary: '',
    content: '',
    reading_level: 'plain',
    is_published: false,
    is_featured: false,
  })

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-lg font-semibold text-brand-dark dark:text-earth-50">Create Legal Guide</h2>
          <button onClick={onClose} className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg">
            <XCircle className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => {
                const title = e.target.value
                setForm(f => ({
                  ...f,
                  title,
                  slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                }))
              }}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              placeholder="e.g., Understanding Your Eviction Rights"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Slug</label>
            <input
              type="text"
              value={form.slug}
              onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50 font-mono text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Topic</label>
              <select
                value={form.topic_id}
                onChange={e => setForm(f => ({ ...f, topic_id: e.target.value }))}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              >
                <option value="">Select topic...</option>
                {topics.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Reading Level</label>
              <select
                value={form.reading_level}
                onChange={e => setForm(f => ({ ...f, reading_level: e.target.value }))}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              >
                <option value="plain">Plain Language</option>
                <option value="standard">Standard</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Summary</label>
            <textarea
              value={form.summary}
              onChange={e => setForm(f => ({ ...f, summary: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              placeholder={t('admin.adminLegal.briefSummaryShownInSearch')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">Content</label>
            <textarea
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              rows={6}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50"
              placeholder={t('admin.adminLegal.fullGuideContentSupportsMarkdown')}
            />
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={e => setForm(f => ({ ...f, is_featured: e.target.checked }))}
                className="w-4 h-4 accent-brand-accent"
              />
              <span className="text-sm text-brand-dark dark:text-earth-50">Featured</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))}
                className="w-4 h-4 accent-brand-accent"
              />
              <span className="text-sm text-brand-dark dark:text-earth-50">Publish immediately</span>
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-6 border-t border-brand-border dark:border-earth-700">
          <button onClick={onClose} className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-earth-50 hover:bg-brand-cream dark:hover:bg-earth-700 text-sm">
            Cancel
          </button>
          <button
            onClick={() => onSave({
              ...form,
              topic_id: form.topic_id ? Number(form.topic_id) : null,
            })}
            disabled={saving || !form.title || !form.slug}
            className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            Create Guide
          </button>
        </div>
      </div>
    </div>
  )
}

// ==================== Main Admin Page ====================

export default function AdminLegalPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')
  const [searchQuery, setSearchQuery] = useState('')
  const [showClinicModal, setShowClinicModal] = useState(false)
  const [showGuideModal, setShowGuideModal] = useState(false)

  // Auth check — must use useEffect to avoid calling hooks conditionally
  const isAuthorized = !user || ['ADMIN', 'SUPER_ADMIN', 'STAFF', 'DIRECTOR'].includes(user.role)
  useEffect(() => {
    if (user && !isAuthorized) {
      navigate('/account')
    }
  }, [user, isAuthorized, navigate])

  // Queries
  const { data: topicsData } = useQuery({
    queryKey: ['legal-topics-admin'],
    queryFn: () => getLegalTopics({ limit: 100 }),
  })

  const { data: clinicsData, isLoading: clinicsLoading } = useQuery({
    queryKey: ['legal-clinics-admin'],
    queryFn: () => getLegalClinics({ limit: 50 }),
    enabled: activeTab === 'clinics' || activeTab === 'overview',
  })

  const { data: providersData, isLoading: providersLoading } = useQuery({
    queryKey: ['legal-providers-admin'],
    queryFn: () => getLegalProviders({ limit: 50 }),
    enabled: activeTab === 'providers' || activeTab === 'overview',
  })

  const { data: formsData, isLoading: formsLoading } = useQuery({
    queryKey: ['legal-forms-admin', searchQuery],
    queryFn: () => getLegalForms({ query: searchQuery || undefined, limit: 50 }),
    enabled: activeTab === 'forms' || activeTab === 'overview',
  })

  const { data: guidesData, isLoading: guidesLoading } = useQuery({
    queryKey: ['legal-guides-admin'],
    queryFn: () => getLegalGuides({ limit: 50 }),
    enabled: activeTab === 'guides' || activeTab === 'overview',
  })

  const { data: courtsData, isLoading: courtsLoading } = useQuery({
    queryKey: ['legal-courts-admin'],
    queryFn: () => getLegalCourts({ limit: 50 }),
    enabled: activeTab === 'courts' || activeTab === 'overview',
  })

  const { data: deadlineRules, isLoading: rulesLoading } = useQuery({
    queryKey: ['legal-deadline-rules'],
    queryFn: () => getDeadlineRules(),
    enabled: activeTab === 'calculators',
  })

  const { data: glossaryData } = useQuery({
    queryKey: ['legal-glossary-admin'],
    queryFn: () => getLegalGlossaryTerms({ limit: 50 }),
    enabled: activeTab === 'reviews',
  })

  const { data: reviewCyclesData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['legal-review-cycles'],
    queryFn: () => getLegalReviewCycles({ limit: 50 }),
    enabled: activeTab === 'reviews',
  })

  // Mutations
  const createClinicMutation = useMutation({
    mutationFn: (data: Parameters<typeof createLegalClinic>[0]) => createLegalClinic(data),
    onSuccess: () => {
      toast.success('Clinic scheduled successfully')
      queryClient.invalidateQueries({ queryKey: ['legal-clinics-admin'] })
      setShowClinicModal(false)
    },
    onError: () => toast.error(t('admin.adminLegal.failedToScheduleClinic')),
  })

  const createGuideMutation = useMutation({
    mutationFn: (data: Parameters<typeof createLegalGuide>[0]) => createLegalGuide(data),
    onSuccess: () => {
      toast.success('Guide created successfully')
      queryClient.invalidateQueries({ queryKey: ['legal-guides-admin'] })
      setShowGuideModal(false)
    },
    onError: () => toast.error(t('admin.adminLegal.failedToCreateGuide')),
  })

  const publishGuideMutation = useMutation({
    mutationFn: (guideId: number) => publishLegalGuide(guideId),
    onSuccess: () => {
      toast.success('Guide published')
      queryClient.invalidateQueries({ queryKey: ['legal-guides-admin'] })
    },
    onError: () => toast.error(t('admin.adminLegal.failedToPublishGuide')),
  })

  // Early return AFTER all hooks have been called (Rules of Hooks)
  if (!isAuthorized) {
    return <></>
  }

  const topics = topicsData?.topics || []
  const clinics = clinicsData?.clinics || []
  const providers = providersData?.providers || []
  const forms = formsData?.forms || []
  const guides = guidesData?.guides || []
  const courts = courtsData?.courts || []
  const reviewCycles = reviewCyclesData?.review_cycles || []

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  // ==================== Overview Tab ====================
  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Clinics Scheduled', value: clinicsData?.total ?? 0, icon: <Calendar className="w-5 h-5" />, color: 'text-brand-accent dark:text-brand-accent-light' },
          { label: 'Service Providers', value: providersData?.total ?? 0, icon: <Users className="w-5 h-5" />, color: 'text-green-600' },
          { label: 'Legal Forms', value: formsData?.total ?? 0, icon: <FileText className="w-5 h-5" />, color: 'text-purple-600' },
          { label: 'Guides Published', value: (guidesData?.guides || []).filter(g => g.is_published).length, icon: <BookOpen className="w-5 h-5" />, color: 'text-brand-accent' },
        ].map(stat => (
          <div key={stat.label} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
            <div className={`${stat.color} mb-2`}>{stat.icon}</div>
            <p className="text-2xl font-bold text-brand-dark dark:text-earth-50">{stat.value}</p>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50 mb-4">Quick Actions</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
          <button
            onClick={() => { setActiveTab('clinics'); setShowClinicModal(true) }}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Schedule Clinic
          </button>
          <button
            onClick={() => { setActiveTab('guides'); setShowGuideModal(true) }}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            New Guide
          </button>
          <a
            href="/legal/wizard"
            className="flex items-center gap-2 px-4 py-2.5 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-earth-50 hover:bg-brand-cream dark:hover:bg-earth-700 text-sm font-medium"
          >
            <Eye className="w-4 h-4" />
            View Public Page
          </a>
          <a
            href="/legal/calculators"
            className="flex items-center gap-2 px-4 py-2.5 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-earth-50 hover:bg-brand-cream dark:hover:bg-earth-700 text-sm font-medium"
          >
            <Calculator className="w-4 h-4" />
            Test Calculators
          </a>
        </div>
      </div>

      {/* Upcoming Clinics */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Upcoming Clinics</h2>
          <button onClick={() => setActiveTab('clinics')} className="text-sm text-brand-accent hover:underline">View all</button>
        </div>
        {clinicsLoading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="w-5 h-5 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : clinics.length > 0 ? (
          <div className="space-y-3">
            {clinics.slice(0, 5).map(clinic => (
              <div key={clinic.id} className="flex items-center justify-between p-3 bg-brand-cream dark:bg-earth-900/50 rounded-lg">
                <div>
                  <p className="font-medium text-brand-dark dark:text-earth-50 text-sm">{clinic.title}</p>
                  <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80">{formatDate(clinic.date)} &bull; {clinic.spots_available} spots left</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${clinic.is_virtual ? 'bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'}`}>
                  {clinic.is_virtual ? 'Virtual' : 'In-Person'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 py-4 text-center">{t('admin.adminLegal.noClinicsScheduledYet')}</p>
        )}
      </div>

      {/* Emergency Notice */}
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-800 dark:text-red-200 text-sm">Emergency Legal Services</p>
            <p className="text-xs text-red-700 dark:text-red-300 mt-1">
              For emergency legal situations, patrons should be directed to the Legal Aid Hotline (1-800-555-5555) or the Emergency Legal Services page.
              Ensure all clinic and provider information is current.
            </p>
          </div>
        </div>
      </div>
    </div>
  )

  // ==================== Clinics Tab ====================
  const renderClinics = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Legal Aid Clinics ({clinicsData?.total ?? 0})</h2>
        <button
          onClick={() => setShowClinicModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Schedule Clinic
        </button>
      </div>
      {clinicsLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : clinics.length > 0 ? (
        <div className="space-y-3">
          {clinics.map(clinic => (
            <div key={clinic.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-brand-dark dark:text-earth-50">{clinic.title}</h3>
                    {clinic.is_virtual && (
                      <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light rounded text-xs">Virtual</span>
                    )}
                    <span className={`px-2 py-0.5 rounded text-xs ${clinic.status === 'scheduled' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300'}`}>
                      {clinic.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(clinic.date)}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{clinic.start_time} - {clinic.end_time}</span>
                    {clinic.location_name && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{clinic.location_name}</span>}
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {clinic.current_registrations}/{clinic.capacity} registered
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg text-brand-dark/70 dark:text-brand-cream/80">
                    <Edit className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 mx-auto text-brand-border dark:text-brand-cream/70 mb-3" />
          <p className="text-brand-dark dark:text-earth-50 font-medium">No clinics scheduled</p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{t('admin.adminLegal.scheduleTheFirstLegalAid')}</p>
        </div>
      )}
    </div>
  )

  // ==================== Providers Tab ====================
  const renderProviders = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Legal Service Providers ({providersData?.total ?? 0})</h2>
        <button
          onClick={() => navigate('/staff/admin/legal/providers/new')}
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add Provider
        </button>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/70 dark:text-brand-cream/80" />
        <input
          type="text"
          placeholder="Search providers..."
          aria-label="Search providers"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50 text-sm"
        />
      </div>
      {providersLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : providers.length > 0 ? (
        <div className="grid gap-3">
          {providers
            .filter(p => !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()))
            .map(provider => (
            <div key={provider.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-brand-dark dark:text-earth-50">{provider.name}</h3>
                    <span className="px-2 py-0.5 bg-brand-cream dark:bg-earth-900/50 text-brand-dark/70 dark:text-brand-cream/80 rounded text-xs">{provider.provider_type}</span>
                    {provider.is_active ? (
                      <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs">Active</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded text-xs">Inactive</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                    {provider.city && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{provider.city}, {provider.state}</span>}
                    {provider.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{provider.phone}</span>}
                    {provider.virtual_services && <span className="flex items-center gap-1"><Globe className="w-3 h-3" />Virtual Services</span>}
                    {provider.accepts_walkins && <span className="text-green-600 dark:text-green-400">Walk-ins OK</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg text-brand-dark/70 dark:text-brand-cream/80">
                    <Edit className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Users className="w-12 h-12 mx-auto text-brand-border dark:text-brand-cream/70 mb-3" />
          <p className="text-brand-dark dark:text-earth-50 font-medium">No providers listed</p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{t('admin.adminLegal.addLegalAidOrganizationsTo')}</p>
        </div>
      )}
    </div>
  )

  // ==================== Forms Tab ====================
  const renderForms = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Legal Forms Library ({formsData?.total ?? 0})</h2>
        <button
          onClick={() => navigate('/staff/admin/legal/forms/new')}
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add Form
        </button>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/70 dark:text-brand-cream/80" />
        <input
          type="text"
          placeholder={t('admin.adminLegal.searchFormsByTitleOr')}
          aria-label={t('admin.adminLegal.searchFormsByTitleOr2')}
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50 text-sm"
        />
      </div>
      {formsLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : forms.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-brand-border dark:border-earth-700">
                <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Form</th>
                <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Number</th>
                <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Jurisdiction</th>
                <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Difficulty</th>
                <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Status</th>
                <th className="text-right py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Actions</th>
              </tr>
            </thead>
            <tbody>
              {forms.map(form => (
                <tr key={form.id} className="border-b border-brand-border/50 dark:border-earth-700/50 hover:bg-brand-cream/50 dark:hover:bg-earth-900/30">
                  <td className="py-3 px-3">
                    <p className="font-medium text-brand-dark dark:text-earth-50">{form.plain_language_title || form.title}</p>
                    {form.topic_name && <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">{form.topic_name}</p>}
                  </td>
                  <td className="py-3 px-3 text-brand-dark/70 dark:text-brand-cream/80 font-mono text-xs">{form.form_number || '-'}</td>
                  <td className="py-3 px-3 text-brand-dark/70 dark:text-brand-cream/80">{form.jurisdiction}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${form.difficulty_level === 'simple' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : form.difficulty_level === 'moderate' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'}`}>
                      {form.difficulty_level}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${form.status === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300'}`}>
                      {form.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button className="p-1 hover:bg-brand-cream dark:hover:bg-earth-700 rounded text-brand-dark/70 dark:text-brand-cream/80">
                      <Edit className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 mx-auto text-brand-border dark:text-brand-cream/70 mb-3" />
          <p className="text-brand-dark dark:text-earth-50 font-medium">{t('admin.adminLegal.noFormsInLibrary')}</p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{t('admin.adminLegal.uploadLegalFormsForPatrons')}</p>
        </div>
      )}
    </div>
  )

  // ==================== Guides Tab ====================
  const renderGuides = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Legal Guides ({guidesData?.total ?? 0})</h2>
        <button
          onClick={() => setShowGuideModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          New Guide
        </button>
      </div>
      {guidesLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : guides.length > 0 ? (
        <div className="space-y-3">
          {guides.map(guide => (
            <div key={guide.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-brand-dark dark:text-earth-50">{guide.title}</h3>
                    {guide.is_featured && (
                      <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded text-xs">Featured</span>
                    )}
                    {guide.is_published ? (
                      <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs">Published</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300 rounded text-xs">Draft</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                    {guide.topic_name && <span>{guide.topic_name}</span>}
                    <span>Level: {guide.reading_level}</span>
                  </div>
                  {guide.summary && <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1 line-clamp-2">{guide.summary}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {!guide.is_published && (
                    <button
                      onClick={() => publishGuideMutation.mutate(guide.id)}
                      disabled={publishGuideMutation.isPending}
                      className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium"
                    >
                      Publish
                    </button>
                  )}
                  <button className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg text-brand-dark/70 dark:text-brand-cream/80">
                    <Edit className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <BookOpen className="w-12 h-12 mx-auto text-brand-border dark:text-brand-cream/70 mb-3" />
          <p className="text-brand-dark dark:text-earth-50 font-medium">No guides created</p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{t('admin.adminLegal.createPlainLanguageLegalGuides')}</p>
        </div>
      )}
    </div>
  )

  // ==================== Courts Tab ====================
  const renderCourts = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Court Locations ({courtsData?.total ?? 0})</h2>
        <button
          onClick={() => navigate('/staff/admin/legal/courts/new')}
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add Court
        </button>
      </div>
      {courtsLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : courts.length > 0 ? (
        <div className="grid gap-3">
          {courts.map(court => (
            <div key={court.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-brand-dark dark:text-earth-50">{court.name}</h3>
                    <span className="px-2 py-0.5 bg-brand-cream dark:bg-earth-900/50 text-brand-dark/70 dark:text-brand-cream/80 rounded text-xs">{court.court_type}</span>
                    {court.is_active ? (
                      <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs">Active</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded text-xs">Inactive</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{court.city}, {court.state}</span>
                    {court.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{court.phone}</span>}
                    {court.has_self_help_center && <span className="text-brand-accent dark:text-brand-accent-light">Self-Help Center</span>}
                    {court.e_filing_available && <span className="text-green-600 dark:text-green-400">E-Filing</span>}
                  </div>
                </div>
                <button className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg text-brand-dark/70 dark:text-brand-cream/80">
                  <Edit className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <MapPin className="w-12 h-12 mx-auto text-brand-border dark:text-brand-cream/70 mb-3" />
          <p className="text-brand-dark dark:text-earth-50 font-medium">{t('admin.adminLegal.noCourtsInDirectory')}</p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{t('admin.adminLegal.addCourtLocationsToHelp')}</p>
        </div>
      )}
    </div>
  )

  // ==================== Calculators Tab ====================
  const renderCalculators = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">{t('admin.adminLegal.legalCalculatorsDeadlineRules')}</h2>
        <a
          href="/legal/calculators"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-earth-50 hover:bg-brand-cream dark:hover:bg-earth-700 text-sm"
        >
          <Eye className="w-4 h-4" />
          Preview Public View
        </a>
      </div>

      {/* Calculator Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        {[
          {
            title: 'Deadline Calculator',
            description: t('admin.adminLegal.calculateLegalDeadlinesAccountingFor'),
            endpoint: '/legal/deadlines/calculate',
            icon: <Clock className="w-6 h-6" />,
            color: 'text-brand-accent dark:text-brand-accent-light',
          },
          {
            title: 'Fee Waiver Eligibility',
            description: t('admin.adminLegal.checkPreliminaryEligibilityForCourt'),
            endpoint: '/legal/fee-waiver/check',
            icon: <Shield className="w-6 h-6" />,
            color: 'text-green-600',
          },
          {
            title: 'Expungement Eligibility',
            description: t('admin.adminLegal.checkBasicExpungementEligibilityBased'),
            endpoint: '/legal/expungement/check',
            icon: <CheckCircle className="w-6 h-6" />,
            color: 'text-purple-600',
          },
        ].map(calc => (
          <div key={calc.title} className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
            <div className={`${calc.color} mb-3`}>{calc.icon}</div>
            <h3 className="font-semibold text-brand-dark dark:text-earth-50 mb-2">{calc.title}</h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{calc.description}</p>
            <code className="text-xs bg-brand-cream dark:bg-earth-900 px-2 py-1 rounded text-brand-dark/70 dark:text-brand-cream/80">{calc.endpoint}</code>
          </div>
        ))}
      </div>

      {/* Deadline Rules */}
      <div>
        <h3 className="text-sm font-semibold text-brand-dark dark:text-earth-50 mb-3">Deadline Rules ({deadlineRules?.length ?? 0})</h3>
        {rulesLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : deadlineRules && deadlineRules.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-border dark:border-earth-700">
                  <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Rule Name</th>
                  <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Type</th>
                  <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Days</th>
                  <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Business Days</th>
                  <th className="text-left py-2 px-3 font-medium text-brand-dark/70 dark:text-brand-cream/80">Jurisdiction</th>
                </tr>
              </thead>
              <tbody>
                {deadlineRules.map(rule => (
                  <tr key={rule.id} className="border-b border-brand-border/50 dark:border-earth-700/50">
                    <td className="py-2 px-3 font-medium text-brand-dark dark:text-earth-50">{rule.name}</td>
                    <td className="py-2 px-3 text-brand-dark/70 dark:text-brand-cream/80">{rule.deadline_type}</td>
                    <td className="py-2 px-3 text-brand-dark/70 dark:text-brand-cream/80">{rule.days}</td>
                    <td className="py-2 px-3">
                      {rule.use_business_days ? (
                        <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70" />
                      )}
                    </td>
                    <td className="py-2 px-3 text-brand-dark/70 dark:text-brand-cream/80">{rule.jurisdiction || 'All'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{t('admin.adminLegal.noDeadlineRulesConfigured')}</p>
          </div>
        )}
      </div>
    </div>
  )

  // ==================== Reviews Tab ====================
  const renderReviews = () => (
    <div className="space-y-6">
      <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Reviews & Moderation</h2>

      {/* Review Cycles */}
      <div>
        <h3 className="text-sm font-semibold text-brand-dark dark:text-earth-50 mb-3">Document Review Cycles</h3>
        {reviewsLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : reviewCycles.length > 0 ? (
          <div className="space-y-3">
            {reviewCycles.map(cycle => (
              <div key={cycle.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-brand-dark dark:text-earth-50 text-sm">{cycle.document_title || 'Untitled Document'}</p>
                    <div className="flex items-center gap-3 text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                      {cycle.due_date && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Due: {formatDate(cycle.due_date)}</span>}
                      {cycle.assigned_to_name && <span>Assigned to: {cycle.assigned_to_name}</span>}
                      <span>{cycle.review_count} reviews</span>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${cycle.status === 'completed' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : cycle.status === 'in_progress' ? 'bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'}`}>
                    {cycle.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Star className="w-10 h-10 mx-auto text-brand-border dark:text-brand-cream/70 mb-3" />
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{t('admin.adminLegal.noReviewCyclesPending')}</p>
          </div>
        )}
      </div>

      {/* Glossary Terms */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-brand-dark dark:text-earth-50">Legal Glossary Terms ({glossaryData?.total ?? 0})</h3>
          <button className="flex items-center gap-1 px-3 py-1.5 bg-brand-accent text-white rounded-lg text-xs font-medium">
            <Plus className="w-3 h-3" />
            Add Term
          </button>
        </div>
        {glossaryData?.terms && glossaryData.terms.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-2">
            {glossaryData.terms.slice(0, 10).map(term => (
              <div key={term.id} className="bg-brand-white dark:bg-earth-800 rounded-lg p-3 border border-brand-border dark:border-earth-700 flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-brand-dark dark:text-earth-50 text-sm">{term.term}</p>
                  <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 line-clamp-1">{term.definition_standard}</p>
                </div>
                <span className={`px-1.5 py-0.5 rounded text-xs ${term.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300'}`}>
                  {term.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 text-center py-4">No glossary terms.</p>
        )}
      </div>
    </div>
  )

  // ==================== Reporting Tab ====================
  const renderReporting = () => (
    <div className="space-y-6">
      <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">Analytics & Reporting</h2>

      <div className="grid md:grid-cols-2 gap-4">
        {[
          {
            title: 'Form Downloads',
            description: t('admin.adminLegal.trackWhichLegalFormsAre'),
            metric: `${formsData?.total ?? 0} forms available`,
            icon: <FileText className="w-5 h-5" />,
            color: 'text-brand-accent dark:text-brand-accent-light',
          },
          {
            title: 'Clinic Registrations',
            description: t('admin.adminLegal.monitorAttendanceAndWaitlistTrends'),
            metric: `${clinicsData?.total ?? 0} clinics scheduled`,
            icon: <Calendar className="w-5 h-5" />,
            color: 'text-green-600',
          },
          {
            title: 'Provider Directory Usage',
            description: t('admin.adminLegal.seeWhichLegalAidProviders'),
            metric: `${providersData?.total ?? 0} providers listed`,
            icon: <Users className="w-5 h-5" />,
            color: 'text-purple-600',
          },
          {
            title: 'Guide Helpfulness',
            description: t('admin.adminLegal.trackHelpfulNotHelpfulRatings'),
            metric: `${guidesData?.total ?? 0} guides published`,
            icon: <BookOpen className="w-5 h-5" />,
            color: 'text-brand-accent',
          },
          {
            title: 'Calculator Usage',
            description: t('admin.adminLegal.monitorUseOfDeadlineFee'),
            metric: '3 calculators active',
            icon: <Calculator className="w-5 h-5" />,
            color: 'text-indigo-600',
          },
          {
            title: 'Court Directory Views',
            description: t('admin.adminLegal.seeWhichCourtLocationsPatrons'),
            metric: `${courtsData?.total ?? 0} courts listed`,
            icon: <MapPin className="w-5 h-5" />,
            color: 'text-rose-600',
          },
        ].map(report => (
          <div key={report.title} className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
            <div className={`${report.color} mb-3`}>{report.icon}</div>
            <h3 className="font-semibold text-brand-dark dark:text-earth-50 mb-1">{report.title}</h3>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{report.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-brand-accent">{report.metric}</span>
              <button className="text-xs text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-earth-50 flex items-center gap-1">
                <BarChart3 className="w-3 h-3" />
                View Report
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-800 dark:text-amber-200 text-sm">Detailed Analytics</p>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
              Full reporting is available through the backend API at <code className="font-mono">/legal/reporting/</code>.
              Use the analytics dashboard for cross-module statistics and trend analysis.
            </p>
          </div>
        </div>
      </div>
    </div>
  )

  const TAB_CONTENT: Record<AdminTab, React.ReactNode> = {
    overview: renderOverview(),
    clinics: renderClinics(),
    providers: renderProviders(),
    forms: renderForms(),
    guides: renderGuides(),
    courts: renderCourts(),
    calculators: renderCalculators(),
    reviews: renderReviews(),
    reporting: renderReporting(),
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Scale className="w-7 h-7 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50">
                Legal Resource Admin
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mt-0.5">
                Manage clinics, providers, forms, guides, and legal aid services
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Sidebar Nav */}
          <nav className="hidden md:flex flex-col w-48 flex-shrink-0 gap-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  activeTab === tab.id
                    ? 'bg-brand-accent text-white'
                    : 'text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-earth-700'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Mobile Tab Strip */}
          <div className="md:hidden w-full mb-4 -mx-4 px-4">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                    activeTab === tab.id
                      ? 'bg-brand-accent text-white'
                      : 'bg-brand-white dark:bg-earth-800 text-brand-dark/70 dark:text-brand-cream/80 border border-brand-border dark:border-earth-700'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 min-w-0">
            {TAB_CONTENT[activeTab]}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showClinicModal && (
        <ClinicFormModal
          onClose={() => setShowClinicModal(false)}
          onSave={(data) => createClinicMutation.mutate(data as Parameters<typeof createLegalClinic>[0])}
          topics={topics}
          saving={createClinicMutation.isPending}
        />
      )}
      {showGuideModal && (
        <GuideFormModal
          onClose={() => setShowGuideModal(false)}
          onSave={(data) => createGuideMutation.mutate(data as Parameters<typeof createLegalGuide>[0])}
          topics={topics}
          saving={createGuideMutation.isPending}
        />
      )}
    </div>
  )
}
