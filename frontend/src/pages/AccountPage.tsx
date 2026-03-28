import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import {
  getMyCheckouts,
  getMyHolds,
  getMyHistory,
  getMyFinesSummary,
  renewCheckout,
  cancelHold,
  getMyFavorites,
  removeFavorite,
  getMyLists,
  createList,
  getList,
  deleteList,
  removeFromList,
  updateListPrivacy,
  getMyEventRegistrations,
  Checkout,
  Hold,
  FinesSummary,
  Favorite,
  ReadingList,
  ReadingListWithItems,
  MyEventRegistration,
} from '../services/api'
import {
  User, LogIn, UserPlus, LogOut, Book, Clock, DollarSign,
  Loader2, RefreshCw, AlertCircle, Settings, Bell, Shield, History,
  Calendar, ChevronRight, Eye, EyeOff, Heart, List, Trash2, MapPin, CreditCard, BookMarked, BookOpen, ClipboardList,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from '@/i18n'

const MyBooksPage = lazy(() => import('./MyBooksPage'))
import { fetchApi } from '@/lib/api-client'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { NotificationsSection } from '../components/account/NotificationsSection'
import { ListsSection } from '../components/account/ListsSection'
import { SecuritySection } from '../components/account/SecuritySection'
import { useSessions, usePasswordChange } from '../hooks/useSecurity'
import { getNotificationPreferences, updateNotificationPreferences, NotificationPreferences } from '@/api/notifications-api'
import { getActiveBorrows, returnEbook, type EbookBorrow } from '@/api/domains/content/indie-api'

/** Unified item for displaying both library checkouts and indie borrows together */
type UnifiedCheckoutItem =
  | { type: 'library'; data: Checkout }
  | { type: 'indie'; data: EbookBorrow }

type AuthMode = 'login' | 'register'
type AccountTab = 'overview' | 'checkouts' | 'ebooks' | 'holds' | 'favorites' | 'lists' | 'history' | 'settings' | 'notifications' | 'security' | 'author-dashboard'

// Genre labels for personalization display
const GENRE_LABELS: Record<string, string> = {
  fiction: 'Fiction',
  mystery: 'Mystery & Thriller',
  'sci-fi': 'Sci-Fi & Fantasy',
  romance: 'Romance',
  biography: 'Biography & Memoir',
  history: 'History',
  children: "Children's",
  art: 'Art & Design',
  travel: 'Travel & Culture',
  science: 'Science & Nature',
  adventure: 'Action & Adventure',
  music: 'Music & Film',
}

interface OnboardingStatus {
  preferred_genres?: string[]
  reading_goal?: string
  home_branch_name?: string
}

export default function AccountPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading, isAuthenticated, login, register, logout, updateProfile } = useAuth()
  const [mode, setMode] = useState<AuthMode>('login')
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') as AccountTab | null
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab && ['overview', 'checkouts', 'ebooks', 'holds', 'favorites', 'lists', 'history', 'settings', 'notifications', 'security', 'author-dashboard'].includes(initialTab) ? initialTab : 'overview')
  const [showPassword, setShowPassword] = useState(false)
  
  const [checkouts, setCheckouts] = useState<Checkout[]>([])
  const [holds, setHolds] = useState<Hold[]>([])
  const [history, setHistory] = useState<Checkout[]>([])
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [lists, setLists] = useState<ReadingList[]>([])
  const [myEvents, setMyEvents] = useState<MyEventRegistration[]>([])
  const [finesSummary, setFinesSummary] = useState<FinesSummary>({ total_outstanding: 0, total_paid: 0, outstanding_count: 0, paid_count: 0 })
  
  const [indieBorrows, setIndieBorrows] = useState<EbookBorrow[]>([])

  const [checkoutsLoading, setCheckoutsLoading] = useState(false)
  const [indieBorrowsLoading, setIndieBorrowsLoading] = useState(false)
  const [holdsLoading, setHoldsLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [favoritesLoading, setFavoritesLoading] = useState(false)
  const [listsLoading, setListsLoading] = useState(false)
  const [eventsLoading, setEventsLoading] = useState(false)
  const [renewingId, setRenewingId] = useState<number | null>(null)
  const [returningBorrowId, setReturningBorrowId] = useState<number | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [removingFavId, setRemovingFavId] = useState<number | null>(null)
  const [deletingListId, setDeletingListId] = useState<number | null>(null)
  const [creatingList, setCreatingList] = useState(false)

  const [subscription, setSubscription] = useState<{ tier: string; status: string; expires_at: string; can_borrow: boolean } | null>(null)

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences | null>(null)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifSaving, setNotifSaving] = useState(false)
  const [isSavingPrivacy, setIsSavingPrivacy] = useState(false)

  // Security: sessions + password change
  const sessionsHook = useSessions(token)
  const passwordHook = usePasswordChange(token)

  // Fetch personalized onboarding status for display in overview tab
  const { data: onboardingStatus } = useQuery<OnboardingStatus>({
    queryKey: ['onboarding-status'],
    queryFn: () => api.get(`${API_BASE}/patrons/me/onboarding-status`),
    enabled: isAuthenticated && !!user?.onboarding_completed_at,
  })

  const [formData, setFormData] = useState({ email: '', password: '', first_name: '', last_name: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchCheckouts = useCallback(async () => {
    if (!token) return
    setCheckoutsLoading(true)
    try {
      const data = await getMyCheckouts(token)
      setCheckouts(data)
    } catch (err) {
      toast.error(t('account.failedToLoadCheckouts'))
    } finally {
      setCheckoutsLoading(false)
    }
  }, [token])

  const fetchIndieBorrows = useCallback(async () => {
    setIndieBorrowsLoading(true)
    try {
      const data = await getActiveBorrows()
      setIndieBorrows(data)
    } catch {
      // Non-critical — don't toast, just silently fail
    } finally {
      setIndieBorrowsLoading(false)
    }
  }, [])

  const fetchHolds = useCallback(async () => {
    if (!token) return
    setHoldsLoading(true)
    try {
      const data = await getMyHolds(token)
      setHolds(data)
    } catch (err) {
      toast.error(t('account.failedToLoadHolds'))
    } finally {
      setHoldsLoading(false)
    }
  }, [token])

  const fetchHistory = useCallback(async () => {
    if (!token) return
    setHistoryLoading(true)
    try {
      const data = await getMyHistory(token)
      setHistory(data)
    } catch (err) {
      toast.error(t('account.failedToLoadHistory'))
    } finally {
      setHistoryLoading(false)
    }
  }, [token])

  const fetchFavorites = useCallback(async () => {
    if (!token) return
    setFavoritesLoading(true)
    try {
      const data = await getMyFavorites(token)
      setFavorites(data)
    } catch (err) {
      toast.error(t('account.failedToLoadFavorites'))
    } finally {
      setFavoritesLoading(false)
    }
  }, [token])

  const fetchLists = useCallback(async () => {
    if (!token) return
    setListsLoading(true)
    try {
      const data = await getMyLists(token)
      setLists(data)
    } catch (err) {
      toast.error(t('account.failedToLoadLists'))
    } finally {
      setListsLoading(false)
    }
  }, [token])

  const fetchFines = useCallback(async () => {
    if (!token) return
    try {
      const data = await getMyFinesSummary(token)
      setFinesSummary(data)
    } catch (err) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
    }
  }, [token])

  const fetchEvents = useCallback(async () => {
    if (!token) return
    setEventsLoading(true)
    try {
      const data = await getMyEventRegistrations()
      setMyEvents(data)
    } catch (err) {
      toast.error(t('account.failedToLoadEventRegistrations'))
    } finally {
      setEventsLoading(false)
    }
  }, [token])

  const loadNotificationPrefs = useCallback(async () => {
    if (!token) return
    setNotifLoading(true)
    try {
      const prefs = await getNotificationPreferences(token)
      setNotifPrefs(prefs)
    } catch (err) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setNotifLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchCheckouts()
      fetchIndieBorrows()
      fetchHolds()
      fetchFines()
      fetchEvents()
      // Fetch subscription status (non-blocking)
      fetchApi<{ tier: string; status: string; expires_at: string; can_borrow: boolean }>('/ebook-access-cards/my-card')
        .then(setSubscription)
        .catch(() => {}) // 404 = no subscription, ignore
    }
  }, [isAuthenticated, token, fetchCheckouts, fetchIndieBorrows, fetchHolds, fetchFines, fetchEvents])

  useEffect(() => {
    if (isAuthenticated && token && activeTab === 'favorites') {
      fetchFavorites()
    }
  }, [isAuthenticated, token, activeTab, fetchFavorites])

  useEffect(() => {
    if (isAuthenticated && token && activeTab === 'lists') {
      fetchLists()
    }
  }, [isAuthenticated, token, activeTab, fetchLists])

  useEffect(() => {
    if (activeTab === 'notifications' && isAuthenticated && !notifPrefs) {
      loadNotificationPrefs()
    }
  }, [activeTab, isAuthenticated, notifPrefs, loadNotificationPrefs])

  useEffect(() => {
    if (activeTab === 'security' && isAuthenticated) {
      sessionsHook.fetch()
    }
  }, [activeTab, isAuthenticated]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleNotifUpdate = async (field: string, value: boolean | number) => {
    if (!token) return
    setNotifSaving(true)
    try {
      const result = await updateNotificationPreferences(token, { [field]: value })
      setNotifPrefs(result.preferences)
      toast.success(t('account.preferenceUpdated'))
    } catch (err) {
      toast.error(t('account.failedToUpdatePreference'))
    } finally {
      setNotifSaving(false)
    }
  }

  const handleRenew = async (checkoutId: number) => {
    if (!token) return
    setRenewingId(checkoutId)
    try {
      await renewCheckout(token, checkoutId)
      toast.success(t('account.itemRenewedSuccessfully'))
      await fetchCheckouts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('account.failedToRenew'))
    } finally {
      setRenewingId(null)
    }
  }

  const handleReturnBorrow = async (borrowId: number) => {
    setReturningBorrowId(borrowId)
    try {
      await returnEbook(borrowId)
      toast.success(t('account.ebookReturnedSuccessfully'))
      await fetchIndieBorrows()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('account.failedToReturnEbook'))
    } finally {
      setReturningBorrowId(null)
    }
  }

  const handleRefreshAll = () => {
    fetchCheckouts()
    fetchIndieBorrows()
  }

  /** Merge library checkouts + indie borrows, sorted by due date (soonest first) */
  const unifiedCheckouts: UnifiedCheckoutItem[] = [
    ...checkouts.map((c): UnifiedCheckoutItem => ({ type: 'library', data: c })),
    ...indieBorrows.map((b): UnifiedCheckoutItem => ({ type: 'indie', data: b })),
  ].sort((a, b) => {
    const dateA = a.type === 'library' ? a.data.due_date : a.data.due_at
    const dateB = b.type === 'library' ? b.data.due_date : b.data.due_at
    return new Date(dateA).getTime() - new Date(dateB).getTime()
  })

  const handleCancelHold = async (holdId: number) => {
    if (!token) return
    setCancellingId(holdId)
    try {
      await cancelHold(token, holdId)
      toast.success(t('account.holdCancelledSuccessfully'))
      await fetchHolds()
    } catch (err) {
      toast.error(t('account.failedToCancelHold2'))
    } finally {
      setCancellingId(null)
    }
  }

  const handleRemoveFavorite = async (catalogItemId: number) => {
    if (!token) return
    setRemovingFavId(catalogItemId)
    try {
      await removeFavorite(token, catalogItemId)
      toast.success(t('account.removedFromFavorites'))
      await fetchFavorites()
    } catch (err) {
      toast.error(t('account.failedToRemoveFavorite2'))
    } finally {
      setRemovingFavId(null)
    }
  }

  const handleDeleteList = async (listId: number) => {
    if (!token) return
    setDeletingListId(listId)
    try {
      await deleteList(token, listId)
      toast.success(t('account.listDeleted'))
      await fetchLists()
    } catch (err) {
      toast.error(t('account.failedToDeleteList'))
    } finally {
      setDeletingListId(null)
    }
  }

  const handleCreateList = async (name: string, description?: string): Promise<ReadingList | null> => {
    if (!token) return null
    setCreatingList(true)
    try {
      const newList = await createList(token, name, description)
      toast.success(t('account.listCreated'))
      await fetchLists()
      return newList
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('account.failedToCreateList'))
      return null
    } finally {
      setCreatingList(false)
    }
  }

  const handleGetList = async (listId: number): Promise<ReadingListWithItems | null> => {
    if (!token) return null
    try {
      return await getList(token, listId)
    } catch (err) {
      toast.error(t('account.failedToLoadList'))
      return null
    }
  }

  const handleRemoveItemFromList = async (listId: number, catalogItemId: number): Promise<boolean> => {
    if (!token) return false
    try {
      await removeFromList(token, listId, catalogItemId)
      toast.success(t('account.itemRemovedFromList'))
      return true
    } catch (err) {
      toast.error(t('account.failedToRemoveItem'))
      return false
    }
  }

  const handleUpdateListPrivacy = async (listId: number, isPublic: boolean): Promise<ReadingList | null> => {
    if (!token) return null
    try {
      const updated = await updateListPrivacy(token, listId, isPublic)
      toast.success(isPublic ? t('account.listMadePublic') : t('account.listMadePrivate'))
      setLists(prev => prev.map(l => l.id === listId ? { ...l, is_public: isPublic } : l))
      return updated
    } catch (err) {
      toast.error(t('account.failedToUpdateListPrivacy'))
      return null
    }
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (mode === 'login') {
        await login(formData.email, formData.password)
        toast.success(t('account.loggedInSuccess'))
      } else {
        await register({ email: formData.email, password: formData.password, first_name: formData.first_name, last_name: formData.last_name })
        toast.success(t('account.accountCreatedSuccess'))
      }
      setFormData({ email: '', password: '', first_name: '', last_name: '' })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('account.authFailed'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success(t('account.loggedOutSuccess'))
    } catch (err) {
      toast.error(t('account.logoutFailed'))
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream dark:bg-lsc-dark flex items-center justify-center" role="status">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        <span className="sr-only">{t('account.loadingAccount')}</span>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream dark:bg-lsc-dark py-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-md p-8">
            <div className="flex items-center justify-center mb-6">
              <User className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-cream/70" />
            </div>
            <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream text-center mb-6">
              {mode === 'login' ? t('account.signIn') : t('account.createAccount')}
            </h2>
            
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">{t('account.firstName')}</label>
                  <input
                    type="text"
                    placeholder={t('account.yourFirstName')}
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-earth-900 border border-lsc-border dark:border-earth-600 rounded-2xl text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                    required
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">{t('account.email')}</label>
                <input
                  type="email"
                  placeholder={t('account.yourEmail')}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 bg-white dark:bg-earth-900 border border-lsc-border dark:border-earth-600 rounded-2xl text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">{t('account.password')}</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-earth-900 border border-lsc-border dark:border-earth-600 rounded-2xl text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? t('account.hidePassword') : t('account.showPassword')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-lsc-orange text-white py-2 rounded-2xl hover:bg-lsc-orange transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : mode === 'login' ? (
                  <>
                    <LogIn className="w-5 h-5" />
                    {t('account.signIn')}
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    {t('account.createAccount')}
                  </>
                )}
              </button>
            </form>
            
            <div className="mt-4 text-center">
              <button
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream text-sm"
              >
                {mode === 'login' ? t('account.dontHaveAccount') : t('account.alreadyHaveAccount')}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'overview' as const, label: t('account.tabOverview'), icon: User },
    { id: 'checkouts' as const, label: t('account.tabCheckouts'), icon: Book },
    { id: 'ebooks' as const, label: t('account.tabEbooks'), icon: BookMarked },
    { id: 'holds' as const, label: t('account.tabHolds'), icon: Clock },
    { id: 'favorites' as const, label: t('account.tabFavorites'), icon: Heart },
    { id: 'lists' as const, label: t('account.tabLists'), icon: List },
    { id: 'history' as const, label: t('account.tabHistory'), icon: History },
    { id: 'settings' as const, label: t('account.tabSettings'), icon: Settings },
    { id: 'notifications' as const, label: t('account.tabNotifications'), icon: Bell },
    { id: 'security' as const, label: t('account.tabSecurity'), icon: Shield },
    ...(user?.indie_author ? [{ id: 'author-dashboard' as const, label: t('account.tabAuthorDashboard'), icon: BookMarked }] : []),
  ]

  return (
    <div className="min-h-screen bg-cream dark:bg-lsc-dark">
      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">{t('account.myAccount')}</h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream mt-1">{t('account.welcomeBack', { name: user?.first_name ?? '' })}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
          >
            <LogOut className="w-5 h-5" />
            {t('account.signOut')}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-md p-4">
              <nav className="space-y-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-colors ${
                        activeTab === tab.id
                          ? 'bg-lsc-orange text-white'
                          : 'text-lsc-dark/60 dark:text-lsc-cream/80 hover:bg-sage/10'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{tab.label}</span>
                      <ChevronRight className="w-4 h-4 ml-auto" />
                    </button>
                  )
                })}
              </nav>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-md p-6">
              {activeTab === 'overview' && (
                <div>
                  {/* Personalized welcome + account quick actions */}
                  {user?.onboarding_completed_at && (
                    <section className="bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-xl p-4 md:p-6 border border-lsc-orange/20 dark:border-lsc-orange/10 mb-6">
                      <div className="flex items-baseline justify-between mb-4">
                        <h2 className="font-serif font-bold text-base md:text-lg text-lsc-dark dark:text-lsc-cream">
                          {t('home.welcome.greeting', { name: user.first_name })}
                        </h2>
                        <Link
                          to="/account/preferences"
                          className="text-xs text-sage-800 dark:text-lsc-orange-light font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded px-2 py-1"
                        >
                          {t('home.welcome.customize')} →
                        </Link>
                      </div>

                      {/* Account quick actions + personalization grid */}
                      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* My Holds */}
                        <button
                          onClick={() => setActiveTab('holds')}
                          className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
                        >
                          <ClipboardList className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
                          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                            {t('home.welcome.myHolds')}
                          </span>
                        </button>

                        {/* Renew Items */}
                        <button
                          onClick={() => setActiveTab('checkouts')}
                          className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
                        >
                          <RefreshCw className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
                          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                            {t('home.welcome.renewItems')}
                          </span>
                        </button>

                        {/* Genre shortcuts */}
                        {onboardingStatus?.preferred_genres?.slice(0, 2).map((genre) => (
                          <Link
                            key={genre}
                            to={`/catalog?genre=${encodeURIComponent(genre)}`}
                            className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
                          >
                            <BookOpen className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
                            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">
                              {GENRE_LABELS[genre] || genre}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </section>
                  )}

                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">{t('account.accountOverview')}</h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <div className="bg-sage/10 dark:bg-sage/20 rounded-2xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Book className="w-6 h-6 text-lsc-dark/70 dark:text-lsc-cream/70" />
                        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.activeCheckouts')}</span>
                      </div>
                      <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {checkouts.filter(c => c.status === 'active' || c.status === 'overdue').length + indieBorrows.length}
                      </p>
                    </div>

                    <div className="bg-amber/10 dark:bg-amber-900/20 rounded-2xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Clock className="w-6 h-6 text-amber" />
                        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.activeHolds')}</span>
                      </div>
                      <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {holds.filter(h => h.status === 'pending' || h.status === 'ready').length}
                      </p>
                    </div>

                    <div className="bg-red-50 dark:bg-red-900/20 rounded-2xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <DollarSign className="w-6 h-6 text-red-600 dark:text-red-400" />
                        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.outstandingFines')}</span>
                      </div>
                      <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">${Number(finesSummary.total_outstanding ?? 0).toFixed(2)}</p>
                    </div>
                  </div>

                  {/* Quick links + Subscription */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    <button
                      onClick={() => setActiveTab('ebooks')}
                      className="flex items-center gap-4 p-4 bg-lsc-orange/5 dark:bg-lsc-orange/10 rounded-2xl border border-lsc-orange/20 hover:border-lsc-orange/40 transition-colors text-left w-full"
                    >
                      <BookMarked className="w-8 h-8 text-lsc-orange flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('account.myEbooks')}</p>
                        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">{t('account.viewAllBorrowedEbooks')}</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-lsc-orange/50 ml-auto" />
                    </button>

                    {subscription ? (
                      <Link
                        to="/indie/vault/my-subscription"
                        className="flex items-center gap-4 p-4 bg-green-50 dark:bg-green-900/10 rounded-2xl border border-green-200 dark:border-green-800/30 hover:border-green-300 dark:hover:border-green-700/50 transition-colors"
                      >
                        <CreditCard className="w-8 h-8 text-green-600 dark:text-green-400 flex-shrink-0" />
                        <div>
                          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                            {t('account.indieCard')}
                          </p>
                          <p className="text-sm text-green-600 dark:text-green-400">
                            {subscription.status === 'active' ? t('account.accountActive') : subscription.status === 'cancelled' ? t('account.cancelled') : t('account.accountExpired')}
                            {subscription.status === 'active' && ` · ${t('account.expires', { date: new Date(subscription.expires_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) })}`}
                          </p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-green-500/50 ml-auto" />
                      </Link>
                    ) : (
                      <Link
                        to="/indie/vault/subscribe"
                        className="flex items-center gap-4 p-4 bg-earth-50 dark:bg-earth-800/50 rounded-2xl border border-earth-200 dark:border-earth-700 hover:border-lsc-orange/40 transition-colors"
                      >
                        <CreditCard className="w-8 h-8 text-earth-400 dark:text-earth-500 flex-shrink-0" />
                        <div>
                          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('account.indieCard')}</p>
                          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">{t('account.accessCardsStartingAt')}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-earth-400/50 ml-auto" />
                      </Link>
                    )}
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('account.recentCheckouts')}</h3>
                      {(checkoutsLoading && indieBorrowsLoading) ? (
                        <div role="status"><Loader2 className="w-6 h-6 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /><span className="sr-only">{t('account.loadingCheckouts')}</span></div>
                      ) : unifiedCheckouts.length === 0 ? (
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noActiveCheckouts')}</p>
                      ) : (
                        <div className="space-y-2">
                          {unifiedCheckouts.slice(0, 3).map(item => {
                            const key = item.type === 'library' ? `lib-${item.data.id}` : `indie-${item.data.id}`
                            const title = item.type === 'library' ? item.data.item_title : item.data.ebook_title
                            const dueDate = item.type === 'library' ? item.data.due_date : item.data.due_at
                            return (
                              <div key={key} className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-2xl">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ${
                                    item.type === 'library'
                                      ? 'bg-[#e0f2fe] text-[#075985] dark:bg-[#0c4a6e]/50 dark:text-[#bae6fd]'
                                      : 'bg-[#ede9fe] text-[#5b21b6] dark:bg-[#4c1d95]/50 dark:text-[#c4b5fd]'
                                  }`}>
                                    {item.type === 'library' ? t('account.book') : t('account.ebook')}
                                  </span>
                                  <div>
                                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">{title}</p>
                                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.due', { date: formatDate(dueDate) })}</p>
                                  </div>
                                </div>
                                {isOverdue(dueDate) && (
                                  <AlertCircle className="w-5 h-5 text-red-600" />
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('account.activeHolds')}</h3>
                      {holdsLoading ? (
                        <div role="status"><Loader2 className="w-6 h-6 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /><span className="sr-only">{t('account.loadingHolds')}</span></div>
                      ) : holds.length === 0 ? (
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noActiveHolds')}</p>
                      ) : (
                        <div className="space-y-2">
                          {holds.slice(0, 3).map(hold => (
                            <div key={hold.id} className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-2xl">
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{hold.item_title}</p>
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                  {hold.status === 'ready' ? t('account.readyForPickup') : t('account.position', { position: hold.position })}
                                </p>
                              </div>
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                hold.status === 'ready' ? 'bg-green-100 text-green-800' : 'bg-amber/20 text-amber'
                              }`}>
                                {hold.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* My Upcoming Events */}
                    {myEvents.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('account.myUpcomingEvents')}</h3>
                        {eventsLoading ? (
                          <div role="status"><Loader2 className="w-6 h-6 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /><span className="sr-only">{t('account.loadingEvents')}</span></div>
                        ) : (
                          <div className="space-y-2">
                            {myEvents.slice(0, 4).map((reg) => {
                              const eventDate = new Date(reg.event_start_time ?? '')
                              const now = new Date()
                              const diffDays = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                              const isToday = diffDays === 0
                              const isTomorrow = diffDays === 1

                              return (
                                <a
                                  key={reg.id}
                                  href={`/events/${reg.event_id}`}
                                  className={`flex items-center gap-4 p-3 rounded-xl bg-lsc-cream/50 dark:bg-earth-700/50 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors ${
                                    isToday ? 'ring-2 ring-lsc-orange' : ''
                                  }`}
                                >
                                  <div className={`text-center flex-shrink-0 rounded-xl p-2 min-w-[48px] ${
                                    isToday ? 'bg-lsc-orange text-white' : 'bg-lsc-cream dark:bg-earth-700'
                                  }`}>
                                    <span className={`text-xs font-medium ${isToday ? 'text-white/90' : 'text-lsc-orange'}`}>
                                      {eventDate.toLocaleDateString('en-US', { month: 'short' })}
                                    </span>
                                    <span className={`block text-lg font-bold ${isToday ? 'text-white' : 'text-lsc-dark dark:text-lsc-cream'}`}>
                                      {eventDate.getDate()}
                                    </span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                                      {reg.event_title}
                                    </p>
                                    <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                                      <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {eventDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                                      </span>
                                      {reg.event_location && (
                                        <span className="flex items-center gap-1 truncate">
                                          <MapPin className="w-3 h-3 flex-shrink-0" />
                                          <span className="truncate">{reg.event_location}</span>
                                        </span>
                                      )}
                                      <span className={`px-2 py-0.5 rounded-full font-medium ${
                                        isToday ? 'bg-lsc-orange/20 text-lsc-orange' :
                                        isTomorrow ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' :
                                        'bg-lsc-cream dark:bg-earth-600 text-lsc-dark/60 dark:text-lsc-cream/60'
                                      }`}>
                                        {isToday ? t('account.today') : isTomorrow ? t('account.tomorrow') : t('account.inDays', { count: diffDays })}
                                      </span>
                                    </div>
                                  </div>
                                  <ChevronRight className="w-4 h-4 text-lsc-dark/30 flex-shrink-0" />
                                </a>
                              )
                            })}
                          </div>
                        )}
                        {myEvents.length > 4 && (
                          <a
                            href="/events"
                            className="block text-center text-sm text-lsc-orange hover:text-lsc-orange/80 py-2"
                          >
                            {t('account.viewAllRegisteredEvents', { count: myEvents.length })}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'checkouts' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{t('account.myCheckouts')}</h2>
                    <button
                      onClick={handleRefreshAll}
                      disabled={checkoutsLoading || indieBorrowsLoading}
                      aria-label={t('account.refreshCheckouts')}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${(checkoutsLoading || indieBorrowsLoading) ? 'animate-spin' : ''}`} />
                      {t('account.refresh')}
                    </button>
                  </div>

                  {(checkoutsLoading && indieBorrowsLoading) ? (
                    <div className="flex justify-center py-12" role="status">
                      <Loader2 className="w-8 h-8 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                    </div>
                  ) : unifiedCheckouts.length === 0 ? (
                    <div className="text-center py-12">
                      <Book className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noActiveCheckouts')}</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {unifiedCheckouts.map(item => {
                        const isLibrary = item.type === 'library'
                        const key = isLibrary ? `lib-${item.data.id}` : `indie-${item.data.id}`
                        const title = isLibrary ? item.data.item_title : item.data.ebook_title
                        const author = isLibrary ? item.data.item_author : item.data.author_pen_name
                        const checkedOutDate = isLibrary ? item.data.checked_out_at : item.data.borrowed_at
                        const dueDate = isLibrary ? item.data.due_date : item.data.due_at
                        const overdue = isOverdue(dueDate)

                        return (
                          <div
                            key={key}
                            className={`p-4 rounded-2xl border-2 ${
                              overdue ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10' : 'border-sage/20 bg-cream dark:bg-earth-800'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ${
                                    isLibrary
                                      ? 'bg-[#e0f2fe] text-[#075985] dark:bg-[#0c4a6e]/50 dark:text-[#bae6fd]'
                                      : 'bg-[#ede9fe] text-[#5b21b6] dark:bg-[#4c1d95]/50 dark:text-[#c4b5fd]'
                                  }`}>
                                    {isLibrary ? t('account.book') : t('account.ebook')}
                                  </span>
                                </div>
                                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{title}</h3>
                                {author && (
                                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">{t('account.byAuthor')} {author}</p>
                                )}
                                <div className="flex items-center gap-4 mt-3 text-sm">
                                  <div className="flex items-center gap-1 text-lsc-dark/70 dark:text-lsc-cream/70">
                                    <Calendar className="w-4 h-4" />
                                    <span>{isLibrary ? t('account.checkedOut', { date: formatDate(checkedOutDate) }) : t('account.borrowed', { date: formatDate(checkedOutDate) })}</span>
                                  </div>
                                  <div className={`flex items-center gap-1 ${
                                    overdue ? 'text-red-600 font-semibold' : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                                  }`}>
                                    <Clock className="w-4 h-4" />
                                    <span>{t('account.dueDate', { date: formatDate(dueDate) })}</span>
                                    {overdue && <AlertCircle className="w-4 h-4 ml-1" />}
                                  </div>
                                </div>
                              </div>
                              {isLibrary ? (
                                <button
                                  onClick={() => handleRenew(item.data.id)}
                                  disabled={renewingId === item.data.id}
                                  className="ml-4 px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                  {renewingId === item.data.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <RefreshCw className="w-4 h-4" />
                                  )}
                                  {t('account.renew')}
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleReturnBorrow(item.data.id)}
                                  disabled={returningBorrowId === item.data.id}
                                  className="ml-4 px-4 py-2 bg-purple-600 text-white rounded-2xl hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                  {returningBorrowId === item.data.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Book className="w-4 h-4" />
                                  )}
                                  {t('account.returnEarly')}
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'ebooks' && (
                <Suspense fallback={
                  <div className="flex justify-center py-12" role="status">
                    <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
                  </div>
                }>
                  <MyBooksPage />
                </Suspense>
              )}

              {activeTab === 'holds' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{t('account.myHolds')}</h2>
                    <button
                      onClick={fetchHolds}
                      disabled={holdsLoading}
                      aria-label={t('account.refreshHolds')}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${holdsLoading ? 'animate-spin' : ''}`} />
                      {t('account.refresh')}
                    </button>
                  </div>

                  {holdsLoading ? (
                    <div className="flex justify-center py-12" role="status">
                      <Loader2 className="w-8 h-8 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                    </div>
                  ) : holds.length === 0 ? (
                    <div className="text-center py-12">
                      <Clock className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noActiveHolds')}</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {holds.map(hold => (
                        <div key={hold.id} className="p-4 rounded-2xl border-2 border-sage/20 bg-cream dark:bg-earth-800">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-start gap-3">
                                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{hold.item_title}</h3>
                                <span className={`px-3 py-1 text-xs rounded-full font-medium ${
                                  hold.status === 'ready' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                                  hold.status === 'pending' ? 'bg-amber/20 dark:bg-amber-900/30 text-amber dark:text-amber-300' :
                                  'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                                }`}>
                                  {hold.status}
                                </span>
                              </div>
                              {hold.item_author && (
                                <p className="text-lsc-dark/70 text-sm mt-1">{t('account.byAuthor')} {hold.item_author}</p>
                              )}
                              <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>{t('account.placed', { date: formatDate(hold.created_at) })}</span>
                                </div>
                                {hold.status === 'pending' && (
                                  <div className="flex items-center gap-1">
                                    <span>{t('account.positionInQueue', { position: hold.position })}</span>
                                  </div>
                                )}
                                {hold.status === 'ready' && hold.expires_at && (
                                  <div className="flex items-center gap-1 text-amber font-medium">
                                    <AlertCircle className="w-4 h-4" />
                                    <span>{t('account.expires', { date: formatDate(hold.expires_at) })}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            {(hold.status === 'pending' || hold.status === 'ready') && (
                              <button
                                onClick={() => handleCancelHold(hold.id)}
                                disabled={cancellingId === hold.id}
                                className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                              >
                                {cancellingId === hold.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  t('account.cancel')
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'favorites' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{t('account.myFavorites')}</h2>
                    <button
                      onClick={fetchFavorites}
                      disabled={favoritesLoading}
                      aria-label={t('account.refreshFavorites')}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${favoritesLoading ? 'animate-spin' : ''}`} />
                      {t('account.refresh')}
                    </button>
                  </div>

                  {favoritesLoading ? (
                    <div className="flex justify-center py-12" role="status">
                      <Loader2 className="w-8 h-8 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                    </div>
                  ) : favorites.length === 0 ? (
                    <div className="text-center py-12">
                      <Heart className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noFavorites')}</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {favorites.map(favorite => (
                        <div key={favorite.id} className="p-4 rounded-2xl border-2 border-sage/20 bg-cream dark:bg-earth-800">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{favorite.catalog_item.title}</h3>
                              {favorite.catalog_item.author && (
                                <p className="text-lsc-dark/70 text-sm mt-1">{t('account.byAuthor')} {favorite.catalog_item.author}</p>
                              )}
                              {favorite.catalog_item.item_type && (
                                <p className="text-lsc-dark/70 text-sm mt-1">{t('account.type', { type: favorite.catalog_item.item_type })}</p>
                              )}
                              <div className="flex items-center gap-1 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                <Calendar className="w-4 h-4" />
                                <span>{t('account.added', { date: formatDate(favorite.created_at) })}</span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleRemoveFavorite(favorite.catalog_item_id)}
                              disabled={removingFavId === favorite.catalog_item_id}
                              className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                              {removingFavId === favorite.catalog_item_id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <>
                                  <Trash2 className="w-4 h-4" />
                                  {t('account.remove')}
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'lists' && (
                <ListsSection
                  lists={lists}
                  loading={listsLoading}
                  creating={creatingList}
                  deletingId={deletingListId}
                  onRefresh={fetchLists}
                  onCreate={handleCreateList}
                  onDelete={handleDeleteList}
                  onGetList={handleGetList}
                  onRemoveItem={handleRemoveItemFromList}
                  onUpdatePrivacy={handleUpdateListPrivacy}
                />
              )}

              {activeTab === 'history' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{t('account.checkoutHistory')}</h2>
                    <button
                      onClick={() => {
                        if (!historyLoading && activeTab === 'history') {
                          fetchHistory()
                        }
                      }}
                      disabled={historyLoading}
                      aria-label={t('account.refreshHistory')}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${historyLoading ? 'animate-spin' : ''}`} />
                      {t('account.refresh')}
                    </button>
                  </div>

                  {historyLoading ? (
                    <div className="flex justify-center py-12" role="status">
                      <Loader2 className="w-8 h-8 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                    </div>
                  ) : history.length === 0 ? (
                    <div className="text-center py-12">
                      <History className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noHistory')}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {history.map(item => (
                        <div key={item.id} className="p-4 rounded-2xl bg-cream dark:bg-earth-800">
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{item.item_title}</h3>
                          {item.item_author && (
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream mt-1">{t('account.byAuthor')} {item.item_author}</p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            <span>{t('account.checkedOut', { date: formatDate(item.checked_out_at) })}</span>
                            {item.returned_at && <span>{t('account.returned', { date: formatDate(item.returned_at) })}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">{t('account.accountSettings')}</h2>
                  <div className="space-y-4">
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-2xl">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">{t('account.profileInformation')}</h3>
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">{t('account.updateYourAccountDetailsAnd')}</p>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">{t('account.name')}</label>
                          <input
                            type="text"
                            value={user?.first_name || ''}
                            disabled
                            className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white/50 dark:bg-earth-800/50 text-lsc-dark/50 dark:text-lsc-cream/50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">{t('account.email')}</label>
                          <input
                            type="email"
                            value={user?.email || ''}
                            disabled
                            className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white/50 dark:bg-earth-800/50 text-lsc-dark/50 dark:text-lsc-cream/50"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-2xl">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">{t('account.privacy')}</h3>
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">{t('account.controlYourReadingHistoryAnd')}</p>
                      <label className={`flex items-center space-x-3 ${isSavingPrivacy ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}>
                        <input
                          type="checkbox"
                          checked={user?.track_reading_history || false}
                          disabled={isSavingPrivacy}
                          aria-label={t('account.trackMyReadingHistory')}
                          onChange={async (e) => {
                            setIsSavingPrivacy(true)
                            try {
                              await updateProfile({ track_reading_history: e.target.checked })
                              toast.success(e.target.checked ? t('account.readingHistoryEnabled') : t('account.readingHistoryDisabled'))
                            } catch (err) {
                              toast.error(t('account.failedToUpdatePrivacySettings'))
                            } finally {
                              setIsSavingPrivacy(false)
                            }
                          }}
                          className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-cream disabled:opacity-50"
                        />
                        <div className="flex items-center gap-2">
                          <div>
                            <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('account.trackMyReadingHistory')}</div>
                            <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">{t('account.whenEnabledYourCheckoutHistory')}</div>
                          </div>
                          {isSavingPrivacy && <Loader2 className="w-4 h-4 animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />}
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'notifications' && (
                <NotificationsSection
                  preferences={notifPrefs}
                  loading={notifLoading}
                  saving={notifSaving}
                  onUpdate={handleNotifUpdate}
                />
              )}

              {activeTab === 'security' && (
                <SecuritySection
                  sessions={sessionsHook.sessions}
                  sessionsLoading={sessionsHook.loading}
                  revokingSessionId={sessionsHook.revokingId}
                  onSessionRefresh={sessionsHook.fetch}
                  onRevokeSession={sessionsHook.revoke}
                  onRevokeAllOtherSessions={sessionsHook.revokeAllOthers}
                  isRevokingAllSessions={sessionsHook.revokingAll}
                  onChangePassword={async (current, newPw, confirm) => {
                    return await passwordHook.change({ currentPassword: current, newPassword: newPw, confirmPassword: confirm })
                  }}
                  isChangingPassword={passwordHook.isChanging}
                />
              )}
              {activeTab === 'author-dashboard' && user?.indie_author && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">{t('account.authorDashboard')}</h2>
                  <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">{t('account.authorDashboardDesc')}</p>
                  <Link
                    to="/indie/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors"
                  >
                    <BookMarked className="w-5 h-5" />
                    {t('account.goToAuthorDashboard')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
