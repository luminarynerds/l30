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
  User, LogOut, Book, Clock,
  Loader2, Settings, Bell, Shield, History,
  ChevronRight, Heart, List, BookMarked,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from '@/i18n'

const MyBooksPage = lazy(() => import('./MyBooksPage'))
import api from '@/lib/api-client'
import { fetchApi } from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { NotificationsSection } from '../components/account/NotificationsSection'
import { ListsSection } from '../components/account/ListsSection'
import { SecuritySection } from '../components/account/SecuritySection'
import { useSessions, usePasswordChange } from '../hooks/useSecurity'
import { getNotificationPreferences, updateNotificationPreferences, NotificationPreferences } from '@/api/notifications-api'
import { getActiveBorrows, returnEbook, type EbookBorrow } from '@/api/domains/content/indie-api'
import { AuthForm } from '../components/account/AuthForm'
import { OverviewTab } from '../components/account/OverviewTab'
import { CheckoutsTab } from '../components/account/CheckoutsTab'
import { HoldsTab } from '../components/account/HoldsTab'
import { FavoritesTab } from '../components/account/FavoritesTab'
import { HistoryTab } from '../components/account/HistoryTab'
import { SettingsTab } from '../components/account/SettingsTab'
import { Link } from 'react-router-dom'

type UnifiedCheckoutItem =
  | { type: 'library'; data: Checkout }
  | { type: 'indie'; data: EbookBorrow }

type AccountTab = 'overview' | 'checkouts' | 'ebooks' | 'holds' | 'favorites' | 'lists' | 'history' | 'settings' | 'notifications' | 'security' | 'author-dashboard'

interface OnboardingStatus {
  preferred_genres?: string[]
  reading_goal?: string
  home_branch_name?: string
}

export default function AccountPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading, isAuthenticated, logout } = useAuth()
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') as AccountTab | null
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab && ['overview', 'checkouts', 'ebooks', 'holds', 'favorites', 'lists', 'history', 'settings', 'notifications', 'security', 'author-dashboard'].includes(initialTab) ? initialTab : 'overview')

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

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences | null>(null)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifSaving, setNotifSaving] = useState(false)

  const sessionsHook = useSessions(token)
  const passwordHook = usePasswordChange(token)

  const { data: onboardingStatus } = useQuery<OnboardingStatus>({
    queryKey: ['onboarding-status'],
    queryFn: () => api.get(`${API_BASE}/patrons/me/onboarding-status`),
    enabled: isAuthenticated && !!user?.onboarding_completed_at,
  })

  const fetchCheckouts = useCallback(async () => {
    if (!token) return
    setCheckoutsLoading(true)
    try {
      const data = await getMyCheckouts(token)
      setCheckouts(data)
    } catch (_err) {
      toast.error(t('account.failedToLoadCheckouts'))
    } finally {
      setCheckoutsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
    } catch (_err) {
      toast.error(t('account.failedToLoadHolds'))
    } finally {
      setHoldsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const fetchHistory = useCallback(async () => {
    if (!token) return
    setHistoryLoading(true)
    try {
      const data = await getMyHistory(token)
      setHistory(data)
    } catch (_err) {
      toast.error(t('account.failedToLoadHistory'))
    } finally {
      setHistoryLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const fetchFavorites = useCallback(async () => {
    if (!token) return
    setFavoritesLoading(true)
    try {
      const data = await getMyFavorites(token)
      setFavorites(data)
    } catch (_err) {
      toast.error(t('account.failedToLoadFavorites'))
    } finally {
      setFavoritesLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const fetchLists = useCallback(async () => {
    if (!token) return
    setListsLoading(true)
    try {
      const data = await getMyLists(token)
      setLists(data)
    } catch (_err) {
      toast.error(t('account.failedToLoadLists'))
    } finally {
      setListsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
    } catch (_err) {
      toast.error(t('account.failedToLoadEventRegistrations'))
    } finally {
      setEventsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
      fetchApi('/ebook-access-cards/my-card')
        .catch(() => {})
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
    } catch (_err) {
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
    } catch (_err) {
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
    } catch (_err) {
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
    } catch (_err) {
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
    } catch (_err) {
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
    } catch (_err) {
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
    } catch (_err) {
      toast.error(t('account.failedToUpdateListPrivacy'))
      return null
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success(t('account.loggedOutSuccess'))
    } catch (_err) {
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
    return <AuthForm />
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
            <div className="bg-white dark:bg-earth-800 rounded-xl shadow-md p-4">
              <nav className="space-y-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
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
            <div className="bg-white dark:bg-earth-800 rounded-xl shadow-md p-6">
              {activeTab === 'overview' && (
                <OverviewTab
                  user={user!}
                  checkouts={checkouts}
                  indieBorrows={indieBorrows}
                  holds={holds}
                  finesSummary={finesSummary}
                  myEvents={myEvents}
                  unifiedCheckouts={unifiedCheckouts}
                  checkoutsLoading={checkoutsLoading}
                  indieBorrowsLoading={indieBorrowsLoading}
                  holdsLoading={holdsLoading}
                  eventsLoading={eventsLoading}
                  {...(onboardingStatus ? { onboardingStatus } : {})}
                  onSetTab={(tab) => setActiveTab(tab as AccountTab)}
                  formatDate={formatDate}
                  isOverdue={isOverdue}
                  onRenew={handleRenew}
                  renewingId={renewingId}
                />
              )}

              {activeTab === 'checkouts' && (
                <CheckoutsTab
                  unifiedCheckouts={unifiedCheckouts}
                  checkoutsLoading={checkoutsLoading}
                  indieBorrowsLoading={indieBorrowsLoading}
                  renewingId={renewingId}
                  returningBorrowId={returningBorrowId}
                  onRefresh={handleRefreshAll}
                  onRenew={handleRenew}
                  onReturnBorrow={handleReturnBorrow}
                  formatDate={formatDate}
                  isOverdue={isOverdue}
                />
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
                <HoldsTab
                  holds={holds}
                  holdsLoading={holdsLoading}
                  cancellingId={cancellingId}
                  onRefresh={fetchHolds}
                  onCancel={handleCancelHold}
                  formatDate={formatDate}
                />
              )}

              {activeTab === 'favorites' && (
                <FavoritesTab
                  favorites={favorites}
                  favoritesLoading={favoritesLoading}
                  removingFavId={removingFavId}
                  onRefresh={fetchFavorites}
                  onRemove={handleRemoveFavorite}
                  formatDate={formatDate}
                />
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
                <HistoryTab
                  history={history}
                  historyLoading={historyLoading}
                  onRefresh={fetchHistory}
                  formatDate={formatDate}
                />
              )}

              {activeTab === 'settings' && <SettingsTab />}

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
