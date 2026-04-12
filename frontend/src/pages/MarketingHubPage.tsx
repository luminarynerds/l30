import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Sparkles,
  Clock,
  Mail,
  BarChart3,
  Star,
  Trash2,
  Copy,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { Link } from 'react-router-dom'
import AIContentGenerator from '@/components/marketing/AIContentGenerator'
import {
  getSavedContent,
  deleteSavedContent,
  toggleFavorite,
  getContentTypeLabel,
  CONTENT_TYPE_OPTIONS,
  type ContentType,
  type SavedContent,
} from '@/api/marketing-hub-api'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'
import { StaffLayout } from '../components/staff/StaffLayout'

type TabId = 'create' | 'history' | 'campaigns' | 'analytics'

interface Tab {
  id: TabId
  label: string
  icon: React.ElementType
}

const tabs: Tab[] = [
  { id: 'create', label: 'Create', icon: Sparkles },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'campaigns', label: 'Campaigns', icon: Mail },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
]

export default function MarketingHubPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const [activeTab, setActiveTab] = useState<TabId>('create')

  if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <AlertCircle className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Staff-Only Area</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">{t('marketingHub.staffOrAdminAccessRequired')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Sparkles className="w-8 h-8 text-lsc-orange" />
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Marketing Hub
            </h1>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            Create marketing materials with AI assistance using your library programs, events, and campaigns
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-lsc-orange text-white'
                  : 'bg-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'create' && (
          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <AIContentGenerator />
          </div>
        )}
        {activeTab === 'history' && <HistoryTab token={token!} />}
        {activeTab === 'campaigns' && <CampaignsLinkTab />}
        {activeTab === 'analytics' && <AnalyticsLinkTab />}
      </div>
    </div>
  )
}

// ==================== History Tab ====================

function HistoryTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [filterType, setFilterType] = useState<string>('all')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<SavedContent | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['marketing-hub-history', filterType, favoritesOnly],
    queryFn: () =>
      getSavedContent(token, clean({
        content_type: filterType !== 'all' ? (filterType as ContentType) : undefined,
        favorites_only: favoritesOnly,
        limit: 50,
      })),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteSavedContent(token, id),
    onSuccess: () => {
      toast.success(t('toast.marketingHub.contentDeleted'))
      queryClient.invalidateQueries({ queryKey: ['marketing-hub-history'] })
      setDeleteConfirm(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const favoriteMutation = useMutation({
    mutationFn: (id: number) => toggleFavorite(token, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-hub-history'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t('toast.copiedToClipboard'))
    } catch {
      toast.error(t('marketingHub.failedToCopyToClipboard'))
    }
  }

  const items = data?.items ?? []

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
        <div className="flex gap-3">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          >
            <option value="all">All Types</option>
            {CONTENT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-colors ${
              favoritesOnly
                ? 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-300 dark:border-yellow-700 text-yellow-700 dark:text-yellow-400'
                : 'border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/80'
            }`}
          >
            <Star className={`w-4 h-4 ${favoritesOnly ? 'fill-current' : ''}`} />
            Favorites
          </button>
        </div>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
          {data?.total ?? 0} saved items
        </p>
      </div>

      {/* Content List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-xl p-8 text-center border border-lsc-border dark:border-earth-700">
          <Clock className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-4" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            {favoritesOnly ? 'No favorite content yet' : 'No saved content yet. Generate some content and save it!'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 border-b border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-lsc-orange/10 text-lsc-orange">
                    {getContentTypeLabel(item.content_type)}
                  </span>
                  {item.title && (
                    <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                      {item.title}
                    </span>
                  )}
                  <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
                    {new Date(item.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => favoriteMutation.mutate(item.id)}
                    className="p-2 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors"
                    title={item.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        item.is_favorite
                          ? 'text-yellow-500 fill-current'
                          : 'text-lsc-dark/40 dark:text-lsc-cream/70'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => handleCopy(item.generated_text)}
                    className="p-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors"
                    title="Copy to clipboard"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(item)}
                    className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-4">
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-2">
                  Prompt: {item.user_prompt.length > 120 ? item.user_prompt.slice(0, 120) + '...' : item.user_prompt}
                </p>
                <div className="whitespace-pre-wrap text-lsc-dark dark:text-lsc-cream leading-relaxed text-sm">
                  {item.generated_text}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Delete Content?
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              This will permanently delete this saved content. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ==================== Campaigns Link Tab ====================

function CampaignsLinkTab(): React.ReactElement {
  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
      <Mail className="w-12 h-12 text-lsc-orange mx-auto mb-4" />
      <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
        Campaign Management
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6 max-w-md mx-auto">
        Create and manage email campaigns, track subscribers, and view campaign analytics.
        Generate content in the Create tab, then use it in your campaigns.
      </p>
      <Link
        to="/staff/marketing"
        className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors"
      >
        <Mail className="w-5 h-5" />
        Open Campaign Manager
        <ExternalLink className="w-4 h-4" />
      </Link>
    </div>
  )
}

// ==================== Analytics Link Tab ====================

function AnalyticsLinkTab(): React.ReactElement {
  return (

    <StaffLayout title="Marketing Hub">    <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
      <BarChart3 className="w-12 h-12 text-lsc-orange mx-auto mb-4" />
      <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
        Marketing Analytics
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6 max-w-md mx-auto">
        View subscriber growth, email performance metrics, interest distribution, and sharing analytics.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link
          to="/staff/marketing"
          className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors"
        >
          <BarChart3 className="w-5 h-5" />
          Campaign Analytics
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>
    </div>
  </StaffLayout>
  )
}
