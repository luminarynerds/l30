import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  Plus,
  RefreshCw,
  X,
  Loader2,
  Check,
  Search,
  BookOpen,
  Users,
  ShoppingCart,
  Bell,
  Calendar,
  TrendingUp,
  Package,
  AlertCircle,
  User,
  ExternalLink,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../components/ConfirmDialog'
import {
  getLibrarianReleases,
  getStaffAuthors,
  createAuthor,
  refreshAuthor,
  refreshAllAuthors,
  createPOFromReleases,
  type LibrarianReleaseItem,
  type Author,
  type AuthorCreate,
} from '../api/releases-api'
import { getVendors, getFunds, type Vendor, type Fund } from '../api/acquisition-api'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'
import { StaffLayout } from '../components/staff/StaffLayout'

type ActiveTab = 'releases' | 'authors' | 'settings'

export default function ReleasesManagementPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth()
  const [activeTab, setActiveTab] = useState<ActiveTab>('releases')
  const [isLoading, setIsLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Releases state
  const [releases, setReleases] = useState<LibrarianReleaseItem[]>([])
  const [releasesTotal, setReleasesTotal] = useState(0)
  const [releasesPage, setReleasesPage] = useState(1)
  const [releaseStatusFilter, setReleaseStatusFilter] = useState<'upcoming' | 'released' | ''>('')
  const [libraryStatusFilter, setLibraryStatusFilter] = useState<'new' | 'owned' | 'on_order' | ''>('')
  const [ageRatingFilter, setAgeRatingFilter] = useState<'child' | 'teen' | 'adult' | ''>('')
  const [minDemandFilter, setMinDemandFilter] = useState<number>(0)
  const [selectedReleases, setSelectedReleases] = useState<Set<string>>(new Set())

  // Authors state
  const [authors, setAuthors] = useState<Author[]>([])
  const [authorsTotal, setAuthorsTotal] = useState(0)
  const [authorsPage, setAuthorsPage] = useState(1)
  const [authorSearch, setAuthorSearch] = useState('')
  const [activeOnly, setActiveOnly] = useState(true)
  const [refreshingAuthorId, setRefreshingAuthorId] = useState<string | null>(null)

  // Author form state
  const [authorForm, setAuthorForm] = useState<AuthorCreate>({
    name: '',
    google_id: '',
    image_url: '',
    bio: '',
    website: '',
  })

  // PO creation state
  const [showPODialog, setShowPODialog] = useState(false)
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [funds, setFunds] = useState<Fund[]>([])
  const [selectedVendor, setSelectedVendor] = useState<number>(0)
  const [selectedFund, setSelectedFund] = useState<number>(0)
  const [useExistingDraft, setUseExistingDraft] = useState(true)

  // Refresh all state
  const [isRefreshingAll, setIsRefreshingAll] = useState(false)
  const [confirmRefreshAll, setConfirmRefreshAll] = useState(false)

  const isStaffOrAdmin =
    isAuthenticated && user && ['admin', 'super_admin', 'staff'].includes(user.role)
  const isAdmin = isAuthenticated && user && ['admin', 'super_admin'].includes(user.role)

  // Load releases
  const loadReleases = useCallback(async () => {
    setIsLoading(true)
    try {
      const params: Record<string, unknown> = {
        page: releasesPage,
        per_page: 25,
      }
      if (releaseStatusFilter) params.status = releaseStatusFilter
      if (libraryStatusFilter) params.library_status = libraryStatusFilter
      if (ageRatingFilter) params.age_rating = ageRatingFilter
      if (minDemandFilter > 0) params.min_demand = minDemandFilter

      const data = await getLibrarianReleases(params)
      setReleases(data.items)
      setReleasesTotal(data.total)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToLoadReleases'))
    } finally {
      setIsLoading(false)
    }
  }, [releasesPage, releaseStatusFilter, libraryStatusFilter, ageRatingFilter, minDemandFilter])

  // Load authors
  const loadAuthors = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getStaffAuthors({
        ...(authorSearch ? { q: authorSearch } : {}),
        active_only: activeOnly,
        page: authorsPage,
        per_page: 25,
      })
      setAuthors(data.items)
      setAuthorsTotal(data.total)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.releaseRadar.failedToLoadAuthors'))
    } finally {
      setIsLoading(false)
    }
  }, [authorsPage, authorSearch, activeOnly])

  // Load vendors and funds for PO creation
  const loadVendorsAndFunds = useCallback(async () => {
    try {
      const [vendorsData, fundsData] = await Promise.all([
        getVendors({ status: 'active' }),
        getFunds({ status: 'active' }),
      ])
      setVendors(vendorsData.items)
      setFunds(fundsData.items)
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
    }
  }, [])

  useEffect(() => {
    if (!isStaffOrAdmin) return
    if (activeTab === 'releases') {
      loadReleases()
      loadVendorsAndFunds()
    } else if (activeTab === 'authors') {
      loadAuthors()
    }
  }, [isStaffOrAdmin, activeTab, loadReleases, loadAuthors, loadVendorsAndFunds])

  // Handle author creation
  const handleCreateAuthor = async () => {
    if (!authorForm.name.trim()) {
      toast.error(t('releasesManagement.authorNameIsRequired'))
      return
    }
    setIsSubmitting(true)
    try {
      await createAuthor(clean({
        name: authorForm.name.trim(),
        google_id: authorForm.google_id?.trim() || undefined,
        image_url: authorForm.image_url?.trim() || undefined,
        bio: authorForm.bio?.trim() || undefined,
        website: authorForm.website?.trim() || undefined,
      }))
      toast.success(t('toast.releasesManagement.authorCreatedSuccessfully'))
      setShowForm(false)
      setAuthorForm({ name: '', google_id: '', image_url: '', bio: '', website: '' })
      loadAuthors()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.releasesManagement.failedToCreateAuthor'))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle author refresh
  const handleRefreshAuthor = async (authorId: string) => {
    setRefreshingAuthorId(authorId)
    try {
      const stats = await refreshAuthor(authorId)
      toast.success(t('toast.releasesManagement.refreshedBooksaddedAddedBooksupdatedUpdated', { booksadded: stats.books_added, booksupdated: stats.books_updated }))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.releasesManagement.failedToRefreshAuthor'))
    } finally {
      setRefreshingAuthorId(null)
    }
  }

  // Handle refresh all authors
  const handleRefreshAllAuthors = async () => {
    setIsRefreshingAll(true)
    setConfirmRefreshAll(false)
    try {
      const result = await refreshAllAuthors(true)
      toast.success(result.message)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.releasesManagement.failedToStartRefresh'))
    } finally {
      setIsRefreshingAll(false)
    }
  }

  // Handle release selection
  const toggleReleaseSelection = (bookId: string) => {
    setSelectedReleases((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(bookId)) {
        newSet.delete(bookId)
      } else {
        newSet.add(bookId)
      }
      return newSet
    })
  }

  const selectAllReleases = () => {
    const newReleases = releases.filter((r) => r.library_status === 'new')
    if (selectedReleases.size === newReleases.length) {
      setSelectedReleases(new Set())
    } else {
      setSelectedReleases(new Set(newReleases.map((r) => r.book.id)))
    }
  }

  // Handle PO creation
  const handleCreatePO = async () => {
    if (selectedReleases.size === 0) {
      toast.error(t('releasesManagement.selectAtLeastOneRelease'))
      return
    }
    if (!selectedVendor) {
      toast.error(t('toast.releasesManagement.selectAVendor'))
      return
    }
    if (!selectedFund) {
      toast.error(t('toast.releasesManagement.selectAFund'))
      return
    }

    setIsSubmitting(true)
    try {
      const result = await createPOFromReleases({
        tracker_book_ids: Array.from(selectedReleases),
        vendor_id: selectedVendor,
        fund_id: selectedFund,
        use_existing_draft: useExistingDraft,
      })
      toast.success(t('toast.releasesManagement.poPonumberCreatedWithItemsadded', { ponumber: result.po_number, itemsadded: result.items_added, catalogitemscreated: result.catalog_items_created }))
      setShowPODialog(false)
      setSelectedReleases(new Set())
      loadReleases()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.releasesManagement.failedToCreatePo'))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Format date
  const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return 'TBD'
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  // Get library status badge
  const getLibraryStatusBadge = (status: string) => {
    switch (status) {
      case 'new':
        return (
          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
            New
          </span>
        )
      case 'owned':
        return (
          <span className="px-2 py-1 text-xs rounded-full bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light">
            Owned
          </span>
        )
      case 'on_order':
        return (
          <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
            On Order
          </span>
        )
      default:
        return null
    }
  }

  // Get age rating badge
  const getAgeRatingBadge = (rating: string) => {
    switch (rating) {
      case 'child':
        return (
          <span className="px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
            Children
          </span>
        )
      case 'teen':
        return (
          <span className="px-2 py-1 text-xs rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
            Teen
          </span>
        )
      case 'adult':
        return (
          <span className="px-2 py-1 text-xs rounded-full bg-earth-100 text-earth-700 dark:bg-earth-700/30 dark:text-earth-300">
            Adult
          </span>
        )
      default:
        return null
    }
  }

  if (!isStaffOrAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <AlertCircle className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Staff-Only Area</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
            Staff or admin access required
          </p>
        </div>
      </div>
    )
  }

  const newReleasesCount = releases.filter((r) => r.library_status === 'new').length

  return (

    <StaffLayout title="Releases Management">    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              Release Alerts Management
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Track upcoming releases, manage authors, and create purchase orders
            </p>
          </div>
          {activeTab === 'authors' && (
            <button
              onClick={() => {
                setAuthorForm({ name: '', google_id: '', image_url: '', bio: '', website: '' })
                setShowForm(true)
              }}
              className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl flex items-center gap-2 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Author
            </button>
          )}
          {activeTab === 'releases' && selectedReleases.size > 0 && (
            <button
              onClick={() => setShowPODialog(true)}
              className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl flex items-center gap-2 transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              Create PO ({selectedReleases.size})
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-lsc-border dark:border-earth-700">
          {[
            { id: 'releases' as const, label: 'Upcoming Releases', icon: Calendar },
            { id: 'authors' as const, label: 'Authors', icon: Users },
            { id: 'settings' as const, label: 'Settings', icon: RefreshCw },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 font-medium border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'border-lsc-orange text-lsc-orange'
                  : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
          </div>
        ) : activeTab === 'releases' ? (
          /* Releases Tab */
          <div>
            {/* Filters */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Release Status
                  </label>
                  <select
                    value={releaseStatusFilter}
                    onChange={(e) => setReleaseStatusFilter(e.target.value as typeof releaseStatusFilter)}
                    className="w-full px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="released">Released</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Library Status
                  </label>
                  <select
                    value={libraryStatusFilter}
                    onChange={(e) => setLibraryStatusFilter(e.target.value as typeof libraryStatusFilter)}
                    className="w-full px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All</option>
                    <option value="new">{t('releasesManagement.newNotInLibrary')}</option>
                    <option value="owned">Owned</option>
                    <option value="on_order">On Order</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Age Rating
                  </label>
                  <select
                    value={ageRatingFilter}
                    onChange={(e) => setAgeRatingFilter(e.target.value as typeof ageRatingFilter)}
                    className="w-full px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All</option>
                    <option value="child">Children</option>
                    <option value="teen">Teen</option>
                    <option value="adult">Adult</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Min Demand Score
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minDemandFilter}
                    onChange={(e) => setMinDemandFilter(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-lsc-cream dark:bg-lsc-brown rounded-lg">
                    <BookOpen className="w-5 h-5 text-lsc-orange" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Releases</p>
                    <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{releasesTotal}</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                    <Package className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">New Titles</p>
                    <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{newReleasesCount}</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-earth-100 dark:bg-earth-800/30 rounded-lg">
                    <ShoppingCart className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Selected</p>
                    <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{selectedReleases.size}</p>
                  </div>
                </div>
              </div>
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">High Demand</p>
                    <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {releases.filter((r) => r.demand_score >= 5).length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Releases Table */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl overflow-hidden border border-lsc-border dark:border-earth-700">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-lsc-cream dark:bg-lsc-brown">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedReleases.size === newReleasesCount && newReleasesCount > 0}
                          onChange={selectAllReleases}
                          className="rounded border-lsc-border"
                          aria-label={t('releasesManagement.selectAllNewReleases')}
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Title
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Author
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Release Date
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Library Status
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Age
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Demand
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                        Price
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {releases.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-12 text-center">
                          <BookOpen className="w-12 h-12 text-lsc-dark/40 dark:text-lsc-cream/70 mx-auto mb-3" />
                          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No releases found</p>
                        </td>
                      </tr>
                    ) : (
                      releases.map((release) => (
                        <tr
                          key={release.book.id}
                          className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors"
                        >
                          <td className="px-4 py-3">
                            {release.library_status === 'new' && (
                              <input
                                type="checkbox"
                                checked={selectedReleases.has(release.book.id)}
                                onChange={() => toggleReleaseSelection(release.book.id)}
                                className="rounded border-lsc-border"
                                aria-label={`Select ${release.book.title}`}
                              />
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {release.book.cover_url ? (
                                <img
                                  src={release.book.cover_url}
                                  alt=""
                                  className="w-10 h-14 object-cover rounded shadow-sm"
                                />
                              ) : (
                                <div className="w-10 h-14 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center">
                                  <BookOpen className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/60" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                  {release.book.title}
                                </p>
                                {release.book.isbn_13 && (
                                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
                                    {release.book.isbn_13}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            {release.author_name}
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4" />
                              {formatDate(release.book.release_date)}
                            </div>
                          </td>
                          <td className="px-4 py-3">{getLibraryStatusBadge(release.library_status)}</td>
                          <td className="px-4 py-3">{getAgeRatingBadge(release.book.age_rating)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
                              <span
                                className={`font-medium ${
                                  release.demand_score >= 5
                                    ? 'text-lsc-orange'
                                    : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                                }`}
                              >
                                {release.demand_score}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            {release.book.list_price ? `$${release.book.list_price.toFixed(2)}` : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {releasesTotal > 25 && (
                <div className="px-4 py-3 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Showing {(releasesPage - 1) * 25 + 1} to {Math.min(releasesPage * 25, releasesTotal)} of{' '}
                    {releasesTotal}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setReleasesPage((p) => Math.max(1, p - 1))}
                      disabled={releasesPage === 1}
                      className="px-3 py-1 rounded-lg border border-lsc-border dark:border-earth-700 text-sm disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setReleasesPage((p) => p + 1)}
                      disabled={releasesPage * 25 >= releasesTotal}
                      className="px-3 py-1 rounded-lg border border-lsc-border dark:border-earth-700 text-sm disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'authors' ? (
          /* Authors Tab */
          <div>
            {/* Search/Filter */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 mb-6 border border-lsc-border dark:border-earth-700">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
                  <input
                    type="text"
                    placeholder={t('placeholder.releasesManagement.searchAuthors')}
                    aria-label={t('aria.indieAuthorBrowse.searchAuthors')}
                    value={authorSearch}
                    onChange={(e) => setAuthorSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                  <input
                    type="checkbox"
                    checked={activeOnly}
                    onChange={(e) => setActiveOnly(e.target.checked)}
                    className="rounded border-lsc-border"
                  />
                  Active authors only
                </label>
              </div>
            </div>

            {/* Authors Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {authors.length === 0 ? (
                <div className="col-span-full bg-lsc-white dark:bg-earth-800 rounded-xl p-12 text-center border border-lsc-border dark:border-earth-700">
                  <User className="w-12 h-12 text-lsc-dark/40 dark:text-lsc-cream/70 mx-auto mb-3" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No authors found</p>
                </div>
              ) : (
                authors.map((author) => (
                  <div
                    key={author.id}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                  >
                    <div className="flex items-start gap-4">
                      {author.image_url ? (
                        <img
                          src={author.image_url}
                          alt=""
                          className="w-16 h-16 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
                          <User className="w-8 h-8 text-lsc-dark/40 dark:text-lsc-cream/70" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={author.name}>
                          {author.name}
                        </h3>
                        <div className="flex items-center gap-3 mt-1 text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {author.follower_count} followers
                          </span>
                          {!author.is_active && (
                            <span className="px-2 py-0.5 text-xs bg-earth-100 dark:bg-earth-700 rounded">
                              Inactive
                            </span>
                          )}
                        </div>
                        {author.website && (
                          <a
                            href={author.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-lsc-orange hover:underline flex items-center gap-1 mt-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Website
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => handleRefreshAuthor(author.id)}
                        disabled={refreshingAuthorId === author.id}
                        className="flex-1 px-3 py-2 text-sm bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-xl hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80 flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {refreshingAuthorId === author.id ? (
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                        ) : (
                          <RefreshCw className="w-4 h-4" />
                        )}
                        Refresh Books
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Authors Pagination */}
            {authorsTotal > 25 && (
              <div className="mt-6 flex items-center justify-between">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Showing {(authorsPage - 1) * 25 + 1} to {Math.min(authorsPage * 25, authorsTotal)} of{' '}
                  {authorsTotal}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAuthorsPage((p) => Math.max(1, p - 1))}
                    disabled={authorsPage === 1}
                    className="px-3 py-1 rounded-lg border border-lsc-border dark:border-earth-700 text-sm disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setAuthorsPage((p) => p + 1)}
                    disabled={authorsPage * 25 >= authorsTotal}
                    className="px-3 py-1 rounded-lg border border-lsc-border dark:border-earth-700 text-sm disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Settings Tab */
          <div className="max-w-2xl">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                Bulk Operations
              </h2>
              <div className="space-y-6">
                <div className="p-4 bg-lsc-cream dark:bg-lsc-brown rounded-xl">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-white dark:bg-earth-800 rounded-lg">
                      <RefreshCw className="w-6 h-6 text-lsc-orange" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                        Refresh All Authors
                      </h3>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        Fetch the latest book information from external sources for all tracked authors. This
                        operation runs in the background and may take several minutes.
                      </p>
                      {isAdmin ? (
                        <button
                          onClick={() => setConfirmRefreshAll(true)}
                          disabled={isRefreshingAll}
                          className="mt-4 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl flex items-center gap-2 disabled:opacity-50"
                        >
                          {isRefreshingAll ? (
                            <>
                              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              Starting...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="w-4 h-4" />
                              Refresh All Authors
                            </>
                          )}
                        </button>
                      ) : (
                        <p className="mt-4 text-sm text-yellow-600 dark:text-yellow-400">
                          Admin access required for this operation.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-lsc-cream dark:bg-lsc-brown rounded-xl">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-white dark:bg-earth-800 rounded-lg">
                      <Bell className="w-6 h-6 text-lsc-orange" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                        Notification Settings
                      </h3>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        Configure how patrons receive notifications about new releases from authors they follow.
                      </p>
                      <p className="mt-4 text-sm text-lsc-dark/50 dark:text-lsc-cream/70">
                        Coming soon...
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Author Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
              <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Add New Author
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleCreateAuthor()
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={authorForm.name}
                  onChange={(e) => setAuthorForm({ ...authorForm, name: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Google Books ID
                </label>
                <input
                  type="text"
                  value={authorForm.google_id || ''}
                  onChange={(e) => setAuthorForm({ ...authorForm, google_id: e.target.value })}
                  placeholder={t('releasesManagement.optionalForExternalDataSync')}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Image URL
                </label>
                <input
                  type="url"
                  value={authorForm.image_url || ''}
                  onChange={(e) => setAuthorForm({ ...authorForm, image_url: e.target.value })}
                  placeholder={t('placeholder.admin.https1')}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Website
                </label>
                <input
                  type="url"
                  value={authorForm.website || ''}
                  onChange={(e) => setAuthorForm({ ...authorForm, website: e.target.value })}
                  placeholder={t('placeholder.admin.https1')}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Bio
                </label>
                <textarea
                  value={authorForm.bio || ''}
                  onChange={(e) => setAuthorForm({ ...authorForm, bio: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  {isSubmitting ? 'Creating...' : 'Create Author'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create PO Dialog */}
      {showPODialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
              <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Create Purchase Order
              </h2>
              <button
                onClick={() => setShowPODialog(false)}
                className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Creating a purchase order for <strong>{selectedReleases.size}</strong> selected releases.
              </p>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Vendor *
                </label>
                <select
                  value={selectedVendor}
                  onChange={(e) => setSelectedVendor(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                >
                  <option value={0}>Select a vendor...</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Fund *
                </label>
                <select
                  value={selectedFund}
                  onChange={(e) => setSelectedFund(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                >
                  <option value={0}>Select a fund...</option>
                  {funds.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (${(f.current_balance ?? 0).toLocaleString()} available)
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                <input
                  type="checkbox"
                  checked={useExistingDraft}
                  onChange={(e) => setUseExistingDraft(e.target.checked)}
                  className="rounded border-lsc-border"
                />
                Add to existing draft PO if available
              </label>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => setShowPODialog(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreatePO}
                  disabled={isSubmitting || !selectedVendor || !selectedFund}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <ShoppingCart className="w-4 h-4" />
                  )}
                  {isSubmitting ? 'Creating...' : 'Create PO'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Refresh All Dialog */}
      <ConfirmDialog
        isOpen={confirmRefreshAll}
        title="Refresh All Authors?"
        message="This will fetch the latest book information from external sources for all tracked authors. The operation runs in the background and may take several minutes to complete."
        confirmText="Start Refresh"
        cancelText="Cancel"
        confirmVariant="primary"
        onConfirm={handleRefreshAllAuthors}
        onCancel={() => setConfirmRefreshAll(false)}
      />
    </div>
  </StaffLayout>
  )
}
