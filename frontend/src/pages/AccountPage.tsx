import { useState, useEffect, lazy, Suspense } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { useEssentialsMode } from '../contexts/EssentialsModeContext'
import EssentialsAccountPage from '../components/EssentialsAccountPage'

import {
  User, LogIn, UserPlus, LogOut, ScanBarcode,
  Loader2, Settings, Bell, Shield, History,
  Eye, EyeOff, Heart, List, ChevronRight, Smartphone, Monitor, Laptop,
  UserCog, Book, BookOpen, Clock, Key, RefreshCw,
  Calendar, Trash2, ClipboardList, Truck,
} from 'lucide-react'
import toast from 'react-hot-toast'
const IndieBorrowsTab = lazy(() => import('./IndieMyBorrowsPage').then(m => ({ default: m.IndieBorrowsTab })))
import {
  OverviewSection,
  AccessibilitySettingsSection,
  ProfileEditSection,
  FinesReviewSection,
} from '../components/account'
import { ListsSection } from '../components/account/ListsSection'
import { EquipmentCheckoutsSection } from '../components/account/EquipmentCheckoutsSection'
import { AccountTabsOverflow, type TabDefinition } from '../components/account/AccountTabsOverflow'
import { RenewalSuccessModal, RenewalSuccessData } from '../components/account/RenewalSuccessModal'
import { OnboardingSettings } from '../components/onboarding'
import {
  useCheckouts,
  useHolds,
  useHistory,
  useFavorites,
  useReadingLists,
  useFinesSummary,
} from '../hooks/useAccountData'
import { EmptyState } from '../components/ui/EmptyState'
import { EMPTY_STATE_MESSAGES } from '../constants/brandMessages'
import {
  useSessions,
  usePasswordChange,
} from '../hooks/useSecurity'
import { useNotificationPreferences } from '../hooks/useNotificationPreferences'
import { useDestructiveAction } from '../hooks/useDestructiveAction'
import { DestructiveActionDialog } from '../components/dialogs/DestructiveActionDialog'
import ConfirmDialog from '../components/ConfirmDialog'
import { formatDate } from '../utils/helpers'

const SelfCheckoutTab = lazy(() => import('./account-tabs/SelfCheckoutTab'))
const CheckoutsTab = lazy(() => import('./account-tabs/CheckoutsTab'))
const HoldsTab = lazy(() => import('./account-tabs/HoldsTab'))

type AuthMode = 'login' | 'register'
type AccountTab = 'overview' | 'self-checkout' | 'checkouts' | 'indie-books' | 'equipment' | 'holds' | 'favorites' | 'lists' | 'history' | 'settings' | 'notifications' | 'security' | 'accessibility'

