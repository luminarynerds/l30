import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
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
  deleteList,
  lookupItemByBarcode,
  selfCheckoutItem,
  changePassword,
  getSessions,
  revokeSession,
  getNotificationPreferences,
  updateNotificationPreferences,
  Checkout,
  Hold,
  FinesSummary,
  Favorite,
  ReadingList,
  SelfCheckoutItem,
  Session,
  NotificationPreferences,
} from '../services/api'
import {
  User, LogIn, UserPlus, LogOut, Book, Clock, DollarSign,
  Loader2, RefreshCw, AlertCircle, Settings, Bell, Shield, History,
  Calendar, ChevronRight, Eye, EyeOff, Heart, List, Trash2,
  ScanBarcode, CheckCircle, XCircle, MapPin, BookOpen, Key, Smartphone, Monitor,
} from 'lucide-react'
import toast from 'react-hot-toast'

type AuthMode = 'login' | 'register'
type AccountTab = 'overview' | 'self-checkout' | 'checkouts' | 'holds' | 'favorites' | 'lists' | 'history' | 'settings' | 'notifications' | 'security'

export default function AccountPage(): React.ReactElement {
  const { user, token, isLoading, isAuthenticated, login, register, logout, updateProfile } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [mode, setMode] = useState<AuthMode>('login')
  const [activeTab, setActiveTab] = useState<AccountTab>('overview')
  const [showPassword, setShowPassword] = useState(false)

  const [checkouts, setCheckouts] = useState<Checkout[]>([])
  const [holds, setHolds] = useState<Hold[]>([])
  const [history, setHistory] = useState<Checkout[]>([])
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [lists, setLists] = useState<ReadingList[]>([])
  const [finesSummary, setFinesSummary] = useState<FinesSummary>({ total_outstanding: 0, total_paid: 0, outstanding_count: 0, paid_count: 0 })

  const [checkoutsLoading, setCheckoutsLoading] = useState(false)
  const [holdsLoading, setHoldsLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [favoritesLoading, setFavoritesLoading] = useState(false)
  const [listsLoading, setListsLoading] = useState(false)
  const [renewingId, setRenewingId] = useState<number | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [removingFavId, setRemovingFavId] = useState<number | null>(null)
  const [deletingListId, setDeletingListId] = useState<number | null>(null)

  // Self-checkout state
  const [barcodeInput, setBarcodeInput] = useState('')
  const [scannedItem, setScannedItem] = useState<SelfCheckoutItem | null>(null)
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [recentSelfCheckouts, setRecentSelfCheckouts] = useState<Checkout[]>([])

  const [formData, setFormData] = useState({ email: '', password: '', first_name: '', last_name: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Notification preferences state
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences | null>(null)
  const [notificationPrefsLoading, setNotificationPrefsLoading] = useState(false)
  const [notificationPrefsSaving, setNotificationPrefsSaving] = useState(false)

  // Security state
  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [revokingSessionId, setRevokingSessionId] = useState<number | null>(null)
  const [passwordFormData, setPasswordFormData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const fetchCheckouts = useCallback(async () => {
    if (!token) return
    setCheckoutsLoading(true)
    try {
      const data = await getMyCheckouts(token)
      setCheckouts(data)
    } catch (err) {
      toast.error('Unable to load your checkouts. Please refresh the page or try again in a few minutes.')
    } finally {
      setCheckoutsLoading(false)
    }
  }, [token])

  const fetchHolds = useCallback(async () => {
    if (!token) return
    setHoldsLoading(true)
    try {
      const data = await getMyHolds(token)
      setHolds(data)
    } catch (err) {
      toast.error('Unable to load your holds. Please refresh the page or try again in a few minutes.')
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
      toast.error('Unable to load your reading history. Please refresh the page or try again in a few minutes.')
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
      toast.error('Unable to load your favorites. Please refresh the page or try again in a few minutes.')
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
      toast.error('Unable to load your reading lists. Please refresh the page or try again in a few minutes.')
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
      console.error('Failed to load fines:', err)
    }
  }, [token])

  const fetchNotificationPreferences = useCallback(async () => {
    if (!token) return
    setNotificationPrefsLoading(true)
    try {
      const data = await getNotificationPreferences(token)
      setNotificationPrefs(data)
    } catch (err) {
      toast.error('Unable to load notification preferences. Please refresh the page or try again in a few minutes.')
    } finally {
      setNotificationPrefsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchCheckouts()
      fetchHolds()
      fetchFines()
    }
  }, [isAuthenticated, token, fetchCheckouts, fetchHolds, fetchFines])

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
    if (isAuthenticated && token && activeTab === 'notifications') {
      fetchNotificationPreferences()
    }
  }, [isAuthenticated, token, activeTab, fetchNotificationPreferences])

  useEffect(() => {
    if (isAuthenticated && token && activeTab === 'security') {
      fetchSessions()
    }
  }, [isAuthenticated, token, activeTab, fetchSessions])

  const handleRenew = async (checkoutId: number) => {
    if (!token) return
    setRenewingId(checkoutId)
    try {
      await renewCheckout(token, checkoutId)
      toast.success('Item renewed successfully')
      await fetchCheckouts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to renew item')
    } finally {
      setRenewingId(null)
    }
  }

  const handleCancelHold = async (holdId: number) => {
    if (!token) return
    setCancellingId(holdId)
    try {
      await cancelHold(token, holdId)
      toast.success('Hold cancelled')
      await fetchHolds()
    } catch (err) {
      toast.error('Unable to cancel this hold. Please try again or contact the library at (613) 555-1234.')
    } finally {
      setCancellingId(null)
    }
  }

  const handleRemoveFavorite = async (catalogItemId: number) => {
    if (!token) return
    setRemovingFavId(catalogItemId)
    try {
      await removeFavorite(token, catalogItemId)
      toast.success('Removed from favorites')
      await fetchFavorites()
    } catch (err) {
      toast.error('Unable to remove from favorites. Please try again in a moment.')
    } finally {
      setRemovingFavId(null)
    }
  }

  const handleDeleteList = async (listId: number) => {
    if (!token) return
    setDeletingListId(listId)
    try {
      await deleteList(token, listId)
      toast.success('List deleted')
      await fetchLists()
    } catch (err) {
      toast.error('Failed to delete list')
    } finally {
      setDeletingListId(null)
    }
  }

  const handleUpdateNotificationPreference = async (field: string, value: boolean | number | number[]) => {
    if (!token) return
    setNotificationPrefsSaving(true)
    try {
      const result = await updateNotificationPreferences(token, { [field]: value })
      setNotificationPrefs(result.preferences)
      toast.success('Notification preferences updated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update notification preferences')
      // Refresh to revert to server state
      await fetchNotificationPreferences()
    } finally {
      setNotificationPrefsSaving(false)
    }
  }

  const fetchSessions = useCallback(async () => {
    if (!token) return
    setSessionsLoading(true)
    try {
      const data = await getSessions(token)
      setSessions(data.sessions)
    } catch (err) {
      toast.error('Unable to load active sessions')
    } finally {
      setSessionsLoading(false)
    }
  }, [token])

  const handleRevokeSession = async (sessionId: number) => {
    if (!token) return
    setRevokingSessionId(sessionId)
    try {
      await revokeSession(token, sessionId)
      toast.success('Session revoked successfully')
      await fetchSessions()
    } catch (err) {
      toast.error('Failed to revoke session')
    } finally {
      setRevokingSessionId(null)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return

    // Validate passwords
    if (passwordFormData.newPassword !== passwordFormData.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    if (passwordFormData.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters long')
      return
    }

    setIsChangingPassword(true)
    try {
      await changePassword(token, passwordFormData.currentPassword, passwordFormData.newPassword)
      toast.success('Password changed successfully')
      setPasswordFormData({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (mode === 'login') {
        await login(formData.email, formData.password)
        toast.success('Logged in successfully')
      } else {
        await register({ email: formData.email, password: formData.password, first_name: formData.first_name, last_name: formData.last_name })
        toast.success('Account created successfully')
      }
      setFormData({ email: '', password: '', first_name: '', last_name: '' })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('Logged out successfully')
    } catch (err) {
      toast.error('Logout failed')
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
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream py-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl shadow-md p-8">
            <div className="flex items-center justify-center mb-6">
              <User className="w-12 h-12 text-lsc-dark/70" />
            </div>
            <h2 className="text-2xl font-bold text-lsc-dark text-center mb-6">
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </h2>
            
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark mb-1">Name</label>
                  <input
                    type="text"
                    placeholder="Your name"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full px-4 py-2 bg-white border border-lsc-border rounded-2xl text-lsc-dark placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                    required
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-lsc-dark mb-1">Email</label>
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 bg-white border border-lsc-border rounded-2xl text-lsc-dark placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-2 bg-white border border-lsc-border rounded-2xl text-lsc-dark placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 hover:text-lsc-dark"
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
                  <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                ) : mode === 'login' ? (
                  <>
                    <LogIn className="w-5 h-5" />
                    Sign In
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    Create Account
                  </>
                )}
              </button>
            </form>
            
            <div className="mt-4 text-center">
              <button
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                className="text-lsc-dark/70 hover:text-lsc-dark text-sm"
              >
                {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const selfCheckoutEnabled = isFeatureEnabled('self_checkout_enabled')

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: User },
    ...(selfCheckoutEnabled ? [{ id: 'self-checkout' as const, label: 'Self-Checkout', icon: ScanBarcode }] : []),
    { id: 'checkouts' as const, label: 'Checkouts', icon: Book },
    { id: 'holds' as const, label: 'Holds', icon: Clock },
    { id: 'favorites' as const, label: 'Favorites', icon: Heart },
    { id: 'lists' as const, label: 'Lists', icon: List },
    { id: 'history' as const, label: 'History', icon: History },
    { id: 'settings' as const, label: 'Settings', icon: Settings },
    { id: 'notifications' as const, label: 'Notifications', icon: Bell },
    { id: 'security' as const, label: 'Security', icon: Shield },
  ]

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
            className="flex items-center gap-2 px-4 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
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
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">Account Overview</h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <div className="bg-sage/10 rounded-2xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Book className="w-6 h-6 text-lsc-dark/70" />
                        <span className="text-sm text-lsc-dark/70">Active Checkouts</span>
                      </div>
                      <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {checkouts.filter(c => c.status === 'active' || c.status === 'overdue').length}
                      </p>
                    </div>
                    
                    <div className="bg-amber/10 rounded-2xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Clock className="w-6 h-6 text-amber" />
                        <span className="text-sm text-lsc-dark/70">Active Holds</span>
                      </div>
                      <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {holds.filter(h => h.status === 'pending' || h.status === 'ready').length}
                      </p>
                    </div>
                    
                    <div className="bg-red-50 rounded-2xl p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <DollarSign className="w-6 h-6 text-red-600" />
                        <span className="text-sm text-lsc-dark/70">Outstanding Fines</span>
                      </div>
                      <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">${Number(finesSummary.total_outstanding ?? 0).toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Recent Checkouts</h3>
                      {checkoutsLoading ? (
                        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70" />
                      ) : checkouts.length === 0 ? (
                        <p className="text-lsc-dark/70">No active checkouts</p>
                      ) : (
                        <div className="space-y-2">
                          {checkouts.slice(0, 3).map(checkout => (
                            <div key={checkout.id} className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-2xl">
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{checkout.item_title}</p>
                                <p className="text-sm text-lsc-dark/70">Due {formatDate(checkout.due_date)}</p>
                              </div>
                              {isOverdue(checkout.due_date) && (
                                <AlertCircle className="w-5 h-5 text-red-600" />
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Active Holds</h3>
                      {holdsLoading ? (
                        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70" />
                      ) : holds.length === 0 ? (
                        <p className="text-lsc-dark/70">No active holds</p>
                      ) : (
                        <div className="space-y-2">
                          {holds.slice(0, 3).map(hold => (
                            <div key={hold.id} className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-2xl">
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{hold.item_title}</p>
                                <p className="text-sm text-lsc-dark/70">
                                  {hold.status === 'ready' ? 'Ready for pickup' : `Position: ${hold.position}`}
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
                  </div>
                </div>
              )}

              {activeTab === 'self-checkout' && selfCheckoutEnabled && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">Self-Checkout</h2>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
                    Scan or enter an item barcode to check it out to your account.
                  </p>

                  {/* Barcode Input Section */}
                  <div className="bg-cream dark:bg-earth-800 rounded-2xl p-6 mb-6">
                    <div className="flex items-center gap-3 mb-4">
                      <ScanBarcode className="w-6 h-6 text-lsc-orange" />
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">Scan Item</h3>
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault()
                        if (!barcodeInput.trim()) return
                        setIsLookingUp(true)
                        setLookupError(null)
                        setScannedItem(null)
                        try {
                          const item = await lookupItemByBarcode(barcodeInput.trim())
                          setScannedItem(item)
                        } catch (err) {
                          setLookupError(err instanceof Error ? err.message : 'Item not found')
                        } finally {
                          setIsLookingUp(false)
                        }
                      }}
                      className="flex gap-3"
                    >
                      <input
                        type="text"
                        value={barcodeInput}
                        onChange={(e) => setBarcodeInput(e.target.value)}
                        placeholder="Enter or scan item barcode"
                        className="flex-1 px-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono text-lg"
                        autoFocus
                      />
                      <button
                        type="submit"
                        disabled={isLookingUp || !barcodeInput.trim()}
                        className="px-6 py-3 bg-lsc-orange text-white rounded-2xl font-medium hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 flex items-center gap-2"
                      >
                        {isLookingUp ? (
                          <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                        ) : (
                          <>
                            <ScanBarcode className="w-5 h-5" />
                            Look Up
                          </>
                        )}
                      </button>
                    </form>
                    {lookupError && (
                      <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl flex items-start gap-3">
                        <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-red-800 dark:text-red-200">{lookupError}</p>
                          <p className="text-sm text-red-600 dark:text-red-300 mt-1">
                            Please check the barcode and try again, or ask a staff member for help.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Scanned Item Preview */}
                  {scannedItem && (
                    <div className="bg-white dark:bg-earth-700 border-2 border-lsc-orange/30 rounded-2xl p-6 mb-6">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-20 bg-cream dark:bg-lsc-brown rounded-lg flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-8 h-8 text-lsc-orange" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-xl">{scannedItem.title}</h3>
                          {scannedItem.author && (
                            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">by {scannedItem.author}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 mt-3">
                            <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream dark:bg-lsc-dark text-lsc-dark/70 dark:text-lsc-cream/80 rounded-full text-sm">
                              <Book className="w-4 h-4" />
                              {scannedItem.item_type}
                            </span>
                            {scannedItem.location && (
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream dark:bg-lsc-dark text-lsc-dark/70 dark:text-lsc-cream/80 rounded-full text-sm">
                                <MapPin className="w-4 h-4" />
                                {scannedItem.location}
                              </span>
                            )}
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                              scannedItem.status === 'available'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                : scannedItem.status === 'checked_out'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                                : scannedItem.status === 'on_hold'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                            }`}>
                              {scannedItem.status === 'available' && <CheckCircle className="w-4 h-4" />}
                              {scannedItem.status === 'checked_out' && <Clock className="w-4 h-4" />}
                              {scannedItem.status === 'on_hold' && <AlertCircle className="w-4 h-4" />}
                              {scannedItem.status.replace('_', ' ')}
                            </span>
                          </div>
                          {scannedItem.isbn && (
                            <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/60 mt-2">ISBN: {scannedItem.isbn}</p>
                          )}
                        </div>
                      </div>

                      {/* Checkout Actions */}
                      <div className="mt-6 pt-6 border-t border-lsc-border dark:border-earth-600">
                        {scannedItem.status === 'available' ? (
                          <div className="flex items-center justify-between">
                            <p className="text-green-700 dark:text-green-300 font-medium">
                              This item is available for checkout.
                            </p>
                            <button
                              onClick={async () => {
                                if (!token) return
                                setIsCheckingOut(true)
                                try {
                                  const result = await selfCheckoutItem(token, scannedItem.id)
                                  toast.success(`Successfully checked out: ${scannedItem.title}`)
                                  setRecentSelfCheckouts(prev => [result, ...prev.slice(0, 4)])
                                  setScannedItem(null)
                                  setBarcodeInput('')
                                  fetchCheckouts()
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : 'Checkout failed')
                                } finally {
                                  setIsCheckingOut(false)
                                }
                              }}
                              disabled={isCheckingOut}
                              className="px-6 py-3 bg-green-600 text-white rounded-2xl font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                              {isCheckingOut ? (
                                <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                              ) : (
                                <CheckCircle className="w-5 h-5" />
                              )}
                              Confirm Checkout
                            </button>
                          </div>
                        ) : scannedItem.status === 'checked_out' ? (
                          <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
                            <p className="text-amber-800 dark:text-amber-200 font-medium">
                              This item is currently checked out.
                            </p>
                            <p className="text-amber-700 dark:text-amber-300 text-sm mt-1">
                              You can place a hold on this item from the catalog page, or check back later.
                            </p>
                          </div>
                        ) : scannedItem.status === 'on_hold' ? (
                          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                            <p className="text-blue-800 dark:text-blue-200 font-medium">
                              This item is on hold for another patron.
                            </p>
                            <p className="text-blue-700 dark:text-blue-300 text-sm mt-1">
                              Please return this item to the circulation desk so the hold can be fulfilled.
                            </p>
                          </div>
                        ) : (
                          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                            <p className="text-gray-800 dark:text-gray-200 font-medium">
                              This item is not available for checkout.
                            </p>
                            <p className="text-gray-700 dark:text-gray-300 text-sm mt-1">
                              Current status: {scannedItem.status.replace('_', ' ')}. Please ask a staff member for assistance.
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Cancel Button */}
                      <div className="mt-4 text-center">
                        <button
                          onClick={() => {
                            setScannedItem(null)
                            setBarcodeInput('')
                          }}
                          className="text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream text-sm"
                        >
                          Cancel and scan a different item
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Recent Self-Checkouts */}
                  {recentSelfCheckouts.length > 0 && (
                    <div className="mt-8">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg mb-4 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        Just Checked Out
                      </h3>
                      <div className="space-y-3">
                        {recentSelfCheckouts.map((checkout) => (
                          <div key={checkout.id} className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-green-900 dark:text-green-100">{checkout.item_title}</p>
                                {checkout.item_author && (
                                  <p className="text-sm text-green-700 dark:text-green-300">by {checkout.item_author}</p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-green-700 dark:text-green-300">
                                  Due: {formatDate(checkout.due_date)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Help Section */}
                  <div className="mt-8 p-4 bg-cream dark:bg-earth-800 rounded-2xl">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Need Help?</h4>
                    <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 space-y-1">
                      <li>- The barcode is usually found on the back of the item or inside the front cover</li>
                      <li>- Make sure the barcode scanner is connected and working</li>
                      <li>- If you encounter any issues, please visit the circulation desk for assistance</li>
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'checkouts' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">My Checkouts</h2>
                    <button
                      onClick={fetchCheckouts}
                      disabled={checkoutsLoading}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${checkoutsLoading ? 'motion-safe:animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {checkoutsLoading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
                    </div>
                  ) : checkouts.length === 0 ? (
                    <div className="text-center py-12">
                      <Book className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70">No active checkouts</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {checkouts.map(checkout => (
                        <div
                          key={checkout.id}
                          className={`p-4 rounded-2xl border-2 ${
                            isOverdue(checkout.due_date) ? 'border-red-300 bg-red-50' : 'border-sage/20 bg-cream dark:bg-earth-800'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{checkout.item_title}</h3>
                              {checkout.item_author && (
                                <p className="text-lsc-dark/70 text-sm mt-1">by {checkout.item_author}</p>
                              )}
                              <div className="flex items-center gap-4 mt-3 text-sm">
                                <div className="flex items-center gap-1 text-lsc-dark/70">
                                  <Calendar className="w-4 h-4" />
                                  <span>Checked out: {formatDate(checkout.checked_out_at)}</span>
                                </div>
                                <div className={`flex items-center gap-1 ${
                                  isOverdue(checkout.due_date) ? 'text-red-600 font-semibold' : 'text-lsc-dark/70'
                                }`}>
                                  <Clock className="w-4 h-4" />
                                  <span>Due: {formatDate(checkout.due_date)}</span>
                                  {isOverdue(checkout.due_date) && <AlertCircle className="w-4 h-4 ml-1" />}
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() => handleRenew(checkout.id)}
                              disabled={renewingId === checkout.id}
                              className="ml-4 px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                              {renewingId === checkout.id ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : (
                                <RefreshCw className="w-4 h-4" />
                              )}
                              Renew
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'holds' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">My Holds</h2>
                    <button
                      onClick={fetchHolds}
                      disabled={holdsLoading}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${holdsLoading ? 'motion-safe:animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {holdsLoading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
                    </div>
                  ) : holds.length === 0 ? (
                    <div className="text-center py-12">
                      <Clock className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70">No active holds</p>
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
                                  hold.status === 'ready' ? 'bg-green-100 text-green-800' :
                                  hold.status === 'pending' ? 'bg-amber/20 text-amber' :
                                  'bg-gray-100 text-gray-600'
                                }`}>
                                  {hold.status}
                                </span>
                              </div>
                              {hold.item_author && (
                                <p className="text-lsc-dark/70 text-sm mt-1">by {hold.item_author}</p>
                              )}
                              <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70">
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>Placed: {formatDate(hold.created_at)}</span>
                                </div>
                                {hold.status === 'pending' && (
                                  <div className="flex items-center gap-1">
                                    <span>Position in queue: {hold.position}</span>
                                  </div>
                                )}
                                {hold.status === 'ready' && hold.expires_at && (
                                  <div className="flex items-center gap-1 text-amber font-medium">
                                    <AlertCircle className="w-4 h-4" />
                                    <span>Expires: {formatDate(hold.expires_at)}</span>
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
                                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                ) : (
                                  'Cancel'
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
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">My Favorites</h2>
                    <button
                      onClick={fetchFavorites}
                      disabled={favoritesLoading}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${favoritesLoading ? 'motion-safe:animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {favoritesLoading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
                    </div>
                  ) : favorites.length === 0 ? (
                    <div className="text-center py-12">
                      <Heart className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70">No favorites yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {favorites.map(favorite => (
                        <div key={favorite.id} className="p-4 rounded-2xl border-2 border-sage/20 bg-cream dark:bg-earth-800">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{favorite.catalog_item.title}</h3>
                              {favorite.catalog_item.author && (
                                <p className="text-lsc-dark/70 text-sm mt-1">by {favorite.catalog_item.author}</p>
                              )}
                              {favorite.catalog_item.item_type && (
                                <p className="text-lsc-dark/70 text-sm mt-1">Type: {favorite.catalog_item.item_type}</p>
                              )}
                              <div className="flex items-center gap-1 mt-3 text-sm text-lsc-dark/70">
                                <Calendar className="w-4 h-4" />
                                <span>Added: {formatDate(favorite.created_at)}</span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleRemoveFavorite(favorite.catalog_item_id)}
                              disabled={removingFavId === favorite.catalog_item_id}
                              className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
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
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">My Reading Lists</h2>
                    <button
                      onClick={fetchLists}
                      disabled={listsLoading}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${listsLoading ? 'motion-safe:animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {listsLoading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
                    </div>
                  ) : lists.length === 0 ? (
                    <div className="text-center py-12">
                      <List className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70">No reading lists yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {lists.map(list => (
                        <div key={list.id} className="p-4 rounded-2xl border-2 border-sage/20 bg-cream dark:bg-earth-800">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{list.name}</h3>
                              {list.description && (
                                <p className="text-lsc-dark/70 text-sm mt-1">{list.description}</p>
                              )}
                              <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70">
                                <div className="flex items-center gap-1">
                                  <Book className="w-4 h-4" />
                                  <span>{list.item_count} {list.item_count === 1 ? 'item' : 'items'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>Created: {formatDate(list.created_at)}</span>
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteList(list.id)}
                              disabled={deletingListId === list.id}
                              className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                              {deletingListId === list.id ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : (
                                <>
                                  <Trash2 className="w-4 h-4" />
                                  Delete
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

              {activeTab === 'history' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">Checkout History</h2>
                    <button
                      onClick={() => {
                        if (!historyLoading && activeTab === 'history') {
                          fetchHistory()
                        }
                      }}
                      disabled={historyLoading}
                      className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-5 h-5 ${historyLoading ? 'motion-safe:animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {historyLoading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
                    </div>
                  ) : history.length === 0 ? (
                    <div className="text-center py-12">
                      <History className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70">No checkout history</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {history.map(item => (
                        <div key={item.id} className="p-4 rounded-2xl bg-cream dark:bg-earth-800">
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{item.item_title}</h3>
                          {item.item_author && (
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream mt-1">by {item.item_author}</p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-sm text-lsc-dark/70">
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
                  <div className="space-y-4">
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-2xl">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Profile Information</h3>
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">Update your account details and preferences.</p>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Name</label>
                          <input
                            type="text"
                            value={user?.first_name || ''}
                            disabled
                            className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white/50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Email</label>
                          <input
                            type="email"
                            value={user?.email || ''}
                            disabled
                            className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white/50"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-cream dark:bg-earth-800 rounded-2xl">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Privacy</h3>
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">Control your reading history and privacy settings.</p>
                      <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={user?.track_reading_history || false}
                          onChange={async (e) => {
                            try {
                              await updateProfile({ track_reading_history: e.target.checked })
                              toast.success(e.target.checked ? 'Reading history tracking enabled' : 'Reading history tracking disabled')
                            } catch (err) {
                              toast.error('Failed to update privacy settings')
                            }
                          }}
                          className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-cream0"
                        />
                        <div>
                          <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Track My Reading History</div>
                          <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">When enabled, your checkout history will be saved and visible in the History tab</div>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'notifications' && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">Notification Preferences</h2>
                  <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">Manage how you receive updates from the library.</p>

                  {notificationPrefsLoading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
                    </div>
                  ) : !notificationPrefs ? (
                    <div className="text-center py-12">
                      <Bell className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                      <p className="text-lsc-dark/70">Unable to load notification preferences</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Email Notifications Section */}
                      <div className="p-6 bg-cream dark:bg-earth-800 rounded-2xl">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Email Notifications</h3>
                        <div className="space-y-4">
                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_checkout_receipt}
                              onChange={(e) => handleUpdateNotificationPreference('email_checkout_receipt', e.target.checked)}
                              disabled={notificationPrefsSaving}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Checkout Receipt</div>
                              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">Receive an email confirmation when you check out items</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_due_date_reminder}
                              onChange={(e) => handleUpdateNotificationPreference('email_due_date_reminder', e.target.checked)}
                              disabled={notificationPrefsSaving}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Due Date Reminder</div>
                              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">Get reminded before your items are due</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_overdue_notice}
                              onChange={(e) => handleUpdateNotificationPreference('email_overdue_notice', e.target.checked)}
                              disabled={notificationPrefsSaving}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Overdue Notice</div>
                              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">Receive notifications when items become overdue</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_hold_ready}
                              onChange={(e) => handleUpdateNotificationPreference('email_hold_ready', e.target.checked)}
                              disabled={notificationPrefsSaving}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Hold Ready for Pickup</div>
                              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">Get notified when your holds are ready to pick up</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_hold_expiring}
                              onChange={(e) => handleUpdateNotificationPreference('email_hold_expiring', e.target.checked)}
                              disabled={notificationPrefsSaving}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Hold Expiring Soon</div>
                              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">Receive reminders before your holds expire</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_hold_cancelled}
                              onChange={(e) => handleUpdateNotificationPreference('email_hold_cancelled', e.target.checked)}
                              disabled={notificationPrefsSaving}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Hold Cancelled</div>
                              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">Be notified if your hold is cancelled</div>
                            </div>
                          </label>

                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_fine_notice}
                              onChange={(e) => handleUpdateNotificationPreference('email_fine_notice', e.target.checked)}
                              disabled={notificationPrefsSaving}
                              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                            />
                            <div className="flex-1">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Fine Notice</div>
                              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">Receive notifications about fines on your account</div>
                            </div>
                          </label>
                        </div>
                      </div>

                      {/* Reminder Timing Section */}
                      <div className="p-6 bg-cream dark:bg-earth-800 rounded-2xl">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Reminder Timing</h3>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                              Due Date Reminder (days before due date)
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="14"
                              value={notificationPrefs.due_date_reminder_days}
                              onChange={(e) => handleUpdateNotificationPreference('due_date_reminder_days', parseInt(e.target.value) || 0)}
                              disabled={notificationPrefsSaving}
                              className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                            />
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
                              How many days before the due date should we remind you?
                            </p>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                              Hold Expiring Reminder (days before expiration)
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="7"
                              value={notificationPrefs.hold_expiring_reminder_days}
                              onChange={(e) => handleUpdateNotificationPreference('hold_expiring_reminder_days', parseInt(e.target.value) || 0)}
                              disabled={notificationPrefsSaving}
                              className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                            />
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
                              How many days before a hold expires should we remind you to pick it up?
                            </p>
                          </div>
                        </div>
                      </div>

                      {notificationPrefsSaving && (
                        <div className="flex items-center justify-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                          <span className="text-sm">Saving preferences...</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'security' && (
                <div>
                  <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">Security Settings</h2>
                  <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">Manage your password and account security.</p>

                  <div className="space-y-6">
                    {/* Change Password Section */}
                    <div className="p-6 bg-cream dark:bg-earth-800 rounded-2xl">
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
                              className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                            >
                              {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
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
                              className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                            >
                              {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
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
                              className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                            >
                              {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isChangingPassword}
                          className="w-full bg-lsc-orange text-white py-2 rounded-2xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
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
                    <div className="p-6 bg-cream dark:bg-earth-800 rounded-2xl">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                          <Smartphone className="w-5 h-5" />
                          Active Sessions
                        </h3>
                        <button
                          onClick={fetchSessions}
                          disabled={sessionsLoading}
                          className="flex items-center gap-2 px-3 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className={`w-4 h-4 ${sessionsLoading ? 'motion-safe:animate-spin' : ''}`} />
                          Refresh
                        </button>
                      </div>
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">
                        These are the devices currently logged into your account. If you see a session you don't recognize, revoke it immediately and change your password.
                      </p>

                      {sessionsLoading ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70" />
                        </div>
                      ) : sessions.length === 0 ? (
                        <div className="text-center py-8">
                          <Monitor className="w-12 h-12 text-sage/30 mx-auto mb-3" />
                          <p className="text-lsc-dark/70">No active sessions</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {sessions.map(session => (
                            <div
                              key={session.id}
                              className={`p-4 rounded-2xl border-2 ${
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
                                  <div className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 space-y-1">
                                    {session.ip_address && <p>IP: {session.ip_address}</p>}
                                    <p>Signed in: {new Date(session.created_at).toLocaleString()}</p>
                                  </div>
                                </div>
                                {!session.is_current && (
                                  <button
                                    onClick={() => handleRevokeSession(session.id)}
                                    disabled={revokingSessionId === session.id}
                                    className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 text-sm"
                                  >
                                    {revokingSessionId === session.id ? (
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
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