export default function AccountPage(): React.ReactElement {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { user, token, isLoading, isAuthenticated, login, register, logout, updateProfile } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [mode, setMode] = useState<AuthMode>('login')
  const [activeTab, setActiveTab] = useState<AccountTab>('overview')
  const [showPassword, setShowPassword] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)

  // Use custom hooks for data management
  const checkouts = useCheckouts(token)
  const holds = useHolds(token)
  const history = useHistory(token)
  const favorites = useFavorites(token)
  const lists = useReadingLists(token)
  const finesSummary = useFinesSummary(token)
  const notificationPrefs = useNotificationPreferences()
  const sessions = useSessions(token)
  const passwordChange = usePasswordChange(token)
  const {
    showConfirmDialog,
    confirmConfig,
    handleConfirm,
    handleCancel,
    isLoading: isDestructiveLoading,
  } = useDestructiveAction()

  const [formData, setFormData] = useState({ email: '', password: '', first_name: '', last_name: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [passwordFormData, setPasswordFormData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [renewingId, setRenewingId] = useState<number | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [removingFavId, setRemovingFavId] = useState<number | null>(null)
  const [renewalSuccessData, setRenewalSuccessData] = useState<RenewalSuccessData | null>(null)
  const [showRenewalModal, setShowRenewalModal] = useState(false)

  // Confirmation dialog state for inline destructive actions
  const [confirmCancelHoldId, setConfirmCancelHoldId] = useState<number | null>(null)
  const [confirmRemoveFavId, setConfirmRemoveFavId] = useState<number | null>(null)
  const [confirmRevokeSessionId, setConfirmRevokeSessionId] = useState<number | null>(null)
  const [confirmRevokeAllSessions, setConfirmRevokeAllSessions] = useState(false)

  const { isEssentialsMode } = useEssentialsMode()

  // === ALL hooks must be called before any conditional returns (Rules of Hooks) ===

  // Initial data loading
  useEffect(() => {
    if (isAuthenticated && token) {
      checkouts.fetch()
      holds.fetch()
      finesSummary.fetch()
    }
  }, [isAuthenticated, token])

  useEffect(() => {
    const tabFromQuery = searchParams.get('tab')
    const tabFromPath = (() => {
      if (location.pathname.startsWith('/account/settings/accessibility')) return 'accessibility'
      if (location.pathname.startsWith('/account/notifications')) return 'notifications'
      if (location.pathname.startsWith('/account/preferences')) return 'settings'
      if (location.pathname.startsWith('/account/settings')) return 'settings'
      return null
    })()

    const nextTab = (tabFromQuery ?? tabFromPath) as AccountTab | null
    const validTabs: AccountTab[] = [
      'overview',
      'self-checkout',
      'checkouts',
      'equipment',
      'holds',
      'indie-books',
      'favorites',
      'lists',
      'history',
      'settings',
      'notifications',
      'security',
      'accessibility',
    ]

    if (nextTab && validTabs.includes(nextTab) && nextTab !== activeTab) {
      setActiveTab(nextTab)
    }
  }, [activeTab, location.pathname, searchParams])

  // Load data when tabs are activated
  useEffect(() => {
    if (isAuthenticated && token && activeTab === 'favorites') {
      favorites.fetch()
    }
  }, [isAuthenticated, token, activeTab])

  useEffect(() => {
    if (isAuthenticated && token && activeTab === 'lists') {
      lists.fetch()
    }
  }, [isAuthenticated, token, activeTab])

  // Notification preferences are loaded automatically via PreferencesContext

  useEffect(() => {
    if (isAuthenticated && token && activeTab === 'history') {
      history.fetch()
    }
  }, [isAuthenticated, token, activeTab])

  useEffect(() => {
    if (isAuthenticated && token && activeTab === 'security') {
      sessions.fetch()
    }
  }, [isAuthenticated, token, activeTab])

  // Redirect unauthenticated users to the full login page
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { state: { from: '/account' }, replace: true })
    }
  }, [isLoading, isAuthenticated, navigate])

  const handleTabChange = (tabId: string) => {
    const nextTab = tabId as AccountTab
    setActiveTab(nextTab)
    navigate(`/account?tab=${nextTab}`, { replace: true })
  }

  // Render essentials mode account page if enabled
  if (isEssentialsMode && isAuthenticated) {
    return <EssentialsAccountPage />
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (mode === 'login') {
        await login(formData.email, formData.password)
        toast.success('Logged in successfully')
      } else {
        await register({
          email: formData.email,
          password: formData.password,
          first_name: formData.first_name,
          last_name: formData.last_name,
        })
        toast.success('Account created successfully')
      }
      setFormData({ email: '', password: '', first_name: '', last_name: '' })
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Authentication failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('Logged out successfully')
    } catch (_err) {
      toast.error('Logout failed')
    }
  }

  const handlePasswordChange = async (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => {
    const success = await passwordChange.change({
      currentPassword,
      newPassword,
      confirmPassword,
    })
    return success
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsChangingPassword(true)
    try {
      const success = await handlePasswordChange(
        passwordFormData.currentPassword,
        passwordFormData.newPassword,
        passwordFormData.confirmPassword
      )
      if (success) {
        toast.success('Password changed successfully')
        setPasswordFormData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      }
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleUpdateNotificationPreference = async (field: string, value: boolean | number) => {
    try {
      await notificationPrefs.updateNotificationType(field, { enabled: typeof value === 'boolean' ? value : true })
    } catch (_err) {
      toast.error('Failed to update notification preference')
    }
  }

  const handleRenew = async (checkoutId: number) => {
    setRenewingId(checkoutId)
    try {
      const renewedCheckout = await checkouts.renew(checkoutId)

      // Prepare renewal success data for modal
      if (renewedCheckout) {
        const renewalData: RenewalSuccessData = {
          checkout: renewedCheckout,
          newDueDate: renewedCheckout.due_date,
          renewalsRemaining: renewedCheckout.renewals_remaining ?? 0,
          itemTitle: renewedCheckout.item_title ?? 'Item',
        }

        setRenewalSuccessData(renewalData)
        setShowRenewalModal(true)
      }
      checkouts.fetch()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Failed to renew item')
    } finally {
      setRenewingId(null)
    }
  }

  const handleRenewAnother = () => {
    setShowRenewalModal(false)
    // The user can immediately click renew on another item
  }

  const handleCancelHold = async (holdId: number) => {
    setCancellingId(holdId)
    try {
      await holds.cancel(holdId)
      toast.success('Hold cancelled successfully')
      holds.fetch()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Failed to cancel hold')
    } finally {
      setCancellingId(null)
    }
  }

  const handleRemoveFavorite = async (catalogItemId: number) => {
    setRemovingFavId(catalogItemId)
    try {
      await favorites.remove(catalogItemId)
      toast.success('Removed from favorites')
      favorites.fetch()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Failed to remove favorite')
    } finally {
      setRemovingFavId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
      </div>
    )
  }

  const selfCheckoutEnabled = isFeatureEnabled('self_checkout_enabled')

  // Calculate badge counts for navigation
  const activeCheckoutsCount = checkouts.checkouts.filter(
    (c) => c.status === 'active' || c.status === 'overdue'
  ).length
  const overdueCount = checkouts.checkouts.filter(
    (c) => new Date(c.due_date) < new Date()
  ).length
  const activeHoldsCount = holds.holds.filter(
    (h) => h.status === 'pending' || h.status === 'ready'
  ).length
  const readyHoldsCount = holds.holds.filter((h) => h.status === 'ready').length

  // Define all available tabs
  const allTabs: TabDefinition[] = [
    // Primary tabs
    { id: 'overview', label: 'Overview', icon: User, badge: undefined, urgent: false },
    ...(selfCheckoutEnabled
      ? [{ id: 'self-checkout', label: 'Self-Checkout', icon: ScanBarcode, badge: undefined, urgent: false }]
      : []),
    { id: 'checkouts', label: 'Checkouts', icon: Book, badge: activeCheckoutsCount > 0 ? activeCheckoutsCount : undefined, urgent: overdueCount > 0 },
    { id: 'holds', label: 'Holds', icon: Clock, badge: activeHoldsCount > 0 ? activeHoldsCount : undefined, urgent: readyHoldsCount > 0 },
    { id: 'indie-books', label: 'Indie Books', icon: BookOpen, badge: undefined, urgent: false },
    { id: 'settings', label: 'Settings', icon: Settings, badge: undefined, urgent: false },
    // Secondary tabs
    { id: 'history', label: 'History', icon: History, badge: undefined, urgent: false },
    { id: 'favorites', label: 'Favorites', icon: Heart, badge: undefined, urgent: false },
    { id: 'lists', label: 'Lists', icon: List, badge: undefined, urgent: false },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: undefined, urgent: false },
    { id: 'security', label: 'Security', icon: Shield, badge: undefined, urgent: false },
    { id: 'accessibility', label: 'Accessibility', icon: UserCog, badge: undefined, urgent: false },
  ]

  // Primary tab IDs that appear first on desktop
  const primaryTabIds = selfCheckoutEnabled
    ? ['overview', 'self-checkout', 'checkouts', 'holds', 'settings']
    : ['overview', 'checkouts', 'holds', 'settings']

  // Keyboard navigation for tabs
  const handleTabKeyDown = (e: React.KeyboardEvent, tabIndex: number) => {
    const tabCount = allTabs.length
    let newIndex = tabIndex

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault()
      newIndex = (tabIndex + 1) % tabCount
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault()
      newIndex = (tabIndex - 1 + tabCount) % tabCount
    } else if (e.key === 'Home') {
      e.preventDefault()
      newIndex = 0
    } else if (e.key === 'End') {
      e.preventDefault()
      newIndex = tabCount - 1
    }

    if (newIndex !== tabIndex) {
      const selectedTab = allTabs[newIndex]
      if (selectedTab) {
        setActiveTab(selectedTab.id as AccountTab)
        // Focus the new tab button
        setTimeout(() => {
          const buttons = document.querySelectorAll('[role="tab"]')
          ;(buttons[newIndex] as HTMLElement)?.focus()
        }, 0)
      }
    }
  }

  return (
    <div className="min-h-screen bg-cream dark:bg-lsc-dark">
        <div className="max-w-7xl mx-auto py-8 px-4">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">My Account</h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream mt-1">Welcome back, {user?.first_name}</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>

          <div>
            {/* Responsive Tab Navigation */}
            <AccountTabsOverflow
              tabs={allTabs}
              primaryTabIds={primaryTabIds}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              onKeyDown={handleTabKeyDown}
              mobileBreakpoint={768}
            />

            {/* Keyboard navigation hint */}
            <div className="mb-6 p-3 bg-sage/5 dark:bg-earth-800 rounded-lg border border-sage/20 dark:border-earth-700">
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                Keyboard tip: Use arrow keys to navigate tabs, Tab key to move focus
              </p>
            </div>
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-md p-6">
              {activeTab === 'overview' && (
                <OverviewSection
                  checkouts={checkouts.checkouts}
                  checkoutsLoading={checkouts.loading}
                  holds={holds.holds}
                  holdsLoading={holds.loading}
                  finesSummary={finesSummary.finesSummary}
                  onTabChange={handleTabChange}
                  onRenewAll={async () => {
                    // Renew all eligible checkouts
                    const renewableCheckouts = checkouts.checkouts.filter(
                      (c) => c.status === 'active'
                    )
                    let renewed = 0
                    for (const checkout of renewableCheckouts) {
                      try {
                        await checkouts.renew(checkout.id)
                        renewed++
                      } catch {
                        // Continue with others
                      }
                    }
                    if (renewed > 0) {
                      toast.success(`Renewed ${renewed} item${renewed > 1 ? 's' : ''}`)
                      checkouts.fetch()
                    } else {
                      toast.error('No items could be renewed')
                    }
                  }}
                />
              )}

              {activeTab === 'self-checkout' && selfCheckoutEnabled && (
                <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>}>
                  <SelfCheckoutTab token={token!} onCheckoutComplete={checkouts.fetch} />
                </Suspense>
              )}

              {activeTab === 'checkouts' && (
                <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>}>
                  <CheckoutsTab
                    checkouts={checkouts.checkouts}
                    loading={checkouts.loading}
                    renewingId={renewingId}
                    onRefresh={checkouts.fetch}
                    onRenew={handleRenew}
                  />
                </Suspense>
              )}

              {activeTab === 'equipment' && token && (
                <EquipmentCheckoutsSection token={token} />
              )}

              {/* Renewal Success Modal */}
              {renewalSuccessData && (
                <RenewalSuccessModal
                  isOpen={showRenewalModal}
                  onClose={() => setShowRenewalModal(false)}
                  renewalData={renewalSuccessData}
                  onRenewAnother={handleRenewAnother}
                />
              )}

              {activeTab === 'holds' && (
                <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>}>
                  <HoldsTab
                    holds={holds.holds}
                    loading={holds.loading}
                    cancellingId={cancellingId}
                    onRefresh={holds.fetch}
                    onCancelHold={(holdId) => setConfirmCancelHoldId(holdId)}
                  />
                </Suspense>
              )}

              {activeTab === 'indie-books' && (
                <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>}>
                  <IndieBorrowsTab />
                </Suspense>
              )}

              {activeTab === 'favorites' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">My Favorites</h2>
                    <button
                      onClick={favorites.fetch}
                      disabled={favorites.loading}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${favorites.loading ? 'motion-safe:animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {favorites.loading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                    </div>
                  ) : favorites.favorites.length === 0 ? (
                    <EmptyState
                      icon={Heart}
                      title={EMPTY_STATE_MESSAGES.account.noFavorites.message}
                      description={EMPTY_STATE_MESSAGES.account.noFavorites.suggestion}
                      primaryAction={{
                        label: EMPTY_STATE_MESSAGES.account.noFavorites.ctaText || 'Explore catalog',
                        href: EMPTY_STATE_MESSAGES.account.noFavorites.ctaLink,
                      }}
                    />
                  ) : (
                    <div className="space-y-4">
                      {favorites.favorites.map(favorite => (
                        <div key={favorite.id} className="p-4 rounded-xl border-2 border-sage/20 bg-cream dark:bg-earth-800">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{favorite.catalog_item.title}</h3>
                              {favorite.catalog_item.author && (
                                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">by {favorite.catalog_item.author}</p>
                              )}
                              {favorite.catalog_item.item_type && (
                                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">Type: {favorite.catalog_item.item_type}</p>
                              )}
                              <div className="flex items-center gap-1 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                <Calendar className="w-4 h-4" />
                                <span>Added: {formatDate(favorite.created_at)}</span>
                              </div>
                            </div>
                            <button
                              onClick={() => setConfirmRemoveFavId(favorite.catalog_item_id)}
                              disabled={removingFavId === favorite.catalog_item_id}
                              className="ml-4 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                              {removingFavId === favorite.catalog_item_id ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : (
                                <>
                                  <Trash2 className="w-4 h-4" />
                                  Remove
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
                  lists={lists.lists}
                  loading={lists.loading}
                  creating={lists.creating}
                  deletingId={lists.deletingId}
                  onRefresh={lists.fetch}
                  onCreate={lists.create}
                  onDelete={lists.delete}
                  onGetList={lists.get}
                  onRemoveItem={lists.removeItem}
                />
              )}

              {activeTab === 'history' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">Checkout History</h2>
                    <button
                      onClick={() => {
                        if (!history.loading && activeTab === 'history') {
                          history.fetch()
                        }
                      }}
                      disabled={history.loading}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${history.loading ? 'motion-safe:animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {history.loading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                    </div>
                  ) : history.history.length === 0 ? (
                    <EmptyState
                      icon={History}
                      title={EMPTY_STATE_MESSAGES.account.noHistory.message}
                      description={EMPTY_STATE_MESSAGES.account.noHistory.suggestion}
                      size="md"
                    />
                  ) : (
                    <div className="space-y-3">
                      {history.history.map(item => (
                        <div key={item.id} className="p-4 rounded-xl bg-cream dark:bg-earth-800">
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{item.item_title}</h3>
                          {item.item_author && (
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream mt-1">by {item.item_author}</p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            <span>Checked out: {formatDate(item.checked_out_at)}</span>
                            {item.returned_at && <span>Returned: {formatDate(item.returned_at)}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">Account Settings</h2>
                  <ProfileEditSection />
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Privacy</h3>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Control your reading history and privacy settings.</p>
                      <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={user?.track_reading_history || false}
                          onChange={async (e) => {
                            try {
                              await updateProfile({ track_reading_history: e.target.checked })
                              toast.success(e.target.checked ? 'Reading history tracking enabled' : 'Reading history tracking disabled')
                            } catch (_err) {
                              toast.error('Failed to update privacy settings')
                            }
                          }}
                          className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                        />
                        <div>
                          <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Track My Reading History</div>
                          <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">When enabled, your checkout history will be saved and visible in the History tab</div>
                        </div>
                      </label>
                    </div>

                  {/* Onboarding & Guidance Settings */}
                  <div className="mt-8">
                    <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">Onboarding & Guidance</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">Manage welcome tours, tips, and getting started guidance.</p>
                    <OnboardingSettings />
                  </div>

                  {/* Data Export */}
                  <div className="mt-8">
                    <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">Data Export</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">Download a copy of your library data including checkout history, holds, and account information.</p>
                    <button
                      onClick={async () => {
                        try {
                          const { fetchApi } = await import('@/lib/api-client')
                          const data = await fetchApi<Blob>('/users/me/export', { method: 'GET' })
                          const url = window.URL.createObjectURL(data instanceof Blob ? data : new Blob([JSON.stringify(data)], { type: 'application/json' }))
                          const a = document.createElement('a')
                          a.href = url
                          a.download = 'my-library-data.json'
                          a.click()
                          window.URL.revokeObjectURL(url)
                          toast.success('Data export downloaded')
                        } catch {
                          toast.error('Failed to export data. Please try again.')
                        }
                      }}
                      className="px-4 py-2 bg-sage-500 dark:bg-sage-600 text-white rounded-lg hover:bg-sage-600 dark:hover:bg-sage-700 transition-colors text-sm font-medium"
                    >
                      Download My Data
                    </button>
                  </div>

                  {/* Account Deletion */}
                  <div className="mt-8 p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                    <h3 className="text-xl font-bold text-red-700 dark:text-red-300 mb-2">Delete Account</h3>
                    <p className="text-sm text-red-600 dark:text-red-400 mb-4">
                      This will permanently delete your account and all associated data including checkout history, holds, favorites, and reading lists. This action cannot be undone.
                    </p>
                    <button
                      onClick={async () => {
                        if (!window.confirm('Are you sure you want to delete your account? This cannot be undone.')) return
                        if (!window.confirm('This is your last chance. All your data will be permanently deleted. Continue?')) return
                        try {
                          const { fetchApi } = await import('@/lib/api-client')
                          await fetchApi('/users/me', { method: 'DELETE' })
                          toast.success('Account deleted. We are sorry to see you go.')
                          logout()
                          navigate('/')
                        } catch {
                          toast.error('Failed to delete account. Please contact the library for assistance.')
                        }
                      }}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                    >
                      <Trash2 className="w-4 h-4 inline mr-2" />
                      Delete My Account
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'notifications' && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">Notification Preferences</h2>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">Manage how you receive updates from the library.</p>

                  {(
                    <div className="space-y-4">
                      {/* Email Notifications Section */}
                      <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Email Notifications</h3>
                        <div className="space-y-4">
                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.isNotificationEnabled('email_checkout_receipt')}
                              onChange={(e) => handleUpdateNotificationPreference('email_checkout_receipt', e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Checkout Receipt</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Receive an email confirmation when you check out items</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.isNotificationEnabled('email_due_date_reminder')}
                              onChange={(e) => handleUpdateNotificationPreference('email_due_date_reminder', e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Due Date Reminder</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Get reminded before your items are due</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.isNotificationEnabled('email_overdue_notice')}
                              onChange={(e) => handleUpdateNotificationPreference('email_overdue_notice', e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Overdue Notice</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Receive notifications when items become overdue</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.isNotificationEnabled('email_hold_ready')}
                              onChange={(e) => handleUpdateNotificationPreference('email_hold_ready', e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Hold Ready for Pickup</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Get notified when your holds are ready to pick up</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.isNotificationEnabled('email_hold_expiring')}
                              onChange={(e) => handleUpdateNotificationPreference('email_hold_expiring', e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Hold Expiring Soon</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Receive reminders before your holds expire</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.isNotificationEnabled('email_hold_cancelled')}
                              onChange={(e) => handleUpdateNotificationPreference('email_hold_cancelled', e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Hold Cancelled</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Be notified if your hold is cancelled</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.isNotificationEnabled('email_fine_notice')}
                              onChange={(e) => handleUpdateNotificationPreference('email_fine_notice', e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Fine Notice</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Receive notifications about fines on your account</div>
                            </div>
                          </label>
                        </div>
                      </div>

                      {/* Email Digest Settings */}
                      <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Email Digest</h3>
                        <div className="space-y-4">
                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.emailDigestsEnabled}
                              onChange={(e) => notificationPrefs.updateEmailDigests(e.target.checked)}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Enable Email Digests</div>
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Receive a summary of notifications via email</div>
                            </div>
                          </label>

                          {notificationPrefs.emailDigestsEnabled && (
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                                Digest Frequency
                              </label>
                              <select
                                value={notificationPrefs.digestFrequency}
                                onChange={(e) => notificationPrefs.updateDigestFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                              >
                                <option value="daily">Daily</option>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'security' && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">Security Settings</h2>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">Manage your password and account security.</p>

                  <div className="space-y-6">
                    {/* Change Password Section */}
                    <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                        <Key className="w-5 h-5" />
                        Change Password
                      </h3>
                      <form onSubmit={handleChangePassword} className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                            Current Password
                          </label>
                          <div className="relative">
                            <input
                              type={showCurrentPassword ? 'text' : 'password'}
                              value={passwordFormData.currentPassword}
                              onChange={(e) => setPasswordFormData({ ...passwordFormData, currentPassword: e.target.value })}
                              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                              aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                            >
                              {showCurrentPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                            New Password
                          </label>
                          <div className="relative">
                            <input
                              type={showNewPassword ? 'text' : 'password'}
                              value={passwordFormData.newPassword}
                              onChange={(e) => setPasswordFormData({ ...passwordFormData, newPassword: e.target.value })}
                              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                              aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                            >
                              {showNewPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                            </button>
                          </div>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                            Password must be at least 8 characters long
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                            Confirm New Password
                          </label>
                          <div className="relative">
                            <input
                              type={showConfirmPassword ? 'text' : 'password'}
                              value={passwordFormData.confirmPassword}
                              onChange={(e) => setPasswordFormData({ ...passwordFormData, confirmPassword: e.target.value })}
                              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            >
                              {showConfirmPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isChangingPassword}
                          className="w-full bg-lsc-orange text-white py-2 rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {isChangingPassword ? (
                            <>
                              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                              Changing Password...
                            </>
                          ) : (
                            <>
                              <Key className="w-5 h-5" />
                              Change Password
                            </>
                          )}
                        </button>
                      </form>
                    </div>

                    {/* Active Sessions Section */}
                    <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                          <Smartphone className="w-5 h-5" />
                          Active Sessions
                        </h3>
                        <button
                          onClick={sessions.fetch}
                          disabled={sessions.loading}
                          className="flex items-center gap-2 px-3 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className={`w-4 h-4 ${sessions.loading ? 'motion-safe:animate-spin' : ''}`} />
                          Refresh
                        </button>
                      </div>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                        These are the devices currently logged into your account. If you see a session you don't recognize, revoke it immediately and change your password.
                      </p>

                      {/* Revoke All Other Sessions */}
                      {Array.isArray(sessions.sessions) && sessions.sessions.filter(s => !s.is_current).length > 0 && (
                        <div className="mb-4 p-3 bg-white dark:bg-lsc-brown rounded-xl border border-sage/20 dark:border-earth-700">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <LogOut className="w-5 h-5 text-red-600" />
                              <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                                {sessions.sessions.filter(s => !s.is_current).length} other active session{sessions.sessions.filter(s => !s.is_current).length !== 1 ? 's' : ''}
                              </span>
                            </div>
                            <button
                              onClick={() => setConfirmRevokeAllSessions(true)}
                              disabled={sessions.revokingAll}
                              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                              {sessions.revokingAll ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : (
                                <LogOut className="w-4 h-4" />
                              )}
                              Sign Out Everywhere Else
                            </button>
                          </div>
                        </div>
                      )}

                      {sessions.loading ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                        </div>
                      ) : sessions.sessions.length === 0 ? (
                        <div className="text-center py-8">
                          <Monitor className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active sessions</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {sessions.sessions.map(session => (
                            <div
                              key={session.id}
                              className={`p-4 rounded-xl border-2 ${
                                session.is_current ? 'border-lsc-orange/30 bg-lsc-orange/5' : 'border-sage/20 bg-white dark:bg-lsc-brown'
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Monitor className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                      {session.device_info || 'Unknown Device'}
                                    </p>
                                    {session.is_current && (
                                      <span className="px-2 py-0.5 text-xs bg-lsc-orange text-white rounded-full">
                                        Current
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 space-y-1">
                                    {session.ip_address && <p>IP: {session.ip_address}</p>}
                                    <p>Signed in: {new Date(session.created_at).toLocaleString()}</p>
                                    {session.last_active_at && (
                                      <p>Last active: {new Date(session.last_active_at).toLocaleString()}</p>
                                    )}
                                  </div>
                                </div>
                                {!session.is_current && (
                                  <button
                                    onClick={() => setConfirmRevokeSessionId(session.id)}
                                    disabled={sessions.revokingId === session.id}
                                    className="ml-4 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 text-sm"
                                  >
                                    {sessions.revokingId === session.id ? (
                                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                    ) : (
                                      'Revoke'
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'accessibility' && (
                <AccessibilitySettingsSection />
              )}

              {activeTab === 'home-delivery' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">Home Delivery Service</h2>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    Can't make it to the library? Our home delivery service brings books, movies, and other
                    materials right to your door.
                  </p>

                  {/* How It Works */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl text-center">
                      <div className="w-10 h-10 mx-auto mb-3 bg-lsc-orange/10 rounded-full flex items-center justify-center">
                        <ClipboardList className="w-5 h-5 text-lsc-orange" />
                      </div>
                      <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm mb-1">1. Request</h4>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">Choose items from our catalog or let us pick for you</p>
                    </div>
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl text-center">
                      <div className="w-10 h-10 mx-auto mb-3 bg-lsc-orange/10 rounded-full flex items-center justify-center">
                        <Truck className="w-5 h-5 text-lsc-orange" />
                      </div>
                      <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm mb-1">2. Delivery</h4>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">We deliver to your door on your preferred schedule</p>
                    </div>
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl text-center">
                      <div className="w-10 h-10 mx-auto mb-3 bg-lsc-orange/10 rounded-full flex items-center justify-center">
                        <RefreshCw className="w-5 h-5 text-lsc-orange" />
                      </div>
                      <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm mb-1">3. Return</h4>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">We pick up returns when we deliver your next batch</p>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="p-6 rounded-xl border-2 border-lsc-orange/20 dark:border-lsc-orange/30 bg-lsc-orange/5 dark:bg-lsc-orange/10">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">Ready to get started?</h3>
                        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                          Enroll in home delivery, manage your preferences, and track deliveries.
                        </p>
                      </div>
                      <button
                        onClick={() => navigate('/home-delivery')}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors font-medium"
                      >
                        <Truck className="w-5 h-5" />
                        Go to Home Delivery
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Eligibility note */}
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                    Home delivery is available for patrons with mobility challenges, homebound individuals,
                    and anyone who has difficulty visiting the library in person. Contact us for more information.
                  </p>
                </div>
              )}
            </div>
        </div>

        {/* Destructive Action Confirmation Dialog */}
        {confirmConfig && (
          <DestructiveActionDialog
            isOpen={showConfirmDialog}
            title={confirmConfig.title}
            message={confirmConfig.message}
            {...(confirmConfig.type && { type: confirmConfig.type })}
            {...(confirmConfig.isDangerous !== undefined && { isDangerous: confirmConfig.isDangerous })}
            {...(isDestructiveLoading !== undefined && { isLoading: isDestructiveLoading })}
            onConfirm={handleConfirm}
            onCancel={handleCancel}
          />
        )}

        {/* Confirmation dialogs for inline destructive actions */}
        <ConfirmDialog
          isOpen={confirmCancelHoldId !== null}
          title="Cancel this hold?"
          message={(() => {
            const hold = holds.holds.find((h: { id: number }) => h.id === confirmCancelHoldId)
            return hold
              ? `This will cancel your hold on "${hold.item_title}"${
                  hold.position ? ` (position #${hold.position} in queue)` : ''
                }. You would need to place a new hold to get back in line.`
              : 'This will cancel your hold. You would need to place a new hold to get back in line.'
          })()}
          confirmText="Yes, cancel hold"
          cancelText="Keep hold"
          confirmVariant="danger"
          onConfirm={() => {
            if (confirmCancelHoldId !== null) {
              handleCancelHold(confirmCancelHoldId)
            }
            setConfirmCancelHoldId(null)
          }}
          onCancel={() => setConfirmCancelHoldId(null)}
        />

        <ConfirmDialog
          isOpen={confirmRemoveFavId !== null}
          title="Remove from favorites?"
          message={(() => {
            const fav = favorites.favorites.find((f: { catalog_item_id: number }) => f.catalog_item_id === confirmRemoveFavId)
            return fav
              ? `Remove "${fav.catalog_item.title}" from your favorites?`
              : 'Remove this item from your favorites?'
          })()}
          confirmText="Yes, remove"
          cancelText="Keep"
          confirmVariant="danger"
          onConfirm={() => {
            if (confirmRemoveFavId !== null) {
              handleRemoveFavorite(confirmRemoveFavId)
            }
            setConfirmRemoveFavId(null)
          }}
          onCancel={() => setConfirmRemoveFavId(null)}
        />

        <ConfirmDialog
          isOpen={confirmRevokeSessionId !== null}
          title="Revoke this session?"
          message={(() => {
            const session = sessions.sessions.find((s: { id: number }) => s.id === confirmRevokeSessionId)
            return session
              ? `Sign out the session on "${session.device_info || 'Unknown Device'}"? That device will need to sign in again.`
              : 'Sign out this session? That device will need to sign in again.'
          })()}
          confirmText="Yes, revoke"
          cancelText="Go back"
          confirmVariant="danger"
          onConfirm={() => {
            if (confirmRevokeSessionId !== null) {
              sessions.revoke(confirmRevokeSessionId)
            }
            setConfirmRevokeSessionId(null)
          }}
          onCancel={() => setConfirmRevokeSessionId(null)}
        />

        <ConfirmDialog
          isOpen={confirmRevokeAllSessions}
          title="Sign out all other sessions?"
          message={`This will sign out ${sessions.sessions.filter((s: { is_current: boolean }) => !s.is_current).length} other session${sessions.sessions.filter((s: { is_current: boolean }) => !s.is_current).length !== 1 ? 's' : ''}. Those devices will need to sign in again.`}
          confirmText="Yes, sign out all"
          cancelText="Go back"
          confirmVariant="danger"
          onConfirm={() => {
            sessions.revokeAllOthers()
            setConfirmRevokeAllSessions(false)
          }}
          onCancel={() => setConfirmRevokeAllSessions(false)}
        />
      </div>
    </div>
  )
}
